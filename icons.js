const art = {
  map: "M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17 M15 5v17",
  people:
    "M3 20v-1a6 6 0 0 1 12 0v1 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a3.5 3.5 0 0 1 0 7 M18 14q4 1 4 6",
  filter: "M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4v4h4V4zM15 10v4h4v-4zM6 16v4h4v-4z",
  layers: "M2 8l10-6 10 6-10 6zM2 12l10 6 10-6M2 16l10 6 10-6",
  car: "M3 18v-6l3-7h12l3 7v6H3z M3 12h18 M6 18v2m12-2v2M6.5 15h1m9 0h1",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  fit: "M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M9 12h6m-3-3v6",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  right: "M9 5l7 7-7 7",
  left: "M15 5l-7 7 7 7",
  close: "M5 5l14 14M19 5L5 19",
  check: "M4 12l5 5L20 6",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2",
  pin: "M19 10q0 5-7 12Q5 15 5 10a7 7 0 0 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  arrow: "M4 11L20 4l-7 16-2-7z",
  box: "M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3z",
};
export const ic = (k, n = 20) =>
  '<svg aria-hidden="true" width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' +
  (n < 14 ? 3 : 1.9) +
  '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  art[k] +
  '"/></svg>';
