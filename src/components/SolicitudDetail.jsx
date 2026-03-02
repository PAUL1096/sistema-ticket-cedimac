import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSolicitud, useEvidencias, api } from '../hooks/useDatabase'

const estadoLabels = {
  pendiente: 'Pendiente',
  en_proceso: 'En Proceso',
  resuelto: 'Resuelto',
  derivado: 'Derivado',
}

const categoriaLabels = {
  mantenimiento: 'Mantenimiento',
  calibracion: 'Calibracion',
  configuracion: 'Configuracion',
  consulta: 'Consulta',
  otro: 'Otro',
}

export default function SolicitudDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: sol, loading, reload } = useSolicitud(id)
  const { data: evidencias, reload: reloadEvidencias } = useEvidencias(id)

  const [showResolve, setShowResolve] = useState(false)
  const [respuesta, setRespuesta] = useState('')
  const [saving, setSaving] = useState(false)

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-200 border-t-primary-600"></div>
      </div>
    )
  }

  if (!sol) return <div className="text-center py-12 text-gray-400">Solicitud no encontrada</div>

  const handleChangeEstado = async (nuevoEstado) => {
    await api?.updateSolicitud(parseInt(id), { estado: nuevoEstado })
    reload()
  }

  const handleResolve = async () => {
    setSaving(true)
    await api?.updateSolicitud(parseInt(id), {
      estado: 'resuelto',
      respuesta,
      fecha_atencion: new Date().toISOString(),
    })
    setSaving(false)
    setShowResolve(false)
    reload()
  }

  const handleAddEvidencia = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length && sol) {
      await api.uploadEvidencias(parseInt(id), sol.numero_ticket, files)
      reloadEvidencias()
    }
    e.target.value = ''
  }

  const handleDeleteEvidencia = async (evidId) => {
    if (confirm('Eliminar esta evidencia?')) {
      await api?.deleteEvidencia(evidId)
      reloadEvidencias()
    }
  }

  const handleDelete = async () => {
    if (confirm('Eliminar esta solicitud? Esta accion no se puede deshacer.')) {
      await api?.deleteSolicitud(parseInt(id))
      navigate('/solicitudes')
    }
  }

  const estacion = sol.estacion_nombre
    ? `${sol.estacion_codigo ? `[${sol.estacion_codigo}] ` : ''}${sol.estacion_nombre} (${sol.estacion_tipo})`
    : sol.estacion_texto || 'No especificada'

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => navigate('/solicitudes')} className="text-primary-600 text-sm hover:underline mb-1 block">
            &larr; Volver a solicitudes
          </button>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
            {sol.numero_ticket}
            <span className={`badge badge-${sol.estado}`}>{estadoLabels[sol.estado]}</span>
          </h2>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate(`/solicitudes/${id}/editar`)} className="btn-secondary">
            Editar
          </button>
          <button onClick={handleDelete} className="btn-danger">
            Eliminar
          </button>
        </div>
      </div>

      {/* Info principal */}
      <div className="card">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <Field label="Fecha de Recepcion" value={formatDateTime(sol.fecha_recepcion)} />
          <Field label="Medio de Contacto" value={sol.medio_contacto} />
          <Field label="Categoria" value={categoriaLabels[sol.categoria] || sol.categoria} />
          <Field label="Prioridad">
            <span className={`badge badge-${sol.prioridad}`}>{sol.prioridad}</span>
          </Field>
          <Field label="Solicitante" value={sol.solicitante_nombre || 'No especificado'} />
          <Field label="Direccion Zonal" value={sol.zonal_numero ? `Zonal ${sol.zonal_numero} - ${sol.zonal_nombre}` : 'No especificada'} />
          <Field label="Estacion" value={estacion} />
          <Field label="Atendido por" value={sol.atendido_por || 'Sin asignar'} />
          <Field label="Fecha de Atencion" value={sol.fecha_atencion ? formatDateTime(sol.fecha_atencion) : 'Pendiente'} />
        </div>

        <div className="mt-4 pt-4 border-t">
          <h4 className="text-sm font-medium text-gray-500 mb-1">Descripcion</h4>
          <p className="text-gray-800 whitespace-pre-wrap">{sol.descripcion}</p>
        </div>

        {sol.observaciones && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="text-sm font-medium text-gray-500 mb-1">Observaciones</h4>
            <p className="text-gray-700 whitespace-pre-wrap">{sol.observaciones}</p>
          </div>
        )}

        {sol.respuesta && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="text-sm font-medium text-gray-500 mb-1">Respuesta / Solucion</h4>
            <p className="text-gray-800 whitespace-pre-wrap bg-green-50 p-3 rounded-lg">{sol.respuesta}</p>
          </div>
        )}
      </div>

      {/* Cambiar estado */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-700 mb-3">Cambiar Estado</h3>
        <div className="flex gap-2 flex-wrap">
          {sol.estado !== 'pendiente' && (
            <button onClick={() => handleChangeEstado('pendiente')} className="btn-secondary">Pendiente</button>
          )}
          {sol.estado !== 'en_proceso' && (
            <button onClick={() => handleChangeEstado('en_proceso')} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">En Proceso</button>
          )}
          {sol.estado !== 'resuelto' && (
            <button onClick={() => setShowResolve(true)} className="btn-success">Marcar como Resuelto</button>
          )}
          {sol.estado !== 'derivado' && (
            <button onClick={() => handleChangeEstado('derivado')} className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 text-sm font-medium">Derivar</button>
          )}
        </div>

        {showResolve && (
          <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
            <label className="block text-sm font-medium text-gray-700 mb-1">Respuesta / Solucion</label>
            <textarea
              value={respuesta}
              onChange={(e) => setRespuesta(e.target.value)}
              rows={3}
              className="input-field mb-3"
              placeholder="Describa la solucion brindada..."
            />
            <div className="flex gap-2">
              <button onClick={handleResolve} disabled={saving} className="btn-success">
                {saving ? 'Guardando...' : 'Confirmar Resolucion'}
              </button>
              <button onClick={() => setShowResolve(false)} className="btn-secondary">Cancelar</button>
            </div>
          </div>
        )}
      </div>

      {/* Evidencias */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Evidencias</h3>
          <label className="btn-secondary flex items-center gap-2 text-sm cursor-pointer">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
            Adjuntar
            <input type="file" multiple onChange={handleAddEvidencia} className="hidden" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.eml,.msg" />
          </label>
        </div>

        {evidencias?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {evidencias.map(ev => (
              <div key={ev.id} className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg border">
                <FileIcon tipo={ev.tipo} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{ev.nombre_archivo}</p>
                  <p className="text-xs text-gray-400">{ev.tipo} - {formatDate(ev.created_at)}</p>
                </div>
                <div className="flex gap-1">
                  <a
                    href={api.getEvidenciaUrl(ev.ruta_archivo)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-800 p-1"
                    title="Abrir"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                  <button
                    onClick={() => handleDeleteEvidencia(ev.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                    title="Eliminar"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm">No hay evidencias adjuntas</p>
        )}
      </div>
    </div>
  )
}

function Field({ label, value, children }) {
  return (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
      {children || <p className="text-gray-800 mt-0.5">{value}</p>}
    </div>
  )
}

function FileIcon({ tipo }) {
  const colors = {
    screenshot: 'text-green-500',
    correo: 'text-blue-500',
    documento: 'text-red-500',
  }
  return (
    <div className={`w-8 h-8 flex items-center justify-center rounded bg-gray-200 ${colors[tipo] || 'text-gray-500'}`}>
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    </div>
  )
}

function formatDateTime(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function formatDate(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
