import { useState, useEffect, useCallback } from 'react'

const API_BASE = import.meta.env.DEV ? 'http://localhost:3000' : ''

async function fetchApi(endpoint, options = {}) {
  const url = `${API_BASE}/api${endpoint}`
  const config = { ...options }
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    config.headers = { 'Content-Type': 'application/json', ...config.headers }
    config.body = JSON.stringify(options.body)
  }
  const res = await fetch(url, config)
  return res.json()
}

function useFetch(endpoint, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchApi(endpoint)
      setData(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, deps)

  useEffect(() => { reload() }, [reload])

  return { data, loading, error, reload }
}

export function useZonales() {
  return useFetch('/zonales')
}

export function useSolicitantes() {
  return useFetch('/solicitantes')
}

export function useEstaciones() {
  return useFetch('/estaciones')
}

export function useSolicitudes(filters) {
  const params = new URLSearchParams()
  if (filters) {
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
  }
  const qs = params.toString()
  const endpoint = `/solicitudes${qs ? `?${qs}` : ''}`
  return useFetch(endpoint, [qs])
}

export function useSolicitud(id) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    if (!id) { setData(null); setLoading(false); return }
    setLoading(true)
    const result = await fetchApi(`/solicitudes/${id}`)
    setData(result)
    setLoading(false)
  }, [id])

  useEffect(() => { reload() }, [reload])
  return { data, loading, reload }
}

export function useEvidencias(solicitudId) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    if (!solicitudId) { setData([]); setLoading(false); return }
    setLoading(true)
    const result = await fetchApi(`/evidencias/${solicitudId}`)
    setData(result || [])
    setLoading(false)
  }, [solicitudId])

  useEffect(() => { reload() }, [reload])
  return { data, loading, reload }
}

export function useDashboard() {
  return useFetch('/dashboard')
}

// API functions for mutations
export const api = {
  // Zonales
  createZonal: (data) => fetchApi('/zonales', { method: 'POST', body: data }),
  updateZonal: (id, data) => fetchApi(`/zonales/${id}`, { method: 'PUT', body: data }),
  deleteZonal: (id) => fetchApi(`/zonales/${id}`, { method: 'DELETE' }),

  // Solicitantes
  createSolicitante: (data) => fetchApi('/solicitantes', { method: 'POST', body: data }),
  updateSolicitante: (id, data) => fetchApi(`/solicitantes/${id}`, { method: 'PUT', body: data }),
  deleteSolicitante: (id) => fetchApi(`/solicitantes/${id}`, { method: 'DELETE' }),

  // Estaciones
  createEstacion: (data) => fetchApi('/estaciones', { method: 'POST', body: data }),
  updateEstacion: (id, data) => fetchApi(`/estaciones/${id}`, { method: 'PUT', body: data }),
  deleteEstacion: (id) => fetchApi(`/estaciones/${id}`, { method: 'DELETE' }),

  // Solicitudes
  createSolicitud: (data) => fetchApi('/solicitudes', { method: 'POST', body: data }),
  updateSolicitud: (id, data) => fetchApi(`/solicitudes/${id}`, { method: 'PUT', body: data }),
  deleteSolicitud: (id) => fetchApi(`/solicitudes/${id}`, { method: 'DELETE' }),

  // Evidencias
  uploadEvidencias: async (solicitudId, ticket, files) => {
    const formData = new FormData()
    for (const file of files) {
      formData.append('archivos', file)
    }
    const url = `${API_BASE}/api/evidencias/${solicitudId}/${ticket}`
    const res = await fetch(url, { method: 'POST', body: formData })
    return res.json()
  },
  deleteEvidencia: (id) => fetchApi(`/evidencias/${id}`, { method: 'DELETE' }),

  // Reporte
  getReporte: (filters) => {
    const params = new URLSearchParams()
    if (filters) Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    return fetchApi(`/reporte?${params.toString()}`)
  },

  // Helper to get evidencia URL
  getEvidenciaUrl: (ruta) => `${API_BASE}/evidencias/${ruta}`,
}
