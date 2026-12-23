import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import GardenScene from './GardenScene'
import { walk, glideTo, startIntro, stopTime, STOP_COUNT, T_END } from './walk'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/great-vibes/400.css'
import './newyear.css'

// ✏️ One entry per stop. `month` is optional — leave it out for lines without a month.
// If you add or remove entries, update STOP_COUNT in walk.js to match.
const STOPS = [
  { text: "Hi beautiful. Thank you for coming into my life this year. I appreciate you more than you know. I love you so much that whenever I try to express it, wallahi, I get teary." },
  { text: "I made this garden of lilies for you. The best part is that this garden will never wilt." },
  { text: "And I chose this song because it is about falling so deeply in love with someone that you just cannot express it with words. And that's how I feel." },
  { text: "It's like this song was made for us. And so, I am about to take you on a walk full of memories." },
  { text: "Pretend we are holding hands tho." },
  { month: 'February', text: "The month we met. February 23rd was the first time we talked. Feb 25th was our first call, and it went so well, it felt like we had known each other for years. And that's when we both knew that this was it." },
  { month: 'March', text: "We talked a lot this month and started opening up to each other. We also had our second call, and it was a 3hr call. That is when we started being ourselves, and when I caught feelings and realized that you are the one for me." },
  { month: 'April', text: "In April, we were adventurous. You went for Umrah, and I started missing you a lot. That was a realization that your absence really gets to me. We also exchanged each other's shows. I watched the Lando documentary, and you watched 3 eps of Attack on Titan." },
  { month: 'May', text: "In May, we started ragebaitmaxxing. We started getting super chill with each other and started bantering a little too much. Perhaps it's because we started opening up to each other more. It was also our first Eid (not officially ofc)." },
  { month: 'June', text: "The month of the World Cup. We were so invested in it. You were rooting for Ronaldo, and I was rooting for Haaland. It was a fun, adventurous month. It was also the month when my insecurities started kicking in, because I started realizing I was falling in love with you." },
  { month: 'July', text: "Another month of the World Cup. The finals were close, and you were constantly ragebaiting me over Messi, and then when Argentina lost, you were so happy and ragebaitmaxxing. I also started going on nature walks and imagining that you were on these walks with me. Weird, right? I know, but I could not help it. My love started growing so much that even an hour of your absence was torturing me." },
  { month: 'August', text: "This was the month when you were so nice to me :((. It made me fall in love with you so much more and made me realize that, wow, I am truly crazy about this girl, and I need to wife her up asap. This was also the month when I first saw the orange cat and instantly thought to myself that it's you HAHA." },
  { month: 'September', text: "We started sharing scenery pics quite a lot. I remember I messed up my wrist this month, and the way you showed genuine care felt so wholesome that I didn't want to recover :(. It made me realize that I want nothing more than your care, being important to you, and just being loved/liked by you. That would be my greatest blessing. Damn it, man, I don't understand why I get teary when I try to express my feelings for you." },
  { month: 'October', text: "We started planning for Pakistan, and I was so excited and nervous. But this felt great, because October is my fav month of the year, and being able to look forward to seeing you made my heart melt. You also showed me that sad-face picture of you, and my heart just couldn't take it because you looked so cute. Every day, I started praying that our meeting would go well. At some point, when November was getting closer, it felt unreal. It felt like a dream that I was about to see you soon." },
  { month: 'November', text: "The best month of 2026 and the best month of my life, because I got to see you. It was a realization of how much I love you and how much you mean to me. It was a realization that I will do everything and anything to spend my life with you, have a future with you, and grow old with you. Fatima, after meeting you, I realized that you are all that matters to me. It was a realization that I love you more than anything. And holy shit, I got emotional typing it." },
  { month: 'December', text: "December was our worst month. But this too is an obstacle that we can overcome. It does not change the fact that I love you so much, and I still want to marry you. I cannot even imagine a life without you anymore. I want to walk into 2027 with you, and I want to walk into every year with you. You are my treasure, the love of my life, my strength, my weakness, my peace and my happiness. Fatima Sohail, I love you so much. I need you in my life, and I will fight for you until the day I die." },
  { text: "Congrats, you made it to the end. I know we have been having issues and disagreements, and I am truly sorry about it. I get jealous, insecure and scared. I am not making excuses, but I just love you so much, Fatima. You are everything to me. You are my whole world. No matter how much I express my love for you, it's not enough. I can only prove it by giving you the best future possible. I am sorry for our issues and struggles. I am trying to do better, because I want to grow old with you. I don't know if I am pathetic or just so crazy in love that I started crying like a baby when I got to this point of making this. I promise I am not a crybaby, I guess when you love someone too much, and you cant contain your love yet also struggle to express it, your body starts expressing it in the form of tears. Every day, I am fighting my own mental battle with being unemployed. Every day, it scares me that I might lose you, if not to unemployment, then maybe to something stupid, like my weakness and my anxiety. I hate myself for being this pathetic sometimes, but I feel like you are the only one with whom I can be this vulnerable. I am sorry. I really want to grow old with you. I want to spend my entire life with you. And inshallah, 2027 will be our year. Perhaps 365 days from now we will look back to this and tell each other that we finally made it" },
]


// ✏️ What the fireflies write in the sky at midnight
const FIREFLY_WORDS = 'Happy New Year'

// 🎵 This entry's song (put it in /public). Starts at SONG_START seconds and loops from there.
const SONG_SRC = '/alfaaz.mp3'
const SONG_START = 11
const SONG_VOLUME = 0.35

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

if (STOPS.length !== STOP_COUNT) console.warn(`NewYear: STOPS has ${STOPS.length} entries but STOP_COUNT in walk.js is ${STOP_COUNT}. Make them match.`)

export default function NewYear() {
  // phase: 'gate' → 'intro' → 'moving' | 'stop' → 'midnight' → 'done'
  const [phase, setPhase] = useState('gate')
  const [stop, setStop] = useState(0)
  const [ready, setReady] = useState(false)
  const [muted, setMuted] = useState(false)
  const [quality] = useState(pickQuality)
  const pct = useLoading()
  const songRef = useRef(null)

  // fresh walk every time this entry opens
  useEffect(() => {
    walk.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    walk.t = stopTime(0); walk.tween = null; walk.intro = 0; walk.introTween = null
    walk.bloomAt.fill(Infinity)
    // ?stop=k jumps straight to a stop (for testing): ?stop=0 is the first line, ?stop=STOP_COUNT is midnight
    const s = new URLSearchParams(window.location.search).get('stop')
    if (s !== null) {
      const k = Math.min(STOP_COUNT, Math.max(0, parseInt(s, 10) || 0))
      walk.intro = 1
      for (let i = 0; i <= Math.min(k, STOP_COUNT - 1); i++) walk.bloomAt[i] = -100
      if (k === STOP_COUNT) { walk.t = T_END; setStop(STOP_COUNT - 1); setPhase('done') }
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
      glideTo(T_END, 9, () => setPhase('done'))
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

  const showMsg = phase === 'stop'
  const msg = STOPS[stop] || STOPS[STOPS.length - 1]
  const dots = [...STOPS.map((s, i) => s.month || `Stop ${i + 1}`), 'Midnight']

  return (
    <div className="ny" onClick={() => (phase === 'gate' ? begin() : advance())}>
      <audio ref={songRef} src={`${SONG_SRC}#t=${SONG_START}`} preload="auto" />

      <div className="ny-canvas" aria-hidden="true">
        <Canvas
          shadows
          dpr={['midnight', 'done'].includes(phase) ? [1, 2] : [1, quality === 'low' ? 1.25 : 1.6]}   // full sharpness for the fireflies at midnight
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
          <div key={stop} className={msg.text.length > 650 ? 'long' : ''}>
            {msg.month && <p className="ny-month">{msg.month}</p>}
            <p className="ny-text">{msg.text}</p>
          </div>
        )}
      </div>

      {/* midnight
      <div className={`ny-clock ${['midnight', 'done'].includes(phase) ? 'on' : ''}`}>
        <span>00:00 · January 1, 2027</span>
      </div> */}

      {/* progress + controls */}
      {!['gate', 'intro'].includes(phase) && phase !== 'done' && (
        <div className="ny-bar" onClick={(e) => e.stopPropagation()}>
          <div className="ny-dots" aria-label={`Stop ${stop + 1} of ${dots.length}`}>
            {dots.map((m, i) => (
              <span key={i} className={`ny-dot ${i === stop && phase !== 'midnight' ? 'here' : ''} ${i <= stop || (i === dots.length - 1 && phase === 'midnight') ? 'seen' : ''}`} title={m} />
            ))}
          </div>
          {phase === 'stop' && (
            <div className="ny-nav">
              <button className="ny-back" onClick={back} disabled={stop === 0} aria-label="Go back">‹</button>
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