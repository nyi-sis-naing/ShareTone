// Palette A — Native Night Owl (dark) & Warm Parchment (light)
export const SPLIT_PALETTE_DARK = [
  '#7fdbca', // Mint Teal (--accent)
  '#82aaff', // Soft Sky Blue (--accent-blue)
  '#c792ea', // Soft Lavender (--accent-purple)
  '#ecc48d', // Warm Sand Gold
  '#f78c6c', // Soft Peach
  '#addb67', // Sage Green
  '#7e57c2', // Muted Indigo
];

export const SPLIT_PALETTE_LIGHT = [
  '#0A7B6C', // Deep Teal (--accent)
  '#2563EB', // Royal Slate Blue (--accent-blue)
  '#7C3AED', // Deep Violet (--accent-purple)
  '#B47B2A', // Ochre Gold
  '#C25A3C', // Terracotta
  '#3F7D20', // Moss Green
  '#4F46E5', // Indigo
];

// Kept for any imports expecting SPLIT_PALETTE
export const SPLIT_PALETTE = SPLIT_PALETTE_DARK;

/**
 * Assigns distinct colors from Palette A matching the active theme.
 * Later, when users or group owners can pick custom colors, this can
 * prefer their chosen color before falling back to the palette.
 */
export function assignParticipantColors(participants = [], theme) {
  const activeTheme =
    theme ||
    (typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme')
      : 'dark');
  const palette = activeTheme === 'light' ? SPLIT_PALETTE_LIGHT : SPLIT_PALETTE_DARK;

  return participants.map((_, idx) => palette[idx % palette.length]);
}
