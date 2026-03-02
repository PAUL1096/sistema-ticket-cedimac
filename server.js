const express = require('express')
const cors = require('cors')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const initSqlJs = require('sql.js')

const app = express()
const PORT = process.env.PORT || 3000

// Directories
const DATA_DIR = path.join(__dirname, 'data')
const EVIDENCIAS_DIR = path.join(DATA_DIR, 'evidencias')
const DB_PATH = path.join(DATA_DIR, 'cedimac.db')

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
if (!fs.existsSync(EVIDENCIAS_DIR)) fs.mkdirSync(EVIDENCIAS_DIR, { recursive: true })

// Middleware
app.use(cors())
app.use(express.json())
app.use('/evidencias', express.static(EVIDENCIAS_DIR))

// Serve React build in production
const distPath = path.join(__dirname, 'dist')
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath))
}

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const ticketDir = path.join(EVIDENCIAS_DIR, req.params.ticket || 'temp')
    if (!fs.existsSync(ticketDir)) fs.mkdirSync(ticketDir, { recursive: true })
    cb(null, ticketDir)
  },
  filename: (req, file, cb) => {
    // Preserve original name, add timestamp to avoid collisions
    const ext = path.extname(file.originalname)
    const name = path.basename(file.originalname, ext)
    cb(null, `${name}_${Date.now()}${ext}`)
  },
})
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }) // 50MB max

// ============ DATABASE ============
let db = null

function queryAll(sql, params = []) {
  const result = db.exec(sql, params)
  if (!result.length) return []
  const columns = result[0].columns
  return result[0].values.map(row => {
    const obj = {}
    columns.forEach((col, i) => { obj[col] = row[i] })
    return obj
  })
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params)
  return rows[0] || null
}

function run(sql, params = []) {
  db.run(sql, params)
  saveDb()
}

function saveDb() {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(DB_PATH, buffer)
}

function now() {
  return new Date().toISOString()
}

function generateTicketNumber() {
  const year = new Date().getFullYear()
  const result = queryAll(
    'SELECT numero_ticket FROM solicitudes WHERE numero_ticket LIKE ? ORDER BY id DESC LIMIT 1',
    [`CEDIMAC-${year}-%`]
  )
  let nextNum = 1
  if (result.length > 0) {
    const parts = result[0].numero_ticket.split('-')
    nextNum = parseInt(parts[2], 10) + 1
  }
  return `CEDIMAC-${year}-${String(nextNum).padStart(4, '0')}`
}

function createTables() {
  db.run(`CREATE TABLE IF NOT EXISTS direcciones_zonales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero INTEGER NOT NULL UNIQUE,
    nombre TEXT NOT NULL
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS solicitantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    cargo TEXT,
    direccion_zonal_id INTEGER,
    telefono TEXT,
    email TEXT,
    FOREIGN KEY (direccion_zonal_id) REFERENCES direcciones_zonales(id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS estaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT,
    nombre TEXT NOT NULL,
    tipo TEXT DEFAULT 'automatica',
    direccion_zonal_id INTEGER,
    FOREIGN KEY (direccion_zonal_id) REFERENCES direcciones_zonales(id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS solicitudes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero_ticket TEXT UNIQUE NOT NULL,
    fecha_recepcion TEXT NOT NULL,
    solicitante_id INTEGER,
    estacion_id INTEGER,
    estacion_texto TEXT,
    categoria TEXT NOT NULL DEFAULT 'consulta',
    descripcion TEXT NOT NULL,
    medio_contacto TEXT DEFAULT 'telefono',
    estado TEXT NOT NULL DEFAULT 'pendiente',
    prioridad TEXT DEFAULT 'media',
    atendido_por TEXT,
    fecha_atencion TEXT,
    respuesta TEXT,
    observaciones TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (solicitante_id) REFERENCES solicitantes(id),
    FOREIGN KEY (estacion_id) REFERENCES estaciones(id)
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS evidencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    solicitud_id INTEGER NOT NULL,
    nombre_archivo TEXT NOT NULL,
    ruta_archivo TEXT NOT NULL,
    tipo TEXT DEFAULT 'documento',
    descripcion TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (solicitud_id) REFERENCES solicitudes(id) ON DELETE CASCADE
  )`)
}

function seedData() {
  const count = db.exec('SELECT COUNT(*) as c FROM direcciones_zonales')
  if (count[0] && count[0].values[0][0] > 0) return

  const stmt = db.prepare('INSERT INTO direcciones_zonales (numero, nombre) VALUES (?, ?)')
  for (let i = 1; i <= 13; i++) {
    stmt.run([i, `Direccion Zonal ${i}`])
  }
  stmt.free()
}

// ============ API ROUTES ============

// --- Direcciones Zonales ---
app.get('/api/zonales', (req, res) => {
  res.json(queryAll('SELECT * FROM direcciones_zonales ORDER BY numero'))
})

app.post('/api/zonales', (req, res) => {
  const { numero, nombre } = req.body
  run('INSERT INTO direcciones_zonales (numero, nombre) VALUES (?, ?)', [numero, nombre])
  res.json({ success: true })
})

app.put('/api/zonales/:id', (req, res) => {
  const { numero, nombre } = req.body
  run('UPDATE direcciones_zonales SET numero=?, nombre=? WHERE id=?', [numero, nombre, req.params.id])
  res.json({ success: true })
})

app.delete('/api/zonales/:id', (req, res) => {
  run('DELETE FROM direcciones_zonales WHERE id=?', [req.params.id])
  res.json({ success: true })
})

// --- Solicitantes ---
app.get('/api/solicitantes', (req, res) => {
  res.json(queryAll(`
    SELECT s.*, dz.nombre as zonal_nombre, dz.numero as zonal_numero
    FROM solicitantes s
    LEFT JOIN direcciones_zonales dz ON s.direccion_zonal_id = dz.id
    ORDER BY s.nombre
  `))
})

app.post('/api/solicitantes', (req, res) => {
  const { nombre, cargo, direccion_zonal_id, telefono, email } = req.body
  run(
    'INSERT INTO solicitantes (nombre, cargo, direccion_zonal_id, telefono, email) VALUES (?, ?, ?, ?, ?)',
    [nombre, cargo, direccion_zonal_id || null, telefono, email]
  )
  res.json({ success: true })
})

app.put('/api/solicitantes/:id', (req, res) => {
  const { nombre, cargo, direccion_zonal_id, telefono, email } = req.body
  run(
    'UPDATE solicitantes SET nombre=?, cargo=?, direccion_zonal_id=?, telefono=?, email=? WHERE id=?',
    [nombre, cargo, direccion_zonal_id || null, telefono, email, req.params.id]
  )
  res.json({ success: true })
})

app.delete('/api/solicitantes/:id', (req, res) => {
  run('DELETE FROM solicitantes WHERE id=?', [req.params.id])
  res.json({ success: true })
})

// --- Estaciones ---
app.get('/api/estaciones', (req, res) => {
  res.json(queryAll(`
    SELECT e.*, dz.nombre as zonal_nombre, dz.numero as zonal_numero
    FROM estaciones e
    LEFT JOIN direcciones_zonales dz ON e.direccion_zonal_id = dz.id
    ORDER BY e.nombre
  `))
})

app.post('/api/estaciones', (req, res) => {
  const { codigo, nombre, tipo, direccion_zonal_id } = req.body
  run(
    'INSERT INTO estaciones (codigo, nombre, tipo, direccion_zonal_id) VALUES (?, ?, ?, ?)',
    [codigo, nombre, tipo, direccion_zonal_id || null]
  )
  res.json({ success: true })
})

app.put('/api/estaciones/:id', (req, res) => {
  const { codigo, nombre, tipo, direccion_zonal_id } = req.body
  run(
    'UPDATE estaciones SET codigo=?, nombre=?, tipo=?, direccion_zonal_id=? WHERE id=?',
    [codigo, nombre, tipo, direccion_zonal_id || null, req.params.id]
  )
  res.json({ success: true })
})

app.delete('/api/estaciones/:id', (req, res) => {
  run('DELETE FROM estaciones WHERE id=?', [req.params.id])
  res.json({ success: true })
})

// --- Solicitudes ---
app.get('/api/solicitudes', (req, res) => {
  let sql = `
    SELECT sol.*,
      s.nombre as solicitante_nombre,
      dz.nombre as zonal_nombre, dz.numero as zonal_numero,
      e.nombre as estacion_nombre, e.codigo as estacion_codigo
    FROM solicitudes sol
    LEFT JOIN solicitantes s ON sol.solicitante_id = s.id
    LEFT JOIN direcciones_zonales dz ON s.direccion_zonal_id = dz.id
    LEFT JOIN estaciones e ON sol.estacion_id = e.id
    WHERE 1=1
  `
  const params = []
  const q = req.query

  if (q.estado) { sql += ' AND sol.estado = ?'; params.push(q.estado) }
  if (q.categoria) { sql += ' AND sol.categoria = ?'; params.push(q.categoria) }
  if (q.zonal_id) { sql += ' AND s.direccion_zonal_id = ?'; params.push(q.zonal_id) }
  if (q.fecha_desde) { sql += ' AND sol.fecha_recepcion >= ?'; params.push(q.fecha_desde) }
  if (q.fecha_hasta) { sql += ' AND sol.fecha_recepcion <= ?'; params.push(q.fecha_hasta + 'T23:59:59') }
  if (q.busqueda) {
    sql += ' AND (sol.descripcion LIKE ? OR sol.numero_ticket LIKE ? OR sol.estacion_texto LIKE ? OR s.nombre LIKE ?)'
    const term = `%${q.busqueda}%`
    params.push(term, term, term, term)
  }

  sql += ' ORDER BY sol.created_at DESC'
  res.json(queryAll(sql, params))
})

app.get('/api/solicitudes/:id', (req, res) => {
  const sol = queryOne(`
    SELECT sol.*,
      s.nombre as solicitante_nombre, s.cargo as solicitante_cargo,
      s.telefono as solicitante_telefono, s.email as solicitante_email,
      dz.nombre as zonal_nombre, dz.numero as zonal_numero,
      e.nombre as estacion_nombre, e.codigo as estacion_codigo, e.tipo as estacion_tipo
    FROM solicitudes sol
    LEFT JOIN solicitantes s ON sol.solicitante_id = s.id
    LEFT JOIN direcciones_zonales dz ON s.direccion_zonal_id = dz.id
    LEFT JOIN estaciones e ON sol.estacion_id = e.id
    WHERE sol.id = ?
  `, [req.params.id])
  res.json(sol)
})

app.post('/api/solicitudes', (req, res) => {
  const data = req.body
  const ticket = generateTicketNumber()
  const timestamp = now()
  run(
    `INSERT INTO solicitudes (numero_ticket, fecha_recepcion, solicitante_id, estacion_id, estacion_texto,
      categoria, descripcion, medio_contacto, estado, prioridad, atendido_por, observaciones, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ticket,
      data.fecha_recepcion || timestamp,
      data.solicitante_id || null,
      data.estacion_id || null,
      data.estacion_texto || null,
      data.categoria,
      data.descripcion,
      data.medio_contacto,
      'pendiente',
      data.prioridad || 'media',
      data.atendido_por || null,
      data.observaciones || null,
      timestamp,
      timestamp,
    ]
  )
  const created = queryOne('SELECT * FROM solicitudes WHERE numero_ticket = ?', [ticket])
  res.json(created)
})

app.put('/api/solicitudes/:id', (req, res) => {
  const data = req.body
  const fields = []
  const params = []

  const allowedFields = [
    'fecha_recepcion', 'solicitante_id', 'estacion_id', 'estacion_texto',
    'categoria', 'descripcion', 'medio_contacto', 'estado', 'prioridad',
    'atendido_por', 'fecha_atencion', 'respuesta', 'observaciones'
  ]

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      fields.push(`${field}=?`)
      params.push(data[field])
    }
  }

  if (fields.length === 0) return res.json({ success: false, error: 'No fields to update' })

  fields.push('updated_at=?')
  params.push(now())
  params.push(req.params.id)

  run(`UPDATE solicitudes SET ${fields.join(', ')} WHERE id=?`, params)
  res.json({ success: true })
})

app.delete('/api/solicitudes/:id', (req, res) => {
  run('DELETE FROM evidencias WHERE solicitud_id=?', [req.params.id])
  run('DELETE FROM solicitudes WHERE id=?', [req.params.id])
  res.json({ success: true })
})

// --- Evidencias ---
app.get('/api/evidencias/:solicitudId', (req, res) => {
  res.json(queryAll('SELECT * FROM evidencias WHERE solicitud_id = ? ORDER BY created_at DESC', [req.params.solicitudId]))
})

app.post('/api/evidencias/:solicitudId/:ticket', upload.array('archivos', 10), (req, res) => {
  const solicitudId = req.params.solicitudId

  if (!req.files?.length) return res.json({ success: false, error: 'No files' })

  for (const file of req.files) {
    const ext = path.extname(file.originalname).toLowerCase()
    let tipo = 'documento'
    if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'].includes(ext)) tipo = 'screenshot'
    else if (['.eml', '.msg'].includes(ext)) tipo = 'correo'

    const relativePath = `${req.params.ticket}/${file.filename}`

    run(
      'INSERT INTO evidencias (solicitud_id, nombre_archivo, ruta_archivo, tipo, descripcion, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [solicitudId, file.originalname, relativePath, tipo, '', now()]
    )
  }

  res.json({ success: true })
})

app.delete('/api/evidencias/:id', (req, res) => {
  const evidencia = queryOne('SELECT * FROM evidencias WHERE id = ?', [req.params.id])
  if (evidencia) {
    const fullPath = path.join(EVIDENCIAS_DIR, evidencia.ruta_archivo)
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath)
  }
  run('DELETE FROM evidencias WHERE id=?', [req.params.id])
  res.json({ success: true })
})

// --- Dashboard ---
app.get('/api/dashboard', (req, res) => {
  const currentMonth = new Date().toISOString().slice(0, 7)

  const totalMes = queryOne('SELECT COUNT(*) as total FROM solicitudes WHERE fecha_recepcion LIKE ?', [`${currentMonth}%`])

  const porEstado = queryAll('SELECT estado, COUNT(*) as total FROM solicitudes WHERE fecha_recepcion LIKE ? GROUP BY estado', [`${currentMonth}%`])

  const porZonal = queryAll(`
    SELECT dz.numero, dz.nombre, COUNT(sol.id) as total
    FROM solicitudes sol
    LEFT JOIN solicitantes s ON sol.solicitante_id = s.id
    LEFT JOIN direcciones_zonales dz ON s.direccion_zonal_id = dz.id
    WHERE sol.fecha_recepcion LIKE ?
    GROUP BY dz.id ORDER BY dz.numero
  `, [`${currentMonth}%`])

  const porCategoria = queryAll('SELECT categoria, COUNT(*) as total FROM solicitudes WHERE fecha_recepcion LIKE ? GROUP BY categoria', [`${currentMonth}%`])

  const recientes = queryAll(`
    SELECT sol.id, sol.numero_ticket, sol.fecha_recepcion, sol.estado, sol.categoria, sol.descripcion,
      s.nombre as solicitante_nombre, dz.numero as zonal_numero
    FROM solicitudes sol
    LEFT JOIN solicitantes s ON sol.solicitante_id = s.id
    LEFT JOIN direcciones_zonales dz ON s.direccion_zonal_id = dz.id
    ORDER BY sol.created_at DESC LIMIT 5
  `)

  const totalGeneral = queryOne('SELECT COUNT(*) as total FROM solicitudes')

  res.json({
    totalMes: totalMes?.total || 0,
    totalGeneral: totalGeneral?.total || 0,
    porEstado,
    porZonal,
    porCategoria,
    recientes,
  })
})

// --- Reportes ---
app.get('/api/reporte', (req, res) => {
  let sql = `
    SELECT sol.numero_ticket, sol.fecha_recepcion, sol.categoria, sol.estado, sol.prioridad,
      sol.descripcion, sol.medio_contacto, sol.atendido_por, sol.fecha_atencion, sol.respuesta,
      sol.estacion_texto,
      s.nombre as solicitante, s.cargo as solicitante_cargo,
      dz.numero as zonal_numero, dz.nombre as zonal_nombre,
      e.nombre as estacion, e.codigo as estacion_codigo
    FROM solicitudes sol
    LEFT JOIN solicitantes s ON sol.solicitante_id = s.id
    LEFT JOIN direcciones_zonales dz ON s.direccion_zonal_id = dz.id
    LEFT JOIN estaciones e ON sol.estacion_id = e.id
    WHERE 1=1
  `
  const params = []
  const q = req.query

  if (q.fecha_desde) { sql += ' AND sol.fecha_recepcion >= ?'; params.push(q.fecha_desde) }
  if (q.fecha_hasta) { sql += ' AND sol.fecha_recepcion <= ?'; params.push(q.fecha_hasta + 'T23:59:59') }
  if (q.zonal_id) { sql += ' AND s.direccion_zonal_id = ?'; params.push(q.zonal_id) }
  if (q.categoria) { sql += ' AND sol.categoria = ?'; params.push(q.categoria) }
  if (q.estado) { sql += ' AND sol.estado = ?'; params.push(q.estado) }

  sql += ' ORDER BY sol.fecha_recepcion DESC'
  res.json(queryAll(sql, params))
})

// SPA fallback - serve index.html for any non-API route
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' })
  const indexPath = path.join(distPath, 'index.html')
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath)
  } else {
    res.status(200).send('Run "npm run build" first, then restart the server. For development use "npm run dev".')
  }
})

// ============ START ============
async function start() {
  const SQL = await initSqlJs()

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA journal_mode=WAL')
  db.run('PRAGMA foreign_keys=ON')
  createTables()
  seedData()
  saveDb()

  app.listen(PORT, '0.0.0.0', () => {
    console.log(``)
    console.log(`  CEDIMAC - Sistema de Soporte`)
    console.log(`  Servidor iniciado en: http://localhost:${PORT}`)
    console.log(`  Acceso en red: http://<TU-IP>:${PORT}`)
    console.log(`  Base de datos: ${DB_PATH}`)
    console.log(``)
  })
}

start().catch(err => {
  console.error('Error al iniciar:', err)
  process.exit(1)
})
