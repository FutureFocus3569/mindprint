/** One small, consistent line-icon set for The Overlap (24px grid, 1.7 stroke, like the member tabs). */
const paths = {
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  me: <><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5c1.2-4 4-5.5 7.5-5.5s6.3 1.5 7.5 5.5" /></>,
  bell: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  chat: <path d="M4 5.5h16v10H9l-5 4z" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  bookmark: <path d="M6.5 3.5h11v17L12 16l-5.5 4.5z" />,
  bookmarkFilled: <path d="M6.5 3.5h11v17L12 16l-5.5 4.5z" fill="currentColor" />,
  pin: <><path d="M9 3.5h6l-1 5 3.5 3.5h-11L10 8.5z" /><path d="M12 12v8.5" /></>,
  same: <><path d="M4 9.5c2.5-2.5 5.5-2.5 8 0s5.5 2.5 8 0" /><path d="M4 14.5c2.5-2.5 5.5-2.5 8 0s5.5 2.5 8 0" /></>,
  care: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  reply: <path d="M10 6 4.5 11.5 10 17M5 11.5h9a6 6 0 0 1 6 6v1" />,
  helped: <><circle cx="12" cy="12" r="8.5" /><path d="m8 12.2 2.7 2.7L16.2 9.3" /></>,
  more: <><circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  send: <path d="M4 12 20 4.5 14.5 20l-2.7-6.3z" />,
  shield: <path d="M12 3.5 19 6v5.5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z" />,
  spaces: <><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M6 18l1.8-1.8M16.2 7.8 18 6" /></>,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      {paths[name]}
    </svg>
  );
}
