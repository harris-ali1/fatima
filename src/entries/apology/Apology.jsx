import { useState, useRef, useEffect } from 'react';
import './apology.css';

// ✏️ Edit your letter here
const LETTER = {
  greeting: 'Fatima,',
  paragraphs: [
    "I've been thinking a lot about what happened, and I owe you a real apology. I'm sorry for how I acted and for hurting you. You didn't deserve that.",
    "I'm not writing this to make excuses. I just want you to know that I understand why you're upset, and I'm going to do better.",
    'You mean so much to me. You are my world and my everything. If you are not in my world then that world should not exist. My dreams are for you, my future is for you, my duas are for you, everything I do is for you. My life feels dark and empty without you. I am sorry I just love you so much that I get scared, possessive and crazy, but that doesnt justify anything.',
    'I am still learning so please bear with me. I love you more than anything in the world, and I promise you, there will be no more fights. I know I have said it before too, but this time is different.',
    'I regret the things I said and I did. Mein darr jata hun yar, mein tumhay khonay ke darr se ghalat baatain kar beth ta hun. Mere dil aur dimagh mein sirf tum hou, mere dil ka tukra hou tum, mera sab kuch tum hou. My heart beats for you and my soul longs for you.',
    'So lets hold hands, fix this and walk towards a better future together. Lets one day get married, and grow old together. You are my precious orange cat. And lastly, click the link that says "click here".'
  ],
  signoff: 'With all my heart,',
  name: 'Harris',
};

// 🎬 Put your video in the /public folder with this name
const VIDEO_SRC = '/video.mp4';

// 🎵 Put the song in the /public folder with this name
const SONG_SRC = '/song.mp3';

// 🐱 Put the cat photo in the /public folder with this name
const CAT_SRC = '/cat.jpg';
const SONG_VOLUME = 0.35;
const SONG_START = 126; // 2:06 — plays from here to the end, then loops back here

// 💗 Final page lines — each fades in, then out, one by one (last one stays)
const FINAL_LINES = [
  'I am sorry',
  'I love you',
  "You're my world",
  "You're my everything",
  'Lets build our future',
  'Lets get married',
  'Lets grow old together',
  'My precious orange cat',
  "You're mine and im yours",
];
const LINE_MS = 3200; // how long each line is on screen (fade in + hold + fade out)

// 📬 Paste your Formspree form link here (from formspree.io)
const FORMSPREE_URL = 'https://formspree.io/f/mqpqrnpr';

// Sends her answer to your email (silently; never blocks the page)
const recordAnswer = (question, answer) => {
  if (FORMSPREE_URL.includes('YOUR_FORM_ID')) return;
  fetch(FORMSPREE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      question,
      answer,
      time: new Date().toLocaleString(),
    }),
  }).catch(() => {});
};

const HEARTS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 7.3) % 100}%`,
  delay: `${(i * 1.1) % 9}s`,
  duration: `${9 + (i % 5) * 2}s`,
  size: `${14 + (i % 4) * 6}px`,
}));

export default function Apology() {
  // 'letter' | 'video' | 'questions'
  const [view, setView] = useState('letter');
  const [muted, setMuted] = useState(false);
  // 'checking' → trying autoplay, 'blocked' → show tap-to-open, 'open' → show site
  const [gate, setGate] = useState('checking');
  const [forgiven, setForgiven] = useState(false);
  const [finalYes, setFinalYes] = useState(false);
  const [noPos, setNoPos] = useState(null);
  const [lineIdx, setLineIdx] = useState(0);
  const videoRef = useRef(null);
  const songRef = useRef(null);
  const fadeRef = useRef(null);

  // Smoothly fade the song to a target volume
  const fadeTo = (target, onDone) => {
    const song = songRef.current;
    if (!song) return;
    clearInterval(fadeRef.current);
    fadeRef.current = setInterval(() => {
      const step = 0.03;
      const diff = target - song.volume;
      if (Math.abs(diff) <= step) {
        song.volume = target;
        clearInterval(fadeRef.current);
        onDone?.();
      } else {
        song.volume += diff > 0 ? step : -step;
      }
    }, 50);
  };

  // Jump to 2:06 if we're before it, then play
  const startSong = () => {
    const song = songRef.current;
    if (!song) return Promise.reject();
    clearInterval(fadeRef.current);
    song.muted = false;
    song.volume = SONG_VOLUME;
    if (song.readyState >= 1 && song.currentTime < SONG_START) {
      song.currentTime = SONG_START;
    }
    return song.play();
  };

  // Try to play immediately on open; if the browser blocks it, show tap-to-open
  useEffect(() => {
    startSong()
      .then(() => setGate('open'))
      .catch(() => setGate((g) => (g === 'open' ? g : 'blocked')));
  }, []);

  // When the song ends, loop back to 2:06 (not 0:00)
  useEffect(() => {
    const song = songRef.current;
    if (!song) return;
    const onEnded = () => {
      song.currentTime = SONG_START;
      song.play().catch(() => {});
    };
    const onMeta = () => {
      if (song.currentTime < SONG_START) song.currentTime = SONG_START;
    };
    song.addEventListener('ended', onEnded);
    song.addEventListener('loadedmetadata', onMeta);
    return () => {
      song.removeEventListener('ended', onEnded);
      song.removeEventListener('loadedmetadata', onMeta);
    };
  }, []);

  const openLetter = () => {
    startSong().catch(() => {});
    setGate('open');
  };

  // Song plays everywhere except the video
  useEffect(() => {
    const song = songRef.current;
    if (!song || gate !== 'open') return;
    if (view === 'video') {
      fadeTo(0, () => song.pause());
      videoRef.current?.play().catch(() => {});
    } else if (!muted) {
      song.volume = 0;
      if (song.currentTime < SONG_START && song.readyState >= 1) {
        song.currentTime = SONG_START;
      }
      song.play().catch(() => {});
      fadeTo(SONG_VOLUME);
    }
  }, [view]);

  // After the last yes, let the hearts burst, then go to the final page
  useEffect(() => {
    if (!finalYes) return;
    const t = setTimeout(() => {
      setLineIdx(0);
      setView('final');
    }, 2200);
    return () => clearTimeout(t);
  }, [finalYes]);

  // Step through the final lines one by one
  useEffect(() => {
    if (view !== 'final' || lineIdx >= FINAL_LINES.length - 1) return;
    const t = setTimeout(() => setLineIdx((i) => i + 1), LINE_MS);
    return () => clearTimeout(t);
  }, [view, lineIdx]);

  const toggleMute = () => {
    const song = songRef.current;
    if (!song) return;
    const next = !muted;
    song.muted = next;
    if (!next && song.paused) startSong().catch(() => {});
    setMuted(next);
  };

  // "No" runs away from her 😄
  const dodgeNo = () => {
    setNoPos({
      left: `${10 + Math.random() * 70}vw`,
      top: `${10 + Math.random() * 70}vh`,
    });
  };

  return (
    <div className="page">
      <audio ref={songRef} src={`${SONG_SRC}#t=${SONG_START}`} preload="auto" />

      {gate === 'blocked' && (
        <button className="envelope-screen" onClick={openLetter}>
          <img className="cat-photo" src={CAT_SRC} alt="my precious orange cat" />
          <span className="envelope">💌</span>
          <span className="envelope-text">tap to open</span>
        </button>
      )}

      {view !== 'video' && gate === 'open' && (
        <button
          className="mute"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute music' : 'Mute music'}
        >
          {muted ? '🔇' : '🎵'}
        </button>
      )}

      <div className="hearts" aria-hidden="true">
        {HEARTS.map((h, i) => (
          <span
            key={i}
            style={{
              left: h.left,
              animationDelay: h.delay,
              animationDuration: h.duration,
              fontSize: h.size,
            }}
          >
            ♥
          </span>
        ))}
      </div>

      {gate !== 'open' ? null : view === 'letter' ? (
        <main className="letter fade-in">
          <p className="greeting">{LETTER.greeting}</p>
          {LETTER.paragraphs.map((p, i) => (
            <p
              key={i}
              className="para"
              style={{ animationDelay: `${0.4 + i * 0.5}s` }}
            >
              {p}
            </p>
          ))}
          <div
            className="signature para"
            style={{ animationDelay: `${0.4 + LETTER.paragraphs.length * 0.5}s` }}
          >
            <p>{LETTER.signoff}</p>
            <p className="name">{LETTER.name}</p>
          </div>

          <button
            className="cta para"
            style={{ animationDelay: `${0.9 + LETTER.paragraphs.length * 0.5}s` }}
            onClick={() => setView('video')}
          >
            click here 💌
          </button>
        </main>
      ) : view === 'video' ? (
        <main className="video-wrap fade-in">
          <video ref={videoRef} src={VIDEO_SRC} controls playsInline />
          <button className="cta" onClick={() => setView('questions')}>
            click here 💌
          </button>
          <button className="back" onClick={() => setView('letter')}>
            ← back to the letter
          </button>
        </main>
      ) : view === 'final' ? (
        <main className="final">
          <p
            key={lineIdx}
            className={`final-line ${lineIdx === FINAL_LINES.length - 1 ? 'last' : ''}`}
            style={{ animationDuration: `${LINE_MS}ms` }}
          >
            {FINAL_LINES[lineIdx]}
          </p>
        </main>
      ) : (
        <main className="letter questions fade-in">
          <div className="question">
            <p className="q-text">do you forgive me?</p>
            <div className="q-buttons">
              <button
                className={`cta small ${forgiven ? 'chosen' : ''}`}
                onClick={() => {
                  if (!forgiven) recordAnswer('do you forgive me?', 'yes');
                  setForgiven(true);
                }}
              >
                yes
              </button>
              {!forgiven && (
                <button
                  className="back no"
                  style={noPos ? { position: 'fixed', ...noPos } : undefined}
                  onMouseEnter={dodgeNo}
                  onTouchStart={(e) => { e.preventDefault(); dodgeNo(); }}
                  onClick={dodgeNo}
                >
                  no
                </button>
              )}
            </div>
          </div>

          {forgiven && (
            <div className="question fade-in">
              <p className="q-text">let's build our future together</p>
              <div className="q-buttons">
                <button className={`cta small ${finalYes ? 'chosen' : ''}`} onClick={() => {
                  if (!finalYes) recordAnswer("let's build our future together", 'yes');
                  setFinalYes(true);
                }}>
                  yes
                </button>
                <button className={`cta small ${finalYes ? 'chosen' : ''}`} onClick={() => {
                  if (!finalYes) recordAnswer("let's build our future together", 'yes');
                  setFinalYes(true);
                }}>
                  yes
                </button>
              </div>
            </div>
          )}

          {finalYes && (
            <div className="burst" aria-hidden="true">
              {Array.from({ length: 24 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    '--x': `${Math.cos((i / 24) * Math.PI * 2) * (120 + (i % 3) * 50)}px`,
                    '--y': `${Math.sin((i / 24) * Math.PI * 2) * (120 + (i % 3) * 50)}px`,
                    animationDelay: `${(i % 4) * 0.05}s`,
                  }}
                >
                  ♥
                </span>
              ))}
            </div>
          )}

          <button className="back" onClick={() => setView('letter')}>
            ← back to the letter
          </button>
        </main>
      )}
    </div>
  );
}