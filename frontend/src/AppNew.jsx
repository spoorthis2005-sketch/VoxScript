
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Live from './pages/Live'
import History from './pages/History'
import Details from './pages/Details'
import TextToVoice from './pages/TextToVoice'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="live" element={<Live />} />
          <Route path="history" element={<History />} />
          <Route path="transcripts/:id" element={<Details />} />
          <Route path="text-to-voice" element={<TextToVoice />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
