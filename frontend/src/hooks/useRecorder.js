
import { useEffect, useRef, useState } from 'react'

const WORKLET_CODE = `
class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super()

    this.phase = 0
    this.sum = 0
    this.count = 0
    this.buffer = []
    this.paused = false

    this.port.onmessage = (event) => {
      if (event.data.type === 'pause') {
        this.paused = true
      }

      if (event.data.type === 'resume') {
        this.paused = false
      }

      if (event.data.type === 'flush') {
        if (this.buffer.length > 0) {
          const frame = new Float32Array(this.buffer)
          this.buffer = []

          this.port.postMessage(
            { type: 'audio', frame },
            [frame.buffer]
          )
        }

        this.port.postMessage({ type: 'flushed' })
      }
    }
  }

  process(inputs, outputs) {
    const output = outputs[0]

    if (output && output[0]) {
      output[0].fill(0)
    }

    if (this.paused) return true

    const input = inputs[0]?.[0]

    if (!input) return true

    const ratio = 16000 / sampleRate

    for (let i = 0; i < input.length; i++) {
      this.sum += input[i]
      this.count++
      this.phase += ratio

      if (this.phase >= 1) {
        this.phase -= 1

        this.buffer.push(this.sum / this.count)
        this.sum = 0
        this.count = 0

        if (this.buffer.length >= 1600) {
          const frame = new Float32Array(this.buffer)
          this.buffer = []

          this.port.postMessage(
            { type: 'audio', frame },
            [frame.buffer]
          )
        }
      }
    }

    return true
  }
}

registerProcessor('pcm-processor', PcmProcessor)
`

export function useRecorder() {
  const socketRef = useRef(null)
  const streamRef = useRef(null)
  const audioContextRef = useRef(null)
  const sourceRef = useRef(null)
  const workletRef = useRef(null)
  const gainRef = useRef(null)

  const timerRef = useRef(null)
  const stopTimeoutRef = useRef(null)

  const stoppingRef = useRef(false)
  const startingRef = useRef(false)
  const mountedRef = useRef(true)
  const finalReceivedRef = useRef(false)

  const [status, setStatus] = useState('idle')
  const [partial, setPartial] = useState('')
  const [finalText, setFinalText] = useState('')
  const [language, setLanguage] = useState('')
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(0)

  const updateStatus = (value) => {
    if (mountedRef.current) {
      setStatus(value)
    }
  }

  const updateError = (value) => {
    if (mountedRef.current) {
      setError(value)
    }
  }

  const startTimer = () => {
    stopTimer()

    timerRef.current = window.setInterval(() => {
      if (mountedRef.current) {
        setSeconds((value) => value + 1)
      }
    }, 1000)
  }

  const stopTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const clearStopTimeout = () => {
    if (stopTimeoutRef.current) {
      window.clearTimeout(stopTimeoutRef.current)
      stopTimeoutRef.current = null
    }
  }

  const releaseAudio = async () => {
    try {
      sourceRef.current?.disconnect()
    } catch {}

    try {
      workletRef.current?.disconnect()
    } catch {}

    try {
      gainRef.current?.disconnect()
    } catch {}

    streamRef.current?.getTracks().forEach((track) => track.stop())

    if (
      audioContextRef.current &&
      audioContextRef.current.state !== 'closed'
    ) {
      try {
        await audioContextRef.current.close()
      } catch (err) {
        console.error('Audio context cleanup error:', err)
      }
    }

    sourceRef.current = null
    workletRef.current = null
    gainRef.current = null
    streamRef.current = null
    audioContextRef.current = null
  }

  const start = async () => {
    if (startingRef.current || stoppingRef.current) return

    if (
      socketRef.current &&
      (
        socketRef.current.readyState === WebSocket.OPEN ||
        socketRef.current.readyState === WebSocket.CONNECTING
      )
    ) {
      return
    }

    startingRef.current = true

    if (mountedRef.current) {
      setError('')
      setPartial('')
      setFinalText('')
      setLanguage('')
      setSeconds(0)
    }

    stoppingRef.current = false
    finalReceivedRef.current = false

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          'Microphone recording is not supported in this browser'
        )
      }

      if (!window.AudioWorkletNode) {
        throw new Error('AudioWorklet is not supported in this browser')
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      streamRef.current = stream

      // Use the production WebSocket URL when deployed.
      const apiUrl = import.meta.env.VITE_API_URL

      const baseUrl = (
        import.meta.env.VITE_WS_URL ||
        (apiUrl
          ? apiUrl.replace(/^http/, 'ws')
          : 'ws://127.0.0.1:8001')
      ).replace(/\/$/, '')

      const socket = new WebSocket(`${baseUrl}/ws/transcribe`)

      socket.binaryType = 'arraybuffer'
      socketRef.current = socket

      socket.onmessage = (event) => {
        if (!mountedRef.current) return

        try {
          const message = JSON.parse(event.data)

          if (message.type === 'partial') {
            setPartial(message.text || '')

            setLanguage(
              message.detected_language || message.language || ''
            )
          }

          if (message.type === 'final') {
            finalReceivedRef.current = true
            clearStopTimeout()

            setFinalText(message.text || '')
            setPartial('')

            setLanguage(
              message.detected_language || message.language || ''
            )

            stoppingRef.current = false
            updateStatus('idle')
          }

          if (message.type === 'error') {
            updateError(message.message || 'Transcription failed')
          }

          if (
            message.type === 'status' &&
            message.status === 'connected'
          ) {
            updateStatus('listening')
          }
        } catch {
          updateError('Received an invalid response from the server')
        }
      }

      socket.onerror = () => {
        updateError('Could not connect to the transcription service')
      }

      socket.onclose = () => {
        clearStopTimeout()

        if (stoppingRef.current || finalReceivedRef.current) {
          stoppingRef.current = false
          updateStatus('idle')
        } else {
          if (mountedRef.current) {
            setError((current) =>
              current || 'WebSocket connection closed unexpectedly'
            )
          }

          updateStatus('disconnected')
        }

        if (socketRef.current === socket) {
          socketRef.current = null
        }
      }

      await new Promise((resolve, reject) => {
        const handleOpen = () => {
          cleanup()
          resolve()
        }

        const handleError = () => {
          cleanup()
          reject(new Error('WebSocket connection failed'))
        }

        const handleClose = () => {
          cleanup()
          reject(new Error('WebSocket connection closed'))
        }

        const cleanup = () => {
          socket.removeEventListener('open', handleOpen)
          socket.removeEventListener('error', handleError)
          socket.removeEventListener('close', handleClose)
        }

        socket.addEventListener('open', handleOpen)
        socket.addEventListener('error', handleError)
        socket.addEventListener('close', handleClose)
      })

      const audioContext = new AudioContext()
      audioContextRef.current = audioContext

      const workletUrl = URL.createObjectURL(
        new Blob([WORKLET_CODE], {
          type: 'application/javascript',
        })
      )

      try {
        await audioContext.audioWorklet.addModule(workletUrl)
      } finally {
        URL.revokeObjectURL(workletUrl)
      }

      await audioContext.resume()

      const source = audioContext.createMediaStreamSource(stream)
      sourceRef.current = source

      const worklet = new AudioWorkletNode(
        audioContext,
        'pcm-processor',
        {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
          channelCountMode: 'explicit',
          outputChannelCount: [1],
        }
      )

      workletRef.current = worklet

      const silentGain = audioContext.createGain()
      silentGain.gain.value = 0
      gainRef.current = silentGain

      worklet.port.onmessage = (event) => {
        if (event.data.type !== 'audio') return

        if (socket.readyState !== WebSocket.OPEN) return

        const samples = event.data.frame
        const pcm = new Int16Array(samples.length)

        for (let i = 0; i < samples.length; i++) {
          const sample = Math.max(-1, Math.min(1, samples[i]))

          pcm[i] = sample < 0
            ? sample * 32768
            : sample * 32767
        }

        socket.send(pcm.buffer)
      }

      source.connect(worklet)
      worklet.connect(silentGain)
      silentGain.connect(audioContext.destination)

      updateStatus('listening')
      startTimer()

    } catch (err) {
      console.error('Recording start error:', err)

      updateError(
        err.name === 'NotAllowedError'
          ? 'Microphone permission was denied'
          : err.message || 'Unable to start recording'
      )

      stopTimer()
      await releaseAudio()

      const socket = socketRef.current
      socketRef.current = null

      stoppingRef.current = true
      finalReceivedRef.current = true

      if (socket && socket.readyState !== WebSocket.CLOSED) {
        socket.close()
      }

      updateStatus('idle')
    } finally {
      startingRef.current = false
    }
  }

  const pause = () => {
    if (!mountedRef.current || !workletRef.current) return

    workletRef.current.port.postMessage({ type: 'pause' })

    stopTimer()
    updateStatus('paused')
  }

  const resume = async () => {
    if (!mountedRef.current || !audioContextRef.current) return

    try {
      await audioContextRef.current.resume()

      workletRef.current?.port.postMessage({ type: 'resume' })

      startTimer()
      updateStatus('listening')
    } catch (err) {
      updateError(err.message || 'Unable to resume recording')
    }
  }

  const stop = async () => {
    if (stoppingRef.current || startingRef.current) return

    stoppingRef.current = true
    stopTimer()

    const worklet = workletRef.current
    const socket = socketRef.current

    if (worklet && socket?.readyState === WebSocket.OPEN) {
      await new Promise((resolve) => {
        const timeout = window.setTimeout(() => {
          worklet.port.removeEventListener('message', handleMessage)
          resolve()
        }, 500)

        const handleMessage = (event) => {
          if (event.data.type === 'flushed') {
            window.clearTimeout(timeout)
            worklet.port.removeEventListener('message', handleMessage)
            resolve()
          }
        }

        worklet.port.addEventListener('message', handleMessage)
        worklet.port.postMessage({ type: 'flush' })
      })
    }

    await releaseAudio()

    if (socket?.readyState === WebSocket.OPEN) {
      updateStatus('processing')

      socket.send(JSON.stringify({ action: 'stop' }))

      stopTimeoutRef.current = window.setTimeout(() => {
        if (!finalReceivedRef.current) {
          updateError(
            'The transcription service did not return a final result. Please try again.'
          )

          socket.close()
        }
      }, 12000)
    } else {
      stoppingRef.current = false
      updateStatus('idle')
    }
  }

  const clear = () => {
    if (mountedRef.current) {
      setPartial('')
      setFinalText('')
      setLanguage('')
      setSeconds(0)
      setError('')
    }
  }

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false

      stopTimer()
      clearStopTimeout()

      sourceRef.current?.disconnect()
      workletRef.current?.disconnect()
      gainRef.current?.disconnect()

      streamRef.current?.getTracks().forEach((track) => track.stop())

      if (
        audioContextRef.current &&
        audioContextRef.current.state !== 'closed'
      ) {
        audioContextRef.current.close()
      }

      if (socketRef.current) {
        socketRef.current.close()
        socketRef.current = null
      }
    }
  }, [])

  return {
    start,
    pause,
    resume,
    stop,
    clear,
    status,
    partial,
    finalText,
    language,
    error,
    seconds,
  }
}
