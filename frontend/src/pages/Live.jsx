
import { useState } from 'react'
import { Copy, Trash2, Save, Mic, Square, Pause, Play } from 'lucide-react'
import { useRecorder } from '../hooks/useRecorder'
import { transcriptionApi } from '../services/api'

function time(seconds = 0) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))

  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(
    total % 60
  ).padStart(2, '0')}`
}

export default function Live() {
  const recorder = useRecorder()

  const [title, setTitle] = useState('Untitled recording')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const text = recorder.finalText || recorder.partial || ''
  const hasText = Boolean(text.trim())

  const isRecording = ['listening', 'paused'].includes(recorder.status)
  const isProcessing = recorder.status === 'processing'
  const isBusy = isRecording || isProcessing

  const copy = async () => {
    if (!hasText) return

    try {
      await navigator.clipboard.writeText(text.trim())
      setMessage('Copied to clipboard')
    } catch {
      setMessage('Unable to copy transcript')
    }
  }

  const save = async () => {
    if (!hasText) {
      setMessage('Record some speech before saving')
      return
    }

    if (isBusy) {
      setMessage('Stop the recording and wait for transcription to finish before saving')
      return
    }

    if (saving) return

    try {
      setSaving(true)
      setMessage('')

      await transcriptionApi.create({
        title: title.trim() || 'Untitled recording',
        transcript_text: text.trim(),
        detected_language:
          recorder.language && recorder.language !== 'auto'
            ? recorder.language
            : null,
        duration_seconds: recorder.seconds,
      })

      setMessage('Transcription saved successfully')
    } catch (error) {
      setMessage(
        error.response?.data?.detail ||
        'Failed to save transcription. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const languageLabel = recorder.language
    ? `Detected: ${recorder.language}`
    : 'Detecting language...'

  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="eyebrow">LIVE WORKSPACE</p>
          <h1>Live transcription</h1>
        </div>

        <div className={`status-pill ${recorder.status}`}>
          <i />
          {recorder.status === 'idle' ? 'Ready' : recorder.status}
        </div>
      </div>

      {recorder.error && (
        <div className="alert">{recorder.error}</div>
      )}

      {message && (
        <div className="notice">{message}</div>
      )}

      <div className="live-grid">
        <article className="recording-card">
          <div className="recording-top">
            <div>
              <p>Recording duration</p>
              <strong>{time(recorder.seconds)}</strong>
            </div>

            <span>{languageLabel}</span>
          </div>

          <div className={`wave ${isRecording ? 'active' : ''}`}>
            <div>
              {Array.from({ length: 34 }).map((_, i) => (
                <i
                  key={i}
                  style={{
                    height: `${20 + ((i * 23) % 58)}%`,
                    animationDelay: `${i * 35}ms`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="record-controls">
            {!isRecording ? (
              <button
                className="record-button"
                onClick={() => {
                  setMessage('')
                  recorder.start()
                }}
                disabled={isProcessing}
              >
                <Mic size={22} />
                Start recording
              </button>
            ) : (
              <>
                {recorder.status === 'paused' ? (
                  <button
                    className="control-button"
                    onClick={recorder.resume}
                  >
                    <Play size={18} />
                    Resume
                  </button>
                ) : (
                  <button
                    className="control-button"
                    onClick={recorder.pause}
                  >
                    <Pause size={18} />
                    Pause
                  </button>
                )}

                <button
                  className="stop-button"
                  onClick={recorder.stop}
                >
                  <Square size={17} />
                  Stop
                </button>
              </>
            )}
          </div>
        </article>

        <article className="transcript-card">
          <div className="panel-header">
            <div>
              <p className="eyebrow">TRANSCRIPT</p>
              <h2>Live text</h2>
            </div>

            <div className="action-row">
              <button
                onClick={copy}
                title="Copy"
                disabled={!hasText}
              >
                <Copy size={17} />
              </button>

              <button
                onClick={() => {
                  if (isBusy || saving) return

                  recorder.clear()
                  setMessage('')
                }}
                title="Clear"
                disabled={isBusy || saving}
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>

          <input
            className="title-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="Transcript title"
            placeholder="Enter transcript title"
          />

          <div className="live-text">
            {text || (
              <span className="placeholder">
                Your transcription will appear here as you speak…
              </span>
            )}

            {recorder.partial && <i className="typing" />}
          </div>

          {recorder.partial && (
            <p className="partial-label">
              Processing partial text…
            </p>
          )}

          <button
            className="save-button"
            onClick={save}
            disabled={!hasText || isBusy || saving}
          >
            <Save size={17} />
            {saving ? 'Saving...' : 'Save transcription'}
          </button>
        </article>
      </div>
    </div>
  )
}
