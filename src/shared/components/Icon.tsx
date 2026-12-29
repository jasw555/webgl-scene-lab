const paths = {
  fullscreen: "M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1v-5",
  exitFullscreen: "M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6",
  panelClose: "M4 3.5h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Zm5 0v17M17 9l-3 3 3 3",
  panelOpen: "M4 3.5h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Zm5 0v17M14 9l3 3-3 3",
  adjust: "M4 7h3m5 0h8M4 17h8m5 0h3M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  chevron: "m6 9 6 6 6-6",
  check: "m5 12 4 4 10-10",
  pause: "M9 5v14M15 5v14",
  play: "M6 4l13 8-13 8Z",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  expand: "M12 2 2 7l10 5 10-5-10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5",
  collapse: "M12 2v5m-3-3 3 3 3-3M2 12l10-4 10 4-10 4-10-4Zm10 10v-5m-3 3 3-3 3 3",
  wire: "M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5m-9 5v10M3 17l9-5 9 5M12 2v10",
  shell: "M12 2 3 7v10l9 5 9-5V7l-9-5ZM3 7l9 5 9-5m-9 5v10",
  orbit: "M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM3 12c0-3 4-5 9-5s10 2 10 5-5 5-10 5c-3 0-6-.6-8-2M2 18l1-4 4 1",
  flow: "M14 2 4 14h7l-1 8 10-12h-7l1-8Z",
  labels: "M4 14 13 5h7v7l-9 9-7-7ZM16 9h.1",
  parts: "M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
  close: "M6 6l12 12M6 18 18 6",
  isolate: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 8h8v8H8Z",
};

export interface IconProps { name: keyof typeof paths }

export function Icon({ name }: IconProps): React.JSX.Element {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}
