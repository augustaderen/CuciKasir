import axios from 'axios'
// Token disimpan di memori sesi (bukan di kode). Pastikan HTTPS di produksi.
export const http = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api', timeout: 15000 })
export const setAuthToken = t => { if (t) http.defaults.headers.common.Authorization = `Bearer ${t}`; else delete http.defaults.headers.common.Authorization }
