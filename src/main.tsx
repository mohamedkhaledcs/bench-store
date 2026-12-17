import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { CartProvider } from './cart'
import { SavedProvider } from './saved'
import { AuthProvider } from './auth'
import { I18nProvider } from './i18n'
import { applyStoredTheme } from './theme'
import { ensureSeedAdmin } from './api'

applyStoredTheme()
void ensureSeedAdmin()

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><I18nProvider><AuthProvider><CartProvider><SavedProvider><App /></SavedProvider></CartProvider></AuthProvider></I18nProvider></BrowserRouter></StrictMode>,
)
