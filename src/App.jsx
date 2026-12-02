import { useState, useRef, useEffect } from 'react';

// ✏️ Edit your letter here
const LETTER = {
  greeting: 'Fatima,',
  paragraphs: [
    "I've been thinking a lot about what happened, and I owe you a real apology. I'm sorry for how I acted and for hurting you. You didn't deserve that.",
    "I'm not writing this to make excuses. I just want you to know that I understand why you're upset, and I'm going to do better.",
    'You mean so much to me. You are my world and my everything. If you are not in my world then that world should not exist. My dreams are for you, my future is for you, my duas are you, everything I do is for you. Agar tum nahi hou tou kuch nahi hai. I am sorry I just love you so much that I get scared, possessive and crazy, but that doesnt justify anything.',
    'I am still learning so please bear with me. I love you more than anything in the world, and I promise you, there will be no more fights. I know I have said it before too, but this time is different.',
    'So lets hold hands, fix this and walk towards a better future together. Lets one day get married, and grow old together. You are my precious orange cat. And lastly, click the link that says "click here".'
  ],
  signoff: 'With all my heart,',
  name: 'Harris',
};

// 🎬 Put your video in the /public folder with this name
const VIDEO_SRC = '/video.mp4';

const HEARTS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 7.3) % 100}%`,
  delay: `${(i * 1.1) % 9}s`,
  duration: `${9 + (i % 5) * 2}s`,
  size: `${14 + (i % 4) * 6}px`,
}));

export default function App() {
  const [showVideo, setShowVideo] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (showVideo && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, [showVideo]);

  return (
    <div className="page">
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

      {!showVideo ? (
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
            onClick={() => setShowVideo(true)}
          >
            click here 💌
          </button>
        </main>
      ) : (
        <main className="video-wrap fade-in">
          <video ref={videoRef} src={VIDEO_SRC} controls playsInline />
          <button className="back" onClick={() => setShowVideo(false)}>
            ← back to the letter
          </button>
        </main>
      )}
    </div>
  );
}
