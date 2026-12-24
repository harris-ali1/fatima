import { useEffect, useRef } from 'react';
import { ENTRIES } from './entries.js';
import './journal.css';

// The 📖 button (top-left) and the slide-in list of every entry.
export default function JournalPanel({ open, setOpen, current, go }) {
  const panelRef = useRef(null);
  const buttonRef = useRef(null);

  // Esc closes; focus moves into the panel when it opens and back when it closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    panelRef.current?.querySelector('a, button')?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      buttonRef.current?.focus();
    };
  }, [open, setOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        className="journal-btn"
        onClick={() => setOpen(true)}
        aria-label="Open our journal"
        aria-expanded={open}
      >
        📖
      </button>

      <div
        className={`journal-backdrop ${open ? 'show' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        ref={panelRef}
        className={`journal-panel ${open ? 'show' : ''}`}
        aria-label="Our journal"
        aria-hidden={!open}
      >
        <div className="journal-head">
          <h2>Our journal</h2>
          <button className="journal-close" onClick={() => setOpen(false)} aria-label="Close journal" tabIndex={open ? 0 : -1}>
            ✕
          </button>
        </div>
        <p className="journal-sub">Every moment we've saved, newest first.</p>

        <nav className="journal-list">
          {ENTRIES.map((e, i) => (
            <a
              key={e.slug}
              href={`/${e.slug}`}
              className={`journal-item ${e.slug === current ? 'current' : ''}`}
              aria-current={e.slug === current ? 'page' : undefined}
              tabIndex={open ? 0 : -1}
              onClick={(ev) => {
                ev.preventDefault();
                go(e.slug);
              }}
            >
              <span className="journal-icon" aria-hidden="true">{e.icon}</span>
              <span className="journal-text">
                <span className="journal-title">{e.title}</span>
                <span className="journal-date">
                  {e.date}
                  {e.note ? ` · ${e.note}` : ''}
                </span>
              </span>
              {i === 0 && <span className="journal-new">NEW</span>}
            </a>
          ))}
        </nav>

        <div className="journal-foot">
          <span>Harris &amp; Fatima</span>
        </div>
      </aside>
    </>
  );
}