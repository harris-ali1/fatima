import { lazy } from 'react';
import Apology from '../entries/apology/Apology.jsx';

// the 3D garden is big, so it only downloads when someone opens that entry
const NewYear = lazy(() => import('../entries/new-year-2027/NewYear.jsx'));

// 📖 The journal — newest entry FIRST.
// To add a moment: build its page in src/entries/<name>/, import it above,
// and add one line to the top of this list. The home page always opens the first one.
//
//   slug:  the link, e.g. 'new-year-2027' → fatimasohail.xyz/new-year-2027
//   title: shown in the journal panel and the browser tab
//   date:  shown under the title
//   icon:  one emoji for the list
export const ENTRIES = [
  {
    slug: 'new-year-2027',
    title: 'New Year 2027',
    date: 'Jan 1, 2027',
    note: 'the lily garden',
    icon: '🌸',
    tabTitle: 'Happy New Year 🌸',
    Page: NewYear,
  },
  {
    slug: 'im-sorry',
    title: "I'm Sorry",
    date: 'Dec 2, 2026',
    note: 'letter, video & questions',
    icon: '💌',
    tabTitle: "I'm Sorry 💗",
    Page: Apology,
  },
];