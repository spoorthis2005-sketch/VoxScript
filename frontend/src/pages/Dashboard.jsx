
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock3, Mic2, FileText, ArrowRight } from 'lucide-react'
import { transcriptionApi } from '../services/api'

function formatDuration(seconds = 0) {
  const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0))

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const remainingSeconds = totalSeconds % 60

  const parts = []

  if (hours) parts.push(`${hours}h`)
  if (minutes) parts.push(`${minutes}m`)
  if (remainingSeconds) parts.push(`${remainingSeconds}s`)

  return parts.length ? parts.join(' ') : '0s'
}

export default function Dashboard() {
  const navigate = useNavigate()

  const [stats, setStats] = useState({
    total_transcriptions: 0,
    total_duration_seconds: 0,
    language_distribution: {},
  })

  const [recent, setRecent] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const loadDashboard = async () => {
      try {
        setLoading(true)
        setError('')

        const [statsData, historyData] = await Promise.all([
          transcriptionApi.stats(),
          transcriptionApi.list({ page: 1, page_size: 5 }),
        ])

        if (!mounted) return

        setStats({
          total_transcriptions: statsData.total_transcriptions ?? 0,
          total_duration_seconds: statsData.total_duration_seconds ?? 0,
          language_distribution: statsData.language_distribution ?? {},
        })

        setRecent(historyData.items ?? [])
      } catch (err) {
        console.error('Dashboard API error:', err)

        if (mounted) {
          setError(
            err.response?.data?.detail ||
            err.message ||
            'Unable to load dashboard data'
          )
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      mounted = false
    }
  }, [])

  // Do not count automatic or unknown labels as detected languages.
  const languageEntries = Object.entries(
    stats.language_distribution || {}
  ).filter(([language]) => {
    const value = language.trim().toLowerCase()

    return value &&
      !['auto', 'unknown', 'und', 'none', 'null'].includes(value)
  })

  return (
    <div>
      <div className="welcome">
        <div>
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Good to see you</h1>
          <p>Turn every conversation into clear, searchable text.</p>
        </div>

        <button
          className="primary"
          onClick={() => navigate('/live')}
        >
          <Mic2 size={18} />
          Start recording
        </button>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-icon blue">
            <FileText size={20} />
          </div>
          <div>
            <p>Total transcripts</p>
            <h2>{loading ? '...' : stats.total_transcriptions}</h2>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon violet">
            <Clock3 size={20} />
          </div>
          <div>
            <p>Recorded duration</p>
            <h2>
              {loading
                ? '...'
                : formatDuration(stats.total_duration_seconds)}
            </h2>
          </div>
        </article>

        <article className="stat-card">
          <div className="stat-icon green">
            <Mic2 size={20} />
          </div>
          <div>
            <p>Languages detected</p>
            <h2>{loading ? '...' : languageEntries.length}</h2>
          </div>
        </article>
      </div>

      <div className="dashboard-grid">
        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">ACTIVITY</p>
              <h2>Recent transcripts</h2>
            </div>

            <button
              className="text-button"
              onClick={() => navigate('/history')}
            >
              View all <ArrowRight size={15} />
            </button>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading transcripts...</p>
            </div>
          ) : recent.length === 0 ? (
            <div className="empty-state">
              <Mic2 size={28} />
              <p>No transcripts yet</p>
              <button
                className="text-button"
                onClick={() => navigate('/live')}
              >
                Create your first recording
              </button>
            </div>
          ) : (
            <div className="recent-list">
              {recent.map((item) => {
                const transcript = item.transcript_text || ''

                return (
                  <button
                    key={item.id}
                    className="recent-item"
                    onClick={() => navigate(`/transcripts/${item.id}`)}
                  >
                    <div className="file-icon">
                      <FileText size={17} />
                    </div>

                    <div>
                      <strong>{item.title || 'Untitled recording'}</strong>
                      <p>
                        {transcript.slice(0, 80)}
                        {transcript.length > 80 ? '…' : ''}
                      </p>
                    </div>

                    <span>
                      {item.detected_language &&
                      !['auto', 'unknown', 'und'].includes(
                        item.detected_language.toLowerCase()
                      )
                        ? item.detected_language
                        : 'Not identified'}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </article>

        <article className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">LANGUAGES</p>
              <h2>Language distribution</h2>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading language data...</p>
            </div>
          ) : languageEntries.length > 0 ? (
            <div className="language-list">
              {languageEntries.map(([language, count]) => (
                <div key={language}>
                  <span>{language}</span>
                  <div className="bar">
                    <i
                      style={{
                        width: `${
                          stats.total_transcriptions
                            ? (count / stats.total_transcriptions) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No identified language data yet</p>
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
