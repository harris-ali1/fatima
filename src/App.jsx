import { useState, useEffect, useCallback, Suspense } from 'react';
import { ENTRIES } from './journal/entries.js';
import JournalPanel from './journal/JournalPanel.jsx';

// Which entry a URL points to. "/" (or anything unknown) opens the newest one.
const slugFromPath = () => {
  const slug = window.location.pathname.replace(/^\/+|\/+$/g, '');
  return ENTRIES.some((e) => e.slug === slug) ? slug : ENTRIES[0].slug;
};

export default function App() {
  const [slug, setSlug] = useState(slugFromPath);
  const [panelOpen, setPanelOpen] = useState(false);

  // Back/forward buttons
  useEffect(() => {
    const onPop = () => setSlug(slugFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((next) => {
    setPanelOpen(false);
    if (next === slug) return;
    window.history.pushState({}, '', next === ENTRIES[0].slug ? '/' : `/${next}`);
    setSlug(next);
    window.scrollTo(0, 0);
  }, [slug]);

  const entry = ENTRIES.find((e) => e.slug === slug);

  useEffect(() => {
    document.title = entry.tabTitle || entry.title;
  }, [entry]);

  const Page = entry.Page;
  return (
    <>
      {/* key = slug, so each entry starts fresh (its own song, video, state) */}
      <Suspense fallback={<div className="entry-loading" aria-label="Loading" />}>
        <Page key={slug} />
      </Suspense>
      <JournalPanel open={panelOpen} setOpen={setPanelOpen} current={slug} go={go} />
    </>
  );
}