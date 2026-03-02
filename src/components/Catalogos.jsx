import { useState } from 'react'
import { useZonales, useSolicitantes, useEstaciones, api } from '../hooks/useDatabase'

export default function Catalogos() {
  const [tab, setTab] = useState('solicitantes')

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-800">Catalogos</h2>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        {['solicitantes', 'estaciones', 'zonales'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === t ? 'bg-white shadow text-primary-700' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'solicitantes' && <SolicitantesTab />}
      {tab === 'estaciones' && <EstacionesTab />}
      {tab === 'zonales' && <ZonalesTab />}
    </div>
  )
}

function SolicitantesTab() {
  const { data: solicitantes, reload } = useSolicitantes()
  const { data: zonales } = useZonales()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ nombre: '', cargo: '', direccion_zonal_id: '', telefono: '', email: '' })

  const openNew = () => {
    setForm({ nombre: '', cargo: '', direccion_zonal_id: '', telefono: '', email: '' })
    setEditId(null)
    setShowForm(true)
  }

  const openEdit = (s) => {
    setForm({ nombre: s.nombre, cargo: s.cargo || '', direccion_zonal_id: s.direccion_zonal_id || '', telefono: s.telefono || '', email: s.email || '' })
    setEditId(s.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    const data = { ...form, direccion_zonal_id: form.direccion_zonal_id || null }
    if (editId) {
      await api?.updateSolicitante(editId, data)
    } else {
      await api?.createSolicitante(data)
    }
    setShowForm(false)
    reload()
  }

  const handleDelete = async (id) => {
    if (confirm('Eliminar este solicitante?')) {
      await api?.deleteSolicitante(id)
      reload()
    }
  }

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-700">Solicitantes</h3>
        <button onClick={openNew} className="btn-primary text-sm">+ Nuevo</button>
      </div>

      {showForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-4 border">
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" />
            <input placeholder="Cargo" value={form.cargo} onChange={e => setForm({ ...form, cargo: e.target.value })} className="input-field" />
            <select value={form.direccion_zonal_id} onChange={e => setForm({ ...form, direccion_zonal_id: e.target.value })} className="select-field">
              <option value="">-- Zonal --</option>
              {zonales?.map(z => <option key={z.id} value={z.id}>Zonal {z.numero}</option>)}
            </select>
            <input placeholder="Telefono" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} className="input-field" />
            <input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="input-field" />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} disabled={!form.nombre} className="btn-primary text-sm">Guardar</button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancelar</button>
          </div>
        </div>
      )}

      <table className="w-full text-sm">
        <thead className="border-b text-left text-gray-500">
          <tr>
            <th className="pb-2 font-medium">Nombre</th>
            <th className="pb-2 font-medium">Cargo</th>
            <th className="pb-2 font-medium">Zonal</th>
            <th className="pb-2 font-medium">Telefono</th>
            <th className="pb-2 font-medium">Email</th>
            <th className="pb-2 font-medium w-20"></th>
          </tr>
        </thead>
        <tbody>
          {solicitantes?.map(s => (
            <tr key={s.id} className="border-b border-gray-100">
              <td className="py-2">{s.nombre}</td>
              <td className="py-2 text-gray-600">{s.cargo || '-'}</td>
              <td className="py-2 text-gray-600">{s.zonal_numero ? `Zonal ${s.zonal_numero}` : '-'}</td>
              <td className="py-2 text-gray-600">{s.telefono || '-'}</td>
              <td className="py-2 text-gray-600">{s.email || '-'}</td>
              <td className="py-2">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(s)} className="text-primary-600 hover:text-primary-800 text-xs">Editar</button>
                  <button onClick={() => handleDelete(s.id)} className="text-red-500 hover:text-red-700 text-xs">Eliminar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!solicitantes?.length && <p className="text-center text-gray-400 py-4 text-sm">No hay solicitantes registrados</p>}
    </div>
  )
}

function EstacionesTab() {
  const { data: estaciones, reload } = useEstaciones()
  const { data: zonales } = useZonales()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ codigo: '', nombre: '', tipo: 'automatica', direccion_zonal_id: '' })

  const openNew = () => {
    setForm({ codigo: '', nombre: '', tipo: 'automatica', direccion_zonal_id: '' })
    setEditId(null)
    setShowForm(true)
  }

  const openEdit = (e) => {
    setForm({ codigo: e.codigo || '', nombre: e.nombre, tipo: e.tipo || 'automatica', direccion_zonal_id: e.direccion_zonal_id || '' })
    setEditId(e.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    const data = { ...form, direccion_zonal_id: form.direccion_zonal_id || null }
    if (editId) {
      await api?.updateEstacion(editId, data)
    } else {
      await api?.createEstacion(data)
    }
    setShowForm(false)
    reload()
  }

  const handleDelete = async (id) => {
    if (confirm('Eliminar esta estacion?')) {
      await api?.deleteEstacion(id)
      reload()
    }
  }

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-700">Estaciones</h3>
        <button onClick={openNew} className="btn-primary text-sm">+ Nueva</button>
      </div>

      {showForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-4 border">
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Codigo" value={form.codigo} onChange={e => setForm({ ...form, codigo: e.target.value })} className="input-field" />
            <input placeholder="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" />
            <select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })} className="select-field">
              <option value="automatica">Automatica</option>
              <option value="convencional">Convencional</option>
            </select>
            <select value={form.direccion_zonal_id} onChange={e => setForm({ ...form, direccion_zonal_id: e.target.value })} className="select-field">
              <option value="">-- Zonal --</option>
              {zonales?.map(z => <option key={z.id} value={z.id}>Zonal {z.numero}</option>)}
            </select>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} disabled={!form.nombre} className="btn-primary text-sm">Guardar</button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancelar</button>
          </div>
        </div>
      )}

      <table className="w-full text-sm">
        <thead className="border-b text-left text-gray-500">
          <tr>
            <th className="pb-2 font-medium">Codigo</th>
            <th className="pb-2 font-medium">Nombre</th>
            <th className="pb-2 font-medium">Tipo</th>
            <th className="pb-2 font-medium">Zonal</th>
            <th className="pb-2 font-medium w-20"></th>
          </tr>
        </thead>
        <tbody>
          {estaciones?.map(e => (
            <tr key={e.id} className="border-b border-gray-100">
              <td className="py-2 font-mono text-gray-600">{e.codigo || '-'}</td>
              <td className="py-2">{e.nombre}</td>
              <td className="py-2 text-gray-600">{e.tipo}</td>
              <td className="py-2 text-gray-600">{e.zonal_numero ? `Zonal ${e.zonal_numero}` : '-'}</td>
              <td className="py-2">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(e)} className="text-primary-600 hover:text-primary-800 text-xs">Editar</button>
                  <button onClick={() => handleDelete(e.id)} className="text-red-500 hover:text-red-700 text-xs">Eliminar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!estaciones?.length && <p className="text-center text-gray-400 py-4 text-sm">No hay estaciones registradas</p>}
    </div>
  )
}

function ZonalesTab() {
  const { data: zonales, reload } = useZonales()
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ numero: '', nombre: '' })

  const openNew = () => {
    setForm({ numero: '', nombre: '' })
    setEditId(null)
    setShowForm(true)
  }

  const openEdit = (z) => {
    setForm({ numero: z.numero, nombre: z.nombre })
    setEditId(z.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    if (editId) {
      await api?.updateZonal(editId, form)
    } else {
      await api?.createZonal(form)
    }
    setShowForm(false)
    reload()
  }

  const handleDelete = async (id) => {
    if (confirm('Eliminar esta direccion zonal?')) {
      await api?.deleteZonal(id)
      reload()
    }
  }

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-700">Direcciones Zonales</h3>
        <button onClick={openNew} className="btn-primary text-sm">+ Nueva</button>
      </div>

      {showForm && (
        <div className="bg-gray-50 p-4 rounded-lg mb-4 border">
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Numero *" value={form.numero} onChange={e => setForm({ ...form, numero: parseInt(e.target.value) || '' })} className="input-field" />
            <input placeholder="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="input-field" />
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} disabled={!form.numero || !form.nombre} className="btn-primary text-sm">Guardar</button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">Cancelar</button>
          </div>
        </div>
      )}

      <table className="w-full text-sm">
        <thead className="border-b text-left text-gray-500">
          <tr>
            <th className="pb-2 font-medium">Numero</th>
            <th className="pb-2 font-medium">Nombre</th>
            <th className="pb-2 font-medium w-20"></th>
          </tr>
        </thead>
        <tbody>
          {zonales?.map(z => (
            <tr key={z.id} className="border-b border-gray-100">
              <td className="py-2 font-medium">{z.numero}</td>
              <td className="py-2">{z.nombre}</td>
              <td className="py-2">
                <div className="flex gap-1">
                  <button onClick={() => openEdit(z)} className="text-primary-600 hover:text-primary-800 text-xs">Editar</button>
                  <button onClick={() => handleDelete(z.id)} className="text-red-500 hover:text-red-700 text-xs">Eliminar</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
