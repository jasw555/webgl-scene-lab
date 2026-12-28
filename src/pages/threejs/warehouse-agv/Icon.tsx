const paths = {
  pause: "M9 5v14M15 5v14",
  play: "M6 4l13 8-13 8Z",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  top: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  overview: "M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5m-9 5v10",
  follow: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z",
  labels: "M4 14 13 5h7v7l-9 9-7-7ZM16 9h.01",
  cargo: "M2 8h10v10H2ZM5 8V4h5v4m4 7h8m-4-4 4 4-4 4",
  close: "M6 6l12 12M6 18 18 6",
  day: "M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  night: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  list: "M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
};

export interface IconProps { name: keyof typeof paths }

export function Icon({ name }: IconProps): React.JSX.Element {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}
