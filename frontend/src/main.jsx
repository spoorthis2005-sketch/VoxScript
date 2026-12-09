
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './App.css'
import App from './AppNew.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
