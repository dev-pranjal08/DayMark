import { AccentTheme } from '../types';

export interface AccentOption {
  id: AccentTheme;
  label: string;
  primary: string;
  end: string;
  ink: string;
}

export const ACCENT_OPTIONS: AccentOption[] = [
  { id: 'ember', label: 'Ember', primary: '#D96226', end: '#D96226', ink: '#FFFFFF' },
  { id: 'amber', label: 'Solar', primary: '#C98A2C', end: '#C98A2C', ink: '#17120A' },
  { id: 'cobalt', label: 'Cobalt', primary: '#3B82F6', end: '#3B82F6', ink: '#FFFFFF' },
  { id: 'jade', label: 'Jade', primary: '#229B72', end: '#229B72', ink: '#FFFFFF' },
  { id: 'violet', label: 'Violet', primary: '#7F63CF', end: '#7F63CF', ink: '#FFFFFF' },
  { id: 'coral', label: 'Coral', primary: '#D6576E', end: '#D6576E', ink: '#FFFFFF' },
];

export function getAccentOption(id: AccentTheme): AccentOption {
  return ACCENT_OPTIONS.find((a) => a.id === id) ?? ACCENT_OPTIONS[0];
}

/**
 * Returns readable foreground ink color (#0A0A0A or #FFFFFF) based on perceived luminance.
 */
export function getReadableInk(hexColor: string): '#0A0A0A' | '#FFFFFF' {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.60 ? '#0A0A0A' : '#FFFFFF';
}
