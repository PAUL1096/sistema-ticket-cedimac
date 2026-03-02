import { useState } from 'react'
import { useZonales, api } from '../hooks/useDatabase'

const categoriaLabels = {
  mantenimiento: 'Mantenimiento',
  calibracion: 'Calibracion',
  configuracion: 'Configuracion',
  consulta: 'Consulta',
  otro: 'Otro',
}

const estadoLabels = {
  pendiente: 'Pendiente',
  en_proceso: 'En Proceso',
  resuelto: 'Resuelto',
  derivado: 'Derivado',
}

export default function Reportes() {
  const { data: zonales } = useZonales()
  const [filters, setFilters] = useState({
    fecha_desde: '',
    fecha_hasta: '',
    zonal_id: '',
    categoria: '',
    estado: '',
  })
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleGenerate = async () => {
    setLoading(true)
    const activeFilters = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '')
    )
    const data = await api?.getReporte(activeFilters)
    setResults(data || [])
    setLoading(false)
  }

  const handleExportCSV = async () => {
    if (!results?.length) return

    const headers = [
      'Ticket', 'Fecha', 'Categoria', 'Estado', 'Prioridad',
      'Solicitante', 'Cargo', 'Zonal', 'Estacion',
      'Descripcion', 'Medio', 'Atendido Por', 'Fecha Atencion', 'Respuesta'
    ]

    const rows = results.map(r => [
      r.numero_ticket,
      formatDate(r.fecha_recepcion),
      categoriaLabels[r.categoria] || r.categoria,
      estadoLabels[r.estado] || r.estado,
      r.prioridad,
      r.solicitante || '',
      r.solicitante_cargo || '',
      r.zonal_numero ? `Zonal ${r.zonal_numero}` : '',
      r.estacion || r.estacion_texto || '',
      (r.descripcion || '').replace(/"/g, '""'),
      r.medio_contacto || '',
      r.atendido_por || '',
      r.fecha_atencion ? formatDate(r.fecha_atencion) : '',
      (r.respuesta || '').replace(/"/g, '""'),
    ])

    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    const desde = filters.fecha_desde || 'inicio'
    const hasta = filters.fecha_hasta || 'actual'
    const defaultName = `reporte_cedimac_${desde}_${hasta}.csv`

    await api?.exportCSV(csv, defaultName)
  }

  // Resumen estadistico
  const summary = results ? {
    total: results.length,
    porEstado: Object.entries(
      results.reduce((acc, r) => { acc[r.estado] = (acc[r.estado] || 0) + 1; return acc }, {})
    ),
    porCategoria: Object.entries(
      results.reduce((acc, r) => { acc[r.categoria] = (acc[r.categoria] || 0) + 1; return acc }, {})
    ),
    porZonal: Object.entries(
      results.reduce((acc, r) => {
        const key = r.zonal_numero ? `Zonal ${r.zonal_numero}` : 'Sin zonal'
        acc[key] = (acc[key] || 0) + 1
        return acc
      }, {})
    ),
  } : null

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Reportes</h2>

      {/* Filtros */}
      <div className="card">
        <h3 className="font-semibold text-gray-700 mb-3">Filtros del Reporte</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">Desde</label>
            <input
              type="date"
              value={filters.fecha_desde}
              onChange={(e) => setFilters({ ...filters, fecha_desde: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Hasta</label>
            <input
              type="date"
              value={filters.fecha_hasta}
              onChange={(e) => setFilters({ ...filters, fecha_hasta: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Zonal</label>
            <select
              value={filters.zonal_id}
              onChange={(e) => setFilters({ ...filters, zonal_id: e.target.value })}
              className="select-field"
            >
              <option value="">Todas</option>
              {zonales?.map(z => <option key={z.id} value={z.id}>Zonal {z.numero}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Categoria</label>
            <select
              value={filters.categoria}
              onChange={(e) => setFilters({ ...filters, categoria: e.target.value })}
              className="select-field"
            >
              <option value="">Todas</option>
              {Object.entries(categoriaLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Estado</label>
            <select
              value={filters.estado}
              onChange={(e) => setFilters({ ...filters, estado: e.target.value })}
              className="select-field"
            >
              <option value="">Todos</option>
              {Object.entries(estadoLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-4">
          <button onClick={handleGenerate} disabled={loading} className="btn-primary">
            {loading ? 'Generando...' : 'Generar Reporte'}
          </button>
          {results?.length > 0 && (
            <button onClick={handleExportCSV} className="btn-success">
              Exportar CSV
            </button>
          )}
        </div>
      </div>

      {/* Resumen */}
      {summary && (
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-4">Resumen ({summary.total} solicitudes)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2">Por Estado</h4>
              {summary.porEstado.map(([estado, count]) => (
                <div key={estado} className="flex justify-between text-sm py-1">
                  <span className={`badge badge-${estado}`}>{estadoLabels[estado] || estado}</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2">Por Categoria</h4>
              {summary.porCategoria.map(([cat, count]) => (
                <div key={cat} className="flex justify-between text-sm py-1">
                  <span>{categoriaLabels[cat] || cat}</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500 mb-2">Por Zonal</h4>
              {summary.porZonal.map(([zonal, count]) => (
                <div key={zonal} className="flex justify-between text-sm py-1">
                  <span>{zonal}</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tabla de resultados */}
      {results && (
        <div className="card overflow-x-auto p-0">
          {results.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr className="text-left text-gray-500">
                  <th className="px-4 py-3 font-medium">Ticket</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Solicitante</th>
                  <th className="px-4 py-3 font-medium">Zonal</th>
                  <th className="px-4 py-3 font-medium">Estacion</th>
                  <th className="px-4 py-3 font-medium">Categoria</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Atendido por</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="px-4 py-2 font-mono text-primary-600">{r.numero_ticket}</td>
                    <td className="px-4 py-2 text-gray-600">{formatDate(r.fecha_recepcion)}</td>
                    <td className="px-4 py-2">{r.solicitante || '-'}</td>
                    <td className="px-4 py-2">{r.zonal_numero ? `Zonal ${r.zonal_numero}` : '-'}</td>
                    <td className="px-4 py-2">{r.estacion || r.estacion_texto || '-'}</td>
                    <td className="px-4 py-2">{categoriaLabels[r.categoria] || r.categoria}</td>
                    <td className="px-4 py-2">
                      <span className={`badge badge-${r.estado}`}>{estadoLabels[r.estado]}</span>
                    </td>
                    <td className="px-4 py-2">{r.atendido_por || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-center text-gray-400 py-8">No se encontraron resultados con los filtros seleccionados</p>
          )}
        </div>
      )}
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
