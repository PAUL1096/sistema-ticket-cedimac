import { useDashboard } from '../hooks/useDatabase'
import { useNavigate } from 'react-router-dom'

const estadoLabels = {
  pendiente: 'Pendientes',
  en_proceso: 'En Proceso',
  resuelto: 'Resueltos',
  derivado: 'Derivados',
}

const categoriaLabels = {
  mantenimiento: 'Mantenimiento',
  calibracion: 'Calibracion',
  configuracion: 'Configuracion',
  consulta: 'Consulta',
  otro: 'Otro',
}

export default function Dashboard() {
  const { data: stats, loading } = useDashboard()
  const navigate = useNavigate()

  if (loading) return <LoadingSpinner />

  const s = stats || {}

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>

      {/* Metricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard label="Solicitudes del Mes" value={s.totalMes || 0} color="blue" />
        <StatCard
          label="Pendientes"
          value={s.porEstado?.find(e => e.estado === 'pendiente')?.total || 0}
          color="yellow"
        />
        <StatCard
          label="En Proceso"
          value={s.porEstado?.find(e => e.estado === 'en_proceso')?.total || 0}
          color="indigo"
        />
        <StatCard
          label="Resueltos"
          value={s.porEstado?.find(e => e.estado === 'resuelto')?.total || 0}
          color="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Por Zonal */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Solicitudes por Zonal (Mes)</h3>
          {s.porZonal?.length > 0 ? (
            <div className="space-y-2">
              {s.porZonal.map(z => (
                <div key={z.numero} className="flex items-center gap-3">
                  <span className="text-sm text-gray-600 w-24">Zonal {z.numero}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                    <div
                      className="bg-primary-500 h-full rounded-full flex items-center justify-end pr-2 text-xs text-white font-medium min-w-[2rem]"
                      style={{ width: `${Math.max((z.total / Math.max(s.totalMes, 1)) * 100, 10)}%` }}
                    >
                      {z.total}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">Sin datos este mes</p>
          )}
        </div>

        {/* Por Categoria */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 text-gray-700">Por Categoria (Mes)</h3>
          {s.porCategoria?.length > 0 ? (
            <div className="space-y-3">
              {s.porCategoria.map(c => (
                <div key={c.categoria} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {categoriaLabels[c.categoria] || c.categoria}
                  </span>
                  <span className="badge bg-gray-100 text-gray-700">{c.total}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">Sin datos este mes</p>
          )}
        </div>
      </div>

      {/* Solicitudes recientes */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">Solicitudes Recientes</h3>
          <button onClick={() => navigate('/solicitudes')} className="text-primary-600 text-sm hover:underline">
            Ver todas
          </button>
        </div>
        {s.recientes?.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-500">
                <th className="pb-2 font-medium">Ticket</th>
                <th className="pb-2 font-medium">Fecha</th>
                <th className="pb-2 font-medium">Solicitante</th>
                <th className="pb-2 font-medium">Categoria</th>
                <th className="pb-2 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {s.recientes.map(r => (
                <tr
                  key={r.id}
                  className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate(`/solicitudes/${r.id}`)}
                >
                  <td className="py-2 font-mono text-primary-600">{r.numero_ticket}</td>
                  <td className="py-2 text-gray-600">{formatDate(r.fecha_recepcion)}</td>
                  <td className="py-2">{r.solicitante_nombre || '-'}</td>
                  <td className="py-2">{categoriaLabels[r.categoria] || r.categoria}</td>
                  <td className="py-2">
                    <span className={`badge badge-${r.estado}`}>
                      {estadoLabels[r.estado] || r.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-gray-400 text-sm">No hay solicitudes registradas</p>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, color }) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    indigo: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  }
  return (
    <div className={`rounded-xl border p-5 ${colorClasses[color]}`}>
      <p className="text-3xl font-bold">{value}</p>
      <p className="text-sm mt-1 opacity-80">{label}</p>
    </div>
  )
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-200 border-t-primary-600"></div>
    </div>
  )
}

function formatDate(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
