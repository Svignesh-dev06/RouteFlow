/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'routeflow:appearance';
const defaults = { mode: 'system', accent: 'blue', customAccent: '#2563A6' };
const presets = {
  blue: { label: 'Professional Blue', value: '#2563A6' },
  indigo: { label: 'Indigo', value: '#4F46E5' },
  emerald: { label: 'Emerald', value: '#16845B' },
  orange: { label: 'Orange', value: '#D97706' },
  violet: { label: 'Violet', value: '#7C3AED' },
  teal: { label: 'Teal', value: '#0F766E' },
};
const ThemeContext = createContext(null);

function readPreference() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      mode: ['light', 'dark', 'system'].includes(parsed.mode) ? parsed.mode : defaults.mode,
      accent: presets[parsed.accent] || parsed.accent === 'custom' ? parsed.accent : defaults.accent,
      customAccent: /^#[0-9a-f]{6}$/i.test(parsed.customAccent || '') ? parsed.customAccent : defaults.customAccent,
    };
  } catch {
    return defaults;
  }
}

function toRgb(hex) {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
}
function readableText(hex) {
  const [r, g, b] = toRgb(hex).map((channel) => channel / 255).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.42 ? '#17212b' : '#ffffff';
}

export function applyAppearance(preference, systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
  const root = document.documentElement;
  const dark = preference.mode === 'dark' || (preference.mode === 'system' && systemDark);
  const accent = preference.accent === 'custom' ? preference.customAccent : presets[preference.accent]?.value || presets.blue.value;
  const [r, g, b] = toRgb(accent);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.themeMode = preference.mode;
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.style.setProperty('--primary', accent);
  root.style.setProperty('--primary-dark', `color-mix(in srgb, ${accent}, #101820 24%)`);
  root.style.setProperty('--primary-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--primary-contrast', readableText(accent));
  root.style.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, 0.12)`);
  root.style.setProperty('--portal-accent-soft', `rgba(${r}, ${g}, ${b}, 0.12)`);
  root.style.setProperty('--bs-primary', accent);
  root.style.setProperty('--bs-primary-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--bs-primary-text-emphasis', `color-mix(in srgb, ${accent}, #101820 34%)`);
  root.style.setProperty('--bs-primary-bg-subtle', `rgba(${r}, ${g}, ${b}, 0.12)`);
  root.style.setProperty('--bs-primary-border-subtle', `rgba(${r}, ${g}, ${b}, 0.28)`);
  root.style.setProperty('--bs-link-color', accent);
  root.style.setProperty('--bs-link-hover-color', `color-mix(in srgb, ${accent}, #101820 24%)`);
}

export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readPreference);
  const update = useCallback((patch) => setPreference((current) => ({ ...current, ...patch })), []);
  const reset = useCallback(() => setPreference(defaults), []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => applyAppearance(preference, media.matches);
    apply();
    media.addEventListener?.('change', apply);
    return () => media.removeEventListener?.('change', apply);
  }, [preference]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(preference)); } catch { /* storage may be disabled */ }
  }, [preference]);
  const value = useMemo(() => ({ ...preference, presets, update, reset }), [preference, update, reset]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
}
