const shapes = {
  shield: <path d="M12 3 4 6v5c0 5 4 8 8 10 4-2 8-5 8-10V6Z" />,
  palette: <>
    <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3A2.2 2.2 0 0 1 16 14h2a3 3 0 0 0 3-3c0-4.5-4.5-8-9-8Z" />
    <path d="M7 12h.1M9 8h.1M13 7h.1M17 10h.1" strokeWidth="2.6" />
  </>,
  fish: <><path d="M6 12c4-8 13-7 16 0-3 7-12 8-16 0Zm0 0-4-5v10l4-5Zm8-6c-3 3-3 9 0 12" /><circle cx="17" cy="11" r=".6" /></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  collapse: <path d="M3 6h12M3 12h8M3 18h12m6-11-5 5 5 5" />,
  add: <><circle cx="12" cy="12" r="10" /><path d="M7 12h10m-5-5v10" /></>,
  chat: <path d="M3 4h18v14H7l-4 3V4Z" />,
  search: <><circle cx="10" cy="10" r="6" /><path d="m14.5 14.5 4.5 4.5" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  send: <path d="M2 12h19m-6-6 6 6-6 6" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="1" /><path d="M7 3v4m10-4v4M3 9h18m-14 5h3v3H7z" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="1" /><path d="m2 6 10 7 10-7" /></>,
  sprout: <path d="M12 22v-9m0 0C6 13 3 10 3 5c6 0 9 3 9 8Zm0 2c0-7 3-11 9-11 0 6-3 11-9 11Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" /></>,
  leaf: <path d="M20 4c-8 0-14 3-14 9a5 5 0 0 0 5 5c6 0 9-6 9-14ZM4 20l10-10" />,
  snow: <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m-6 16 3-3 3 3M4 10l4-1 .9-4m6.2 14 1-4 4-1M4 14l4 1 .9 4m6.2-14 1 4 4 1" />,
  bug: <path d="M9 8a3 3 0 0 1 6 0M7 9h10v5a5 5 0 0 1-10 0Zm5 0v10M7 11 3 9m4 5H3m5 3-4 3m13-9 4-2m-4 5h4m-5 3 4 3M9 5 7 3m8 2 2-2" />,
  idea: <path d="M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8Zm0 0v2h6v-2m-4 5h2" />,
  chevron: <path d="m6 9 6 6 6-6" />,
};

export function Icon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {shapes[name]}
    </svg>
  );
}
