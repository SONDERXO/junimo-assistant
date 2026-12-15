const shapes = {
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  collapse: <path d="M3 6h12M3 12h8M3 18h12m6-11-5 5 5 5" />,
  add: <><circle cx="12" cy="12" r="10" /><path d="M7 12h10m-5-5v10" /></>,
  chat: <path d="M3 4h18v14H7l-4 3V4Z" />,
  search: <><circle cx="10" cy="10" r="6" /><path d="m14.5 14.5 4.5 4.5" /></>,
  send: <path d="M2 12h19m-6-6 6 6-6 6" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="1" /><path d="M7 3v4m10-4v4M3 9h18m-14 5h3v3H7z" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="1" /><path d="m2 6 10 7 10-7" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M2 22a10 8 0 0 1 20 0" /></>,
};

export function Icon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {shapes[name]}
    </svg>
  );
}
