import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import GardenScene from './GardenScene'
import { walk, glideTo, startIntro, stopTime, STOP_COUNT, T_END } from './walk'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/great-vibes/400.css'
import './newyear.css'

// ✏️ One line for every month you've been together (February → December)
const STOPS = [
  { month: 'February', text: 'The month we met. February 23rd was the first time we talked.' },
  { month: 'March', text: '[Your March message]' },
  { month: 'April', text: '[Your April message]' },
  { month: 'May', text: '[Your May message]' },
  { month: 'June', text: '[Your June message]' },
  { month: 'July', text: '[Your July message]' },
  { month: 'August', text: '[Your August message]' },
  { month: 'September', text: '[Your September message]' },
  { month: 'October', text: '[Your October message]' },
  { month: 'November', text: '[Your November message]' },
  { month: 'December', text: '[Your December message]' },
]

// ✏️ What the fireflies write in the sky at midnight
const FIREFLY_WORDS = 'Happy New Year'

// ✏️ The question at the very end
const QUESTION = "let's build our future together"

// 🎵 This entry's song (put it in /public). Starts at SONG_START seconds and loops from there.
const SONG_SRC = '/alfaaz.mp3'
const SONG_START = 11
const SONG_VOLUME = 0.35

// 📬 Her answer is emailed to you, like on the apology page
const FORMSPREE_URL = 'https://formspree.io/f/mqpqrnpr'
const recordAnswer = (question, answer) => {
  fetch(FORMSPREE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ entry: 'New Year 2027', question, answer, time: new Date().toLocaleString() }),
  }).catch(() => {})
}

// Phones get the lighter garden; ?q=low|medium|high overrides
const pickQuality = () => {
  const q = new URLSearchParams(window.location.search).get('q')
  if (q) return q
  const phone = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600
  return phone ? 'low' : 'medium'
}

/** loading progress for the garden's textures */
function useLoading() {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const m = THREE.DefaultLoadingManager
    m.onProgress = (_, done, total) => setPct(Math.round((done / Math.max(total, 1)) * 100))
    m.onLoad = () => setPct(100)
    return () => { m.onProgress = undefined; m.onLoad = undefined }
  }, [])
  return pct
}

export default function NewYear() {
  // phase: 'gate' → 'intro' → 'moving' | 'stop' → 'midnight' → 'question' → 'done'
  const [phase, setPhase] = useState('gate')
  const [stop, setStop] = useState(0)
  const [ready, setReady] = useState(false)
  const [muted, setMuted] = useState(false)
  const [answered, setAnswered] = useState(false)
  const [quality] = useState(pickQuality)
  const pct = useLoading()
  const songRef = useRef(null)

  // fresh walk every time this entry opens
  useEffect(() => {
    walk.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    walk.t = stopTime(0); walk.tween = null; walk.intro = 0; walk.introTween = null
    walk.bloomAt.fill(Infinity)
    // ?stop=k jumps straight to a stop (for testing): ?stop=11 = midnight
    const s = new URLSearchParams(window.location.search).get('stop')
    if (s !== null) {
      const k = Math.min(STOP_COUNT, Math.max(0, parseInt(s, 10) || 0))
      walk.intro = 1
      for (let i = 0; i <= Math.min(k, STOP_COUNT - 1); i++) walk.bloomAt[i] = -100
      if (k === STOP_COUNT) { walk.t = T_END; setStop(STOP_COUNT - 1); setPhase('question') }
      else { walk.t = stopTime(k); setStop(k); setPhase('stop') }
    }
  }, [])

  // ---------- song ----------
  const playSong = () => {
    const a = songRef.current
    if (!a) return
    a.volume = SONG_VOLUME
    if (a.readyState >= 1 && a.currentTime < SONG_START) a.currentTime = SONG_START
    a.play().catch(() => {})
  }
  useEffect(() => {
    const a = songRef.current
    if (!a) return
    const onEnded = () => { a.currentTime = SONG_START; a.play().catch(() => {}) }
    const onMeta = () => { if (a.currentTime < SONG_START) a.currentTime = SONG_START }
    a.addEventListener('ended', onEnded); a.addEventListener('loadedmetadata', onMeta)
    return () => { a.removeEventListener('ended', onEnded); a.removeEventListener('loadedmetadata', onMeta) }
  }, [])
  const toggleMute = (e) => {
    e.stopPropagation()
    const a = songRef.current
    if (!a) return
    a.muted = !muted
    if (muted && a.paused) playSong()
    setMuted(!muted)
  }

  // ---------- walking ----------
  const begin = () => {
    if (!ready || phase !== 'gate') return
    playSong()
    setPhase('intro')
    walk.bloomAt[0] = walk.clock + 2.6
    startIntro(4.6, () => setPhase('stop'))
  }

  const advance = useCallback(() => {
    if (phase !== 'stop') return
    if (stop < STOP_COUNT - 1) {
      const next = stop + 1
      setPhase('moving')
      walk.bloomAt[next] = Math.min(walk.bloomAt[next], walk.clock + 1.2)
      glideTo(stopTime(next), 2.8, () => { setStop(next); setPhase('stop') })
    } else {
      setPhase('midnight')
      glideTo(T_END, 9, () => setPhase('question'))
    }
  }, [phase, stop])

  const back = (e) => {
    e.stopPropagation()
    if (phase !== 'stop' || stop === 0) return
    const prev = stop - 1
    setPhase('moving')
    glideTo(stopTime(prev), 2.2, () => { setStop(prev); setPhase('stop') })
  }

  // keyboard: → / space / enter to walk on, ← to go back
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('.journal-panel')) return
      if (['ArrowRight', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); phase === 'gate' ? begin() : advance() }
      if (e.key === 'ArrowLeft') back(e)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const answer = (e) => {
    e.stopPropagation()
    if (answered) return
    setAnswered(true)
    recordAnswer(QUESTION, 'yes')
    setTimeout(() => setPhase('done'), 2400)
  }

  const showMsg = phase === 'stop'
  const msg = STOPS[stop] || STOPS[STOPS.length - 1]
  const dots = [...STOPS.map((s) => s.month), 'Midnight']

  return (
    <div className="ny" onClick={() => (phase === 'gate' ? begin() : advance())}>
      <audio ref={songRef} src={`${SONG_SRC}#t=${SONG_START}`} preload="auto" />

      <div className="ny-canvas" aria-hidden="true">
        <Canvas
          shadows
          dpr={[1, quality === 'low' ? 1.25 : 1.6]}
          gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
          camera={{ fov: 55, near: 0.05, far: 2000, position: [0, 12, 40] }}
          onCreated={() => setReady(true)}
        >
          <Suspense fallback={null}>
            <GardenScene quality={quality} words={FIREFLY_WORDS} />
          </Suspense>
        </Canvas>
      </div>

      <div className="ny-shade" aria-hidden="true" />

      {phase !== 'gate' && (
        <button className="ny-mute" onClick={toggleMute} aria-label={muted ? 'Unmute music' : 'Mute music'}>
          {muted ? '🔇' : '🎵'}
        </button>
      )}

      {/* start screen */}
      {phase === 'gate' && (
        <div className="ny-gate">
          <p className="ny-kicker">New Year 2027</p>
          <h1 className="ny-title">Walk with me</h1>
          <p className="ny-sub">through every month of us</p>
          <button className="ny-begin" onClick={(e) => { e.stopPropagation(); begin() }} disabled={!ready || pct < 100}>
            {pct < 100 ? `planting the garden… ${pct}%` : 'tap to begin 🌸'}
          </button>
        </div>
      )}

      {/* the month's message */}
      <div className={`ny-msg ${showMsg ? 'on' : ''}`} aria-live="polite">
        {showMsg && (
          <div key={stop}>
            <p className="ny-month">{msg.month}</p>
            <p className="ny-text">{msg.text}</p>
          </div>
        )}
      </div>

      {/* midnight */}
      <div className={`ny-clock ${['midnight', 'question', 'done'].includes(phase) ? 'on' : ''}`}>
        <span>00:00 · January 1, 2027</span>
      </div>

      {phase === 'question' || phase === 'done' ? (
        <div className={`ny-question ${phase === 'done' ? 'gone' : ''}`} onClick={(e) => e.stopPropagation()}>
          <p className="ny-q">{QUESTION}</p>
          <div className="ny-q-buttons">
            <button className={`ny-yes ${answered ? 'chosen' : ''}`} onClick={answer}>yes</button>
            <button className={`ny-yes ${answered ? 'chosen' : ''}`} onClick={answer}>yes</button>
          </div>
        </div>
      ) : null}

      {answered && (
        <div className="ny-burst" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} style={{ '--x': `${Math.cos((i / 24) * Math.PI * 2) * (120 + (i % 3) * 50)}px`, '--y': `${Math.sin((i / 24) * Math.PI * 2) * (120 + (i % 3) * 50)}px`, animationDelay: `${(i % 4) * 0.05}s` }}>♥</span>
          ))}
        </div>
      )}

      {/* progress + controls */}
      {!['gate', 'intro'].includes(phase) && phase !== 'done' && (
        <div className="ny-bar" onClick={(e) => e.stopPropagation()}>
          <div className="ny-dots" aria-label={`Stop ${stop + 1} of ${dots.length}`}>
            {dots.map((m, i) => (
              <span key={m} className={`ny-dot ${i === stop && phase !== 'midnight' && phase !== 'question' ? 'here' : ''} ${i < stop || (i === stop) || (i === dots.length - 1 && ['midnight', 'question'].includes(phase)) ? 'seen' : ''}`} title={m} />
            ))}
          </div>
          {phase === 'stop' && (
            <div className="ny-nav">
              <button className="ny-back" onClick={back} disabled={stop === 0} aria-label="Go back a month">‹</button>
              <button className="ny-next" onClick={(e) => { e.stopPropagation(); advance() }}>
                {stop < STOP_COUNT - 1 ? 'tap to keep walking' : 'walk to midnight ✨'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
