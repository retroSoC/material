const paths = {
  menu: 'M3 8h18M3 16h18',
  down: 'M6 9l6 6 6-6',
  stats: 'M4 20V9m8 11V4m8 16v-7',
  rss: 'M4 5a15 15 0 0 1 15 15M4 11a9 9 0 0 1 9 9M5 18a1 1 0 1 1 0 2 1 1 0 0 1 0-2',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  filters: 'M3 6h6m4 0h8M3 18h10m4 0h4M11 4v4m4 8v4M3 12h2m4 0h12M7 10v4',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 4h2m4 0h2m-8 3h2',
  organization:'M4 21V4h11v17m0-12h5v12M2 21h20M8 8h3m-3 4h3m-3 4h3',
  person:'M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM4 21a8 6 0 1 1 16 0',
  milestone:'M5 21V4m0 1c5-6 9 5 15 0v10c-6 5-10-6-15 0',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6 6-6-6 6-6',
  next: 'm9 6 6 6-6 6',
  prev: 'm15 6-6 6 6 6',
  external: 'M5 19 19 5M6 5h13v13',
  close: 'M5 5l14 14M5 19 19 5',
  chip: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  clock: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM12 7v5l3 2',
  book: 'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14',
  check: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM8 12l3 3 5-6',
  layers: 'm12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  globe: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z',
  feed: 'M4 4h16v16H4ZM8 8h3v4H8zm7 0h1m-1 4h1M8 16h8',
  source: 'M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2',
};
export default function Icon({ name, size = 18 }: {name: keyof typeof paths; size?: number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
