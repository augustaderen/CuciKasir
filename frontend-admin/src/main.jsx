// Titik masuk aplikasi: memasang font lokal, router (HashRouter agar jalan di GitHub Pages), Toast, dan state bersama.
import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import '@fontsource/plus-jakarta-sans/800.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/700.css'
import App from './App.jsx'
import { ToastProvider } from './components/ui.jsx'
import { AdminProvider } from './store.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <ToastProvider>
        <AdminProvider>
          <App />
        </AdminProvider>
      </ToastProvider>
    </HashRouter>
  </React.StrictMode>,
)
