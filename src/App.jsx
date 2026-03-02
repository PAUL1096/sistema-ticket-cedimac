import { HashRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './components/Dashboard'
import SolicitudForm from './components/SolicitudForm'
import SolicitudList from './components/SolicitudList'
import SolicitudDetail from './components/SolicitudDetail'
import Catalogos from './components/Catalogos'
import Reportes from './components/Reportes'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/solicitudes" element={<SolicitudList />} />
          <Route path="/solicitudes/nueva" element={<SolicitudForm />} />
          <Route path="/solicitudes/:id" element={<SolicitudDetail />} />
          <Route path="/solicitudes/:id/editar" element={<SolicitudForm />} />
          <Route path="/catalogos" element={<Catalogos />} />
          <Route path="/reportes" element={<Reportes />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
