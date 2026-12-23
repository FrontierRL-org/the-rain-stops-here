// Fitted vector glyphs. These replace font-dependent Unicode symbols so every
// icon has the same optical box on macOS, Windows, iOS and Android.
const PATHS = {
  journal: '<path d="M5 4.5c2.3-.8 4.7-.8 7 .4 2.3-1.2 4.7-1.2 7-.4v14c-2.3-.8-4.7-.8-7 .4-2.3-1.2-4.7-1.2-7-.4z"/><path d="M12 4.9v14"/><path d="M8 8.2c1.2-.2 2.2.1 3 .6M8 11.4c1.2-.2 2.2.1 3 .6M13 8.8c.8-.5 1.8-.8 3-.6M13 12c.8-.5 1.8-.8 3-.6"/>',
  map: '<circle cx="12" cy="12" r="8.2"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/><circle cx="12" cy="12" r="1"/>',
  build: '<path d="M3.8 11.2L12 4l8.2 7.2"/><path d="M6.2 10v9h11.6v-9"/><path d="M9.5 19v-5.8h5V19"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',
  play: '<path d="M8.2 5.3l10 6.7-10 6.7z" fill="currentColor" stroke="none"/>',
  inspect: '<circle cx="10.6" cy="10.6" r="5.7"/><path d="M14.8 14.8L20 20"/><path d="M8.3 10.6h4.6M10.6 8.3v4.6"/>',
  spark: '<path d="M12 2.8l1.8 5.4 5.4 1.8-5.4 1.8L12 17.2l-1.8-5.4L4.8 10l5.4-1.8z"/><path d="M18.2 15.3l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/>',
  evade: '<path d="M4 16.5c4.8-.1 7.5-2.4 8.9-6.1"/><path d="M10.4 10.4l2.5-.3.7 2.5"/><path d="M12.6 18.3c3.2-1.1 5.7-3.5 7.2-7"/>',
  can: '<path d="M8 9.2h8.2v7.7H8z"/><path d="M8.2 9.2c0-1.5 1-2.6 2.6-2.6h3c1.6 0 2.5 1.1 2.5 2.6"/><path d="M10.8 6.6l1.1-3.1h1.1l1.2 3.1"/><path d="M16.2 12.2h3.3l1.4 2.9"/><path d="M20.7 15.2c-.8.4-1.3.8-1.8 1.5M18.6 17.7c-.4.8-.4 1.5-.2 2.3"/>',
  hook: '<path d="M14.8 3.5v4.1c0 5.2-2.2 8.2-5.8 8.2-2.7 0-4.6-1.5-4.6-3.7 0-1.8 1.2-3.1 3-3.1 1.5 0 2.6 1 2.9 2.5"/>',
  pick: '<path d="M4.2 19.8L17.8 6.2"/><path d="M6.5 3.8c4.6.1 8.6 1.6 12 4.6-3.2-.8-6.1-.7-8.8.3"/><path d="M5.4 3.5l1.1 3.7"/>',
  fork: '<path d="M7 2.8v5.8c0 1.4 1 2.2 2.2 2.2h1.2c1.2 0 2.2-.8 2.2-2.2V2.8"/><path d="M12.6 10.8l-2.2 10.6"/><path d="M4.6 17.2l3.2 3.6M19.1 4.1L13 18.8"/>',
  flag: '<path d="M5.2 21V3.8"/><path d="M5.4 4.4l13.2 2.8-4.1 3.2 4.3 3.3-13.4-1.1z" fill="currentColor" fill-opacity=".22"/><circle cx="5.2" cy="2.9" r="1.2"/>',
  rod: '<path d="M5.2 19.2L19 4.8"/><path d="M19 4.8c1.8 3.1 1.7 5.6-.3 7.2"/><path d="M18.6 12c-1.4 0-2.3.6-2.8 1.7"/>',
  harvest: '<path d="M12 21V9"/><path d="M12 15c-3.8-.2-6.3-2.4-7-6.4 3.9.1 6.4 2.2 7 6.4zM12 12.3c.6-3.8 2.7-6 6.7-6.8-.2 3.8-2.3 6.2-6.7 6.8z"/>',
  plant: '<path d="M12 21v-8"/><path d="M12 13c-3.4-.1-5.8-2-6.6-5.8 3.5.1 5.8 1.8 6.6 5.8zM12 10.2c.6-3 2.3-4.8 5.6-5.5-.1 3.1-1.8 5.1-5.6 5.5z"/>',
  travel: '<path d="M4 12h14"/><path d="M13 7l5 5-5 5"/><path d="M4 7.5v9"/>',
  enter: '<path d="M14.5 4.2H19v15.6h-4.5"/><path d="M4.5 12h10"/><path d="M11 8.5l3.5 3.5-3.5 3.5"/>',
  target: '<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2.2v3.1M12 18.7v3.1M2.2 12h3.1M18.7 12h3.1"/>',
  confirm: '<path d="M4.5 12.5l4.6 4.6L19.8 6.4"/>',
  cancel: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v4.2h-4.2"/>',
  water: '<path d="M12 2.8C9.1 6.5 6.5 9.8 6.5 13.6a5.5 5.5 0 0011 0C17.5 9.8 14.9 6.5 12 2.8z"/><path d="M9.2 14.3c.1 1.5 1 2.5 2.5 2.8"/>',
  arrowLeft: '<path d="M19 12H5M10 7l-5 5 5 5"/>',
  arrowRight: '<path d="M5 12h14M14 7l5 5-5 5"/>',
};

export function icon(name, className = 'ui-icon') {
  const path = PATHS[name] || PATHS.spark;
  return `<svg class="${className}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

export const TOOL_ICON = { can: 'can', hook: 'hook', pick: 'pick', fork: 'fork', flag: 'flag', rod: 'rod' };
export const TOOL_SHORT = { can: 'Can', hook: 'Hook', pick: 'Pick', fork: 'Fork', flag: 'Flag', rod: 'Rod' };
