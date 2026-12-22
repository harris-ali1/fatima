import Apology from '../entries/apology/Apology.jsx';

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
    slug: 'im-sorry',
    title: "I'm Sorry",
    date: 'Dec 2, 2026',
    note: 'letter, video & questions',
    icon: '💌',
    tabTitle: "I'm Sorry 💗",
    Page: Apology,
  },
];