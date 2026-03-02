import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSolicitudes, useZonales } from '../hooks/useDatabase'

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

export default function SolicitudList() {
  const navigate = useNavigate()
  const { data: zonales } = useZonales()

  const [filters, setFilters] = useState({
    estado: '',
    categoria: '',
    zonal_id: '',
    fecha_desde: '',
    fecha_hasta: '',
    busqueda: '',
  })

  const activeFilters = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== '')
  )
  const { data: solicitudes, loading } = useSolicitudes(activeFilters)

  const handleFilter = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Solicitudes</h2>
        <button onClick={() => navigate('/solicitudes/nueva')} className="btn-primary">
          + Nueva Solicitud
        </button>
      </div>

      {/* Filtros */}
      <div className="card">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <input
            type="text"
            placeholder="Buscar..."
            value={filters.busqueda}
            onChange={(e) => handleFilter('busqueda', e.target.value)}
            className="input-field"
          />
          <select
            value={filters.estado}
            onChange={(e) => handleFilter('estado', e.target.value)}
            className="select-field"
          >
            <option value="">Todos los estados</option>
            {Object.entries(estadoLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select
            value={filters.categoria}
            onChange={(e) => handleFilter('categoria', e.target.value)}
            className="select-field"
          >
            <option value="">Todas las categorias</option>
            {Object.entries(categoriaLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select
            value={filters.zonal_id}
            onChange={(e) => handleFilter('zonal_id', e.target.value)}
            className="select-field"
          >
            <option value="">Todas las zonales</option>
            {zonales?.map(z => <option key={z.id} value={z.id}>Zonal {z.numero}</option>)}
          </select>
          <input
            type="date"
            value={filters.fecha_desde}
            onChange={(e) => handleFilter('fecha_desde', e.target.value)}
            className="input-field"
            title="Desde"
          />
          <input
            type="date"
            value={filters.fecha_hasta}
            onChange={(e) => handleFilter('fecha_hasta', e.target.value)}
            className="input-field"
            title="Hasta"
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="card overflow-x-auto p-0">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary-200 border-t-primary-600"></div>
          </div>
        ) : !solicitudes?.length ? (
          <div className="text-center py-12 text-gray-400">
            No se encontraron solicitudes
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr className="text-left text-gray-500">
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Solicitante</th>
                <th className="px-4 py-3 font-medium">Zonal</th>
                <th className="px-4 py-3 font-medium">Categoria</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Prioridad</th>
              </tr>
            </thead>
            <tbody>
              {solicitudes.map(sol => (
                <tr
                  key={sol.id}
                  className="border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/solicitudes/${sol.id}`)}
                >
                  <td className="px-4 py-3 font-mono text-primary-600 font-medium">{sol.numero_ticket}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(sol.fecha_recepcion)}</td>
                  <td className="px-4 py-3">{sol.solicitante_nombre || '-'}</td>
                  <td className="px-4 py-3">{sol.zonal_numero ? `Zonal ${sol.zonal_numero}` : '-'}</td>
                  <td className="px-4 py-3">{categoriaLabels[sol.categoria] || sol.categoria}</td>
                  <td className="px-4 py-3">
                    <span className={`badge badge-${sol.estado}`}>
                      {estadoLabels[sol.estado] || sol.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge badge-${sol.prioridad}`}>
                      {sol.prioridad}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="text-sm text-gray-400">
        {solicitudes?.length || 0} solicitud(es) encontrada(s)
      </div>
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
