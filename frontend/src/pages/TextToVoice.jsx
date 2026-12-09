
import { useState } from 'react'
import { Volume2, Play, Pause, Download, Trash2 } from 'lucide-react'
import { ttsApi } from '../services/api'

export default function TextToVoice() {
  const [text, setText] = useState('')
  const [voice, setVoice] = useState('Kore')
  const [style, setStyle] = useState('Speak naturally and clearly')
  const [audioUrl, setAudioUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const generateSpeech = async () => {
    if (!text.trim()) {
      setMessage('Please enter some text')
      return
    }

    try {
      setLoading(true)
      setMessage('')

      if (audioUrl) URL.revokeObjectURL(audioUrl)

      const response = await ttsApi.generate({
        text: text.trim(),
        voice,
        style,
      })

      const url = URL.createObjectURL(response.data)
      setAudioUrl(url)
      setMessage('Speech generated successfully')
    } catch (error) {
      setMessage('Failed to generate speech. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const clearText = () => {
    setText('')
    setAudioUrl('')
    setMessage('')
  }

  const downloadAudio = () => {
    if (!audioUrl) return

    const link = document.createElement('a')
    link.href = audioUrl
    link.download = 'voxscript-speech.wav'
    link.click()
  }

  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="eyebrow">VOICE GENERATION</p>
          <h1>Text to Voice</h1>
        </div>
      </div>

      {message && <div className="notice">{message}</div>}

      <article className="transcript-card">
        <div className="panel-header">
          <div>
            <p className="eyebrow">TEXT INPUT</p>
            <h2>Enter your text</h2>
          </div>

          <Volume2 size={22} />
        </div>

        <textarea
          className="tts-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here..."
          rows={8}
          maxLength={10000}
        />

        <p>{text.length}/10000 characters</p>

        <div className="tts-options">
          <div>
            <label>Voice</label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
            >
              <option value="Kore">Kore</option>
              <option value="Puck">Puck</option>
              <option value="Charon">Charon</option>
              <option value="Fenrir">Fenrir</option>
              <option value="Aoede">Aoede</option>
              <option value="Leda">Leda</option>
              <option value="Orus">Orus</option>
              <option value="Zephyr">Zephyr</option>
            </select>
          </div>

          <div>
            <label>Speaking style</label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
            >
              <option value="Speak naturally and clearly">
                Natural
              </option>
              <option value="Speak in a friendly tone">
                Friendly
              </option>
              <option value="Speak professionally and clearly">
                Professional
              </option>
              <option value="Speak slowly and clearly">
                Slow and clear
              </option>
            </select>
          </div>
        </div>

        <div className="record-controls">
          <button
            className="record-button"
            onClick={generateSpeech}
            disabled={loading}
          >
            <Volume2 size={18} />
            {loading ? 'Generating...' : 'Generate Speech'}
          </button>

          <button
            className="control-button"
            onClick={clearText}
            disabled={loading}
          >
            <Trash2 size={18} />
            Clear
          </button>
        </div>

        {audioUrl && (
          <div className="tts-audio">
            <h2>Generated Audio</h2>

            <audio
              controls
              src={audioUrl}
              className="tts-player"
            />

            <button
              className="save-button"
              onClick={downloadAudio}
            >
              <Download size={17} />
              Download Audio
            </button>
          </div>
        )}
      </article>
    </div>
  )
}
