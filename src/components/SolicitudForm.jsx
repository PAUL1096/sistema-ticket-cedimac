import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useZonales, useSolicitantes, useEstaciones, useSolicitud, api } from '../hooks/useDatabase'

const categorias = [
  { value: 'mantenimiento', label: 'Mantenimiento' },
  { value: 'calibracion', label: 'Calibracion' },
  { value: 'configuracion', label: 'Configuracion' },
  { value: 'consulta', label: 'Consulta' },
  { value: 'otro', label: 'Otro' },
]

const medios = [
  { value: 'telefono', label: 'Telefono' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'correo', label: 'Correo electronico' },
  { value: 'presencial', label: 'Presencial' },
  { value: 'otro', label: 'Otro' },
]

const prioridades = [
  { value: 'baja', label: 'Baja' },
  { value: 'media', label: 'Media' },
  { value: 'alta', label: 'Alta' },
]

export default function SolicitudForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()

  const { data: zonales } = useZonales()
  const { data: solicitantes } = useSolicitantes()
  const { data: estaciones } = useEstaciones()
  const { data: existingSolicitud } = useSolicitud(id)

  const [form, setForm] = useState({
    fecha_recepcion: new Date().toISOString().slice(0, 16),
    solicitante_id: '',
    estacion_id: '',
    estacion_texto: '',
    categoria: 'consulta',
    descripcion: '',
    medio_contacto: 'telefono',
    prioridad: 'media',
    atendido_por: '',
    observaciones: '',
  })

  const [useCustomEstacion, setUseCustomEstacion] = useState(false)
  const [pendingFiles, setPendingFiles] = useState([])
  const [saving, setSaving] = useState(false)
  const [selectedZonalFilter, setSelectedZonalFilter] = useState('')

  useEffect(() => {
    if (isEdit && existingSolicitud) {
      setForm({
        fecha_recepcion: existingSolicitud.fecha_recepcion?.slice(0, 16) || '',
        solicitante_id: existingSolicitud.solicitante_id || '',
        estacion_id: existingSolicitud.estacion_id || '',
        estacion_texto: existingSolicitud.estacion_texto || '',
        categoria: existingSolicitud.categoria || 'consulta',
        descripcion: existingSolicitud.descripcion || '',
        medio_contacto: existingSolicitud.medio_contacto || 'telefono',
        prioridad: existingSolicitud.prioridad || 'media',
        atendido_por: existingSolicitud.atendido_por || '',
        observaciones: existingSolicitud.observaciones || '',
      })
      if (existingSolicitud.estacion_texto && !existingSolicitud.estacion_id) {
        setUseCustomEstacion(true)
      }
    }
  }, [isEdit, existingSolicitud])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files)
    setPendingFiles(prev => [...prev, ...files])
    e.target.value = ''
  }

  const removePendingFile = (index) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const data = {
        ...form,
        solicitante_id: form.solicitante_id || null,
        estacion_id: useCustomEstacion ? null : (form.estacion_id || null),
        estacion_texto: useCustomEstacion ? form.estacion_texto : null,
      }

      let solicitud
      if (isEdit) {
        await api.updateSolicitud(parseInt(id), data)
        solicitud = await api.updateSolicitud(parseInt(id), data) // get updated
        solicitud = { id: parseInt(id), numero_ticket: existingSolicitud?.numero_ticket }
      } else {
        solicitud = await api.createSolicitud(data)
      }

      if (solicitud && pendingFiles.length > 0) {
        await api.uploadEvidencias(solicitud.id, solicitud.numero_ticket, pendingFiles)
      }

      navigate(isEdit ? `/solicitudes/${id}` : '/solicitudes')
    } catch (err) {
      alert('Error al guardar: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const filteredSolicitantes = selectedZonalFilter
    ? solicitantes?.filter(s => s.direccion_zonal_id === parseInt(selectedZonalFilter))
    : solicitantes

  const filteredEstaciones = selectedZonalFilter
    ? estaciones?.filter(e => e.direccion_zonal_id === parseInt(selectedZonalFilter))
    : estaciones

  return (
    <div className="max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        {isEdit ? 'Editar Solicitud' : 'Nueva Solicitud'}
      </h2>

      <form onSubmit={handleSubmit} className="card space-y-5">
        {/* Fecha y Medio */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de Recepcion</label>
            <input
              type="datetime-local"
              name="fecha_recepcion"
              value={form.fecha_recepcion}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Medio de Contacto</label>
            <select name="medio_contacto" value={form.medio_contacto} onChange={handleChange} className="select-field">
              {medios.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
        </div>

        {/* Filtro de zonal */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Direccion Zonal</label>
          <select
            value={selectedZonalFilter}
            onChange={(e) => {
              setSelectedZonalFilter(e.target.value)
              setForm({ ...form, solicitante_id: '', estacion_id: '' })
            }}
            className="select-field"
          >
            <option value="">-- Todas las zonales --</option>
            {zonales?.map(z => <option key={z.id} value={z.id}>Zonal {z.numero} - {z.nombre}</option>)}
          </select>
        </div>

        {/* Solicitante */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Solicitante</label>
          <select name="solicitante_id" value={form.solicitante_id} onChange={handleChange} className="select-field">
            <option value="">-- Seleccionar solicitante --</option>
            {filteredSolicitantes?.map(s => (
              <option key={s.id} value={s.id}>
                {s.nombre} {s.cargo ? `(${s.cargo})` : ''} - Zonal {s.zonal_numero}
              </option>
            ))}
          </select>
        </div>

        {/* Estacion */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-gray-700">Estacion</label>
            <label className="flex items-center gap-2 text-sm text-gray-500 cursor-pointer">
              <input
                type="checkbox"
                checked={useCustomEstacion}
                onChange={(e) => {
                  setUseCustomEstacion(e.target.checked)
                  setForm({ ...form, estacion_id: '', estacion_texto: '' })
                }}
                className="rounded"
              />
              Estacion no registrada
            </label>
          </div>
          {useCustomEstacion ? (
            <input
              type="text"
              name="estacion_texto"
              value={form.estacion_texto}
              onChange={handleChange}
              placeholder="Nombre o codigo de la estacion"
              className="input-field"
            />
          ) : (
            <select name="estacion_id" value={form.estacion_id} onChange={handleChange} className="select-field">
              <option value="">-- Seleccionar estacion (opcional) --</option>
              {filteredEstaciones?.map(e => (
                <option key={e.id} value={e.id}>
                  {e.codigo ? `[${e.codigo}] ` : ''}{e.nombre} ({e.tipo})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Categoria y Prioridad */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
            <select name="categoria" value={form.categoria} onChange={handleChange} className="select-field">
              {categorias.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prioridad</label>
            <select name="prioridad" value={form.prioridad} onChange={handleChange} className="select-field">
              {prioridades.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
        </div>

        {/* Descripcion */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descripcion de la Solicitud</label>
          <textarea
            name="descripcion"
            value={form.descripcion}
            onChange={handleChange}
            rows={4}
            className="input-field"
            placeholder="Describa el detalle de la consulta o solicitud..."
            required
          />
        </div>

        {/* Atendido por */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Atendido por (CEDIMAC)</label>
          <input
            type="text"
            name="atendido_por"
            value={form.atendido_por}
            onChange={handleChange}
            className="input-field"
            placeholder="Nombre del tecnico que atiende"
          />
        </div>

        {/* Observaciones */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Observaciones</label>
          <textarea
            name="observaciones"
            value={form.observaciones}
            onChange={handleChange}
            rows={2}
            className="input-field"
            placeholder="Notas adicionales..."
          />
        </div>

        {/* Evidencias */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Evidencias</label>
          <label className="btn-secondary flex items-center gap-2 cursor-pointer w-fit">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
            Adjuntar archivos
            <input type="file" multiple onChange={handleFileChange} className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.eml,.msg" />
          </label>
          {pendingFiles.length > 0 && (
            <ul className="mt-2 space-y-1">
              {pendingFiles.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-sm bg-gray-50 px-3 py-1.5 rounded">
                  <span className="flex-1 truncate">{f.name}</span>
                  <button type="button" onClick={() => removePendingFile(i)} className="text-red-500 hover:text-red-700">
                    &times;
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Botones */}
        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Guardando...' : (isEdit ? 'Actualizar' : 'Registrar Solicitud')}
          </button>
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  )
}
