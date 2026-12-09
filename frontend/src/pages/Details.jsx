import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Copy, Download, Trash2, ArrowLeft, Save } from 'lucide-react'
import { transcriptionApi } from '../services/api'

export default function Details() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => { transcriptionApi.get(id).then((data) => { setItem(data); setTitle(data.title); setText(data.transcript_text) }).catch(() => setMessage('Transcription not found')) }, [id])
  if (!item) return <div className="empty-state">{message || 'Loading…'}</div>

  const save = async () => { const updated = await transcriptionApi.update(id, { title, transcript_text: text }); setItem(updated); setMessage('Changes saved') }
  const remove = async () => { if (window.confirm(`Delete “${item.title}”?`)) { await transcriptionApi.delete(id); navigate('/history') } }
  const copy = () => navigator.clipboard.writeText(text)
  const download = () => { const blob = new Blob([text], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${title}.txt`; a.click(); URL.revokeObjectURL(url) }

  return <div><button className="back-button" onClick={() => navigate('/history')}><ArrowLeft size={16} /> Back to history</button><div className="details-layout"><article className="details-card"><div className="panel-header"><div><p className="eyebrow">TRANSCRIPT DETAILS</p><input className="title-input large" value={title} onChange={(e) => setTitle(e.target.value)} /></div><div className="action-row"><button onClick={copy} title="Copy"><Copy size={17} /></button><button onClick={download} title="Download"><Download size={17} /></button><button onClick={remove} title="Delete"><Trash2 size={17} /></button></div></div><textarea className="details-text" value={text} onChange={(e) => setText(e.target.value)} /><button className="save-button" onClick={save}><Save size={17} /> Save changes</button>{message && <p className="notice-inline">{message}</p>}</article><aside className="metadata-card"><p className="eyebrow">METADATA</p><dl><div><dt>Language</dt><dd>{item.detected_language || 'Unknown'}</dd></div><div><dt>Duration</dt><dd>{Math.round(item.duration_seconds)} seconds</dd></div><div><dt>Created</dt><dd>{new Date(item.created_at).toLocaleString()}</dd></div><div><dt>Updated</dt><dd>{new Date(item.updated_at).toLocaleString()}</dd></div></dl></aside></div></div>
}
