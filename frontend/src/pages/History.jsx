import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Download, Eye, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { transcriptionApi } from '../services/api'

export default function History() {
  const navigate = useNavigate()
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 0 })
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('')
  const [sort, setSort] = useState('newest')
  const [error, setError] = useState('')

  const load = async (page = data.page) => {
    try { setData(await transcriptionApi.list({ page, page_size: 10, search, language, sort })) } catch (err) { setError(err.response?.data?.detail || 'Could not load history') }
  }
  useEffect(() => { load(1) }, [language, sort])

  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return
    await transcriptionApi.delete(item.id)
    load()
  }
  const download = (item) => {
    const blob = new Blob([item.transcript_text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${item.title}.txt`; anchor.click(); URL.revokeObjectURL(url)
  }
  return (
    <div>
      <div className="page-heading"><div><p className="eyebrow">LIBRARY</p><h1>Transcription history</h1></div></div>
      {error && <div className="alert">{error}</div>}
      <div className="toolbar"><div className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load(1)} placeholder="Search transcripts" /></div><select value={language} onChange={(e) => setLanguage(e.target.value)}><option value="">All languages</option><option value="en">English</option><option value="hi">Hindi</option><option value="mixed">Mixed</option></select><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></div>
      <div className="history-table"><div className="table-head"><span>Title</span><span>Language</span><span>Created</span><span>Duration</span><span /></div>{data.items.map((item) => <div className="table-row" key={item.id}><button className="title-cell" onClick={() => navigate(`/transcripts/${item.id}`)}><strong>{item.title}</strong><p>{item.transcript_text.slice(0, 90)}…</p></button><span className="language-badge">{item.detected_language || 'unknown'}</span><span>{new Date(item.created_at).toLocaleDateString()}</span><span>{Math.round(item.duration_seconds)} sec</span><div className="row-actions"><button title="View" onClick={() => navigate(`/transcripts/${item.id}`)}><Eye size={16} /></button><button title="Download" onClick={() => download(item)}><Download size={16} /></button><button title="Delete" onClick={() => remove(item)}><Trash2 size={16} /></button></div></div>)}</div>
      {data.items.length === 0 && <div className="empty-state"><p>No matching transcripts</p></div>}
      <div className="pagination"><span>{data.total} total</span><div><button disabled={data.page <= 1} onClick={() => load(data.page - 1)}><ChevronLeft size={16} /></button><strong>{data.page}</strong><button disabled={data.page >= data.pages} onClick={() => load(data.page + 1)}><ChevronRight size={16} /></button></div></div>
    </div>
  )
}
