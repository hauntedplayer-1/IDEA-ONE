const paths = {
  cup: <><path d="M3 8h14v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8Z"/><path d="M17 9h2a2.5 2.5 0 1 1 0 5h-2M2 21h20M7 2v3m5-3v3"/></>,
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  kanban: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16M5.8 8h.4m5.6 2h.4m5.6-2h.4"/></>,
  repeat: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.2 7a7 7 0 0 1 11.5-.5L20 12M4 12l2.3 5.5A7 7 0 0 0 18 17"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4m-8 8h2m4 0h2"/></>,
  matrix: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18M3 12h18m-14-5h2m6 10h2"/></>,
  journal: <><path d="M7 3h13v18H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 0v18m4-13h5m-5 4h5"/></>,
  file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7m-12 4h8m-8 3h5"/></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.6-3.2 1.8 1.8 0 0 1 1.4-2.8H19a2 2 0 0 0 2-2c0-5.5-4-10-9-10Z"/><path d="M7 11h.01M10 7h.01m5 1h.01m2 3h.01"/></>,
  user: <><circle cx="12" cy="8" r="3"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  external: <path d="M6 18 18 6M8 6h10v10"/>,
  timer: <><circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2m-5-13h4m4 5 2-2"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  flame: <path d="M12 22a7 7 0 0 0 7-7c0-3.5-2-6-4-8 .3 2.5-.7 3.7-1.4 4.3C14 7.5 12.5 4.7 10 2c0 6-5 7.7-5 13a7 7 0 0 0 7 7Z"/>,
  play: <path d="m8 5 12 7-12 7Z"/>,
  pause: <path d="M9 5v14m6-14v14"/>,
  spark: <path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
};

export default function Icon({ name, size = 20, ...props }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}
