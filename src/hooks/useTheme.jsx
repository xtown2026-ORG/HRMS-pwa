import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext();
const STORAGE_KEY = 'theme';
const CUSTOM_THEME_STORAGE_KEY = 'theme.custom';
const DEFAULT_THEME = 'purple';
const DEFAULT_CUSTOM_THEME = { primary: '#8B5CF6' };

const AVAILABLE_THEMES = [
  { value: 'blue', label: 'Blue', swatch: '#3B82F6' },
  { value: 'purple', label: 'Purple', swatch: '#8B5CF6' },
  { value: 'green', label: 'Green', swatch: '#22C55E' },
  { value: 'indigo', label: 'Indigo', swatch: '#4F46E5' },
  { value: 'teal', label: 'Teal', swatch: '#0F766E' },
  { value: 'rose', label: 'Rose', swatch: '#F43F5E' },
  { value: 'amber', label: 'Amber', swatch: '#F59E0B' },
  { value: 'custom', label: 'Custom', swatch: DEFAULT_CUSTOM_THEME.primary },
];

const isThemeSupported = (value) => AVAILABLE_THEMES.some((theme) => theme.value === value);

const THEME_VARIABLES = [
  '--color-bg',
  '--color-card',
  '--color-surface',
  '--color-text',
  '--color-muted',
  '--color-border',
  '--color-primary',
  '--color-primary-hover',
  '--color-primary-soft',
  '--primary',
  '--primary-hover',
  '--primary-dark',
  '--primary-gradient',
  '--bg-gray',
  '--border-gray',
  '--text-main',
  '--text-muted',
  '--shadow-soft',
];

const PRESET_THEME_OVERRIDES = {
  blue: {
    '--color-bg': '243, 246, 251',
    '--color-card': '255, 255, 255',
    '--color-surface': '248, 250, 252',
    '--color-text': '15, 23, 42',
    '--color-muted': '100, 116, 139',
    '--color-border': '226, 232, 240',
    '--color-primary': '37, 99, 235',
    '--color-primary-hover': '29, 78, 216',
    '--color-primary-soft': '239, 246, 255',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(15, 23, 42, 0.18)',
  },
  purple: {
    '--color-bg': '247, 244, 255',
    '--color-card': '255, 255, 255',
    '--color-surface': '250, 247, 255',
    '--color-text': '24, 24, 27',
    '--color-muted': '113, 113, 122',
    '--color-border': '228, 220, 255',
    '--color-primary': '124, 58, 237',
    '--color-primary-hover': '109, 40, 217',
    '--color-primary-soft': '245, 243, 255',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(91, 33, 182, 0.18)',
  },
  green: {
    '--color-bg': '243, 250, 246',
    '--color-card': '255, 255, 255',
    '--color-surface': '247, 252, 249',
    '--color-text': '15, 23, 42',
    '--color-muted': '100, 116, 139',
    '--color-border': '220, 240, 228',
    '--color-primary': '34, 197, 94',
    '--color-primary-hover': '22, 163, 74',
    '--color-primary-soft': '236, 253, 245',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(20, 83, 45, 0.18)',
  },
  indigo: {
    '--color-bg': '243, 245, 255',
    '--color-card': '255, 255, 255',
    '--color-surface': '247, 248, 255',
    '--color-text': '15, 23, 42',
    '--color-muted': '100, 116, 139',
    '--color-border': '223, 227, 255',
    '--color-primary': '79, 70, 229',
    '--color-primary-hover': '67, 56, 202',
    '--color-primary-soft': '238, 242, 255',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(49, 46, 129, 0.18)',
  },
  teal: {
    '--color-bg': '242, 250, 248',
    '--color-card': '255, 255, 255',
    '--color-surface': '247, 252, 250',
    '--color-text': '15, 23, 42',
    '--color-muted': '100, 116, 139',
    '--color-border': '215, 240, 235',
    '--color-primary': '13, 148, 136',
    '--color-primary-hover': '15, 118, 110',
    '--color-primary-soft': '240, 253, 250',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(15, 118, 110, 0.18)',
  },
  rose: {
    '--color-bg': '255, 244, 247',
    '--color-card': '255, 255, 255',
    '--color-surface': '255, 248, 250',
    '--color-text': '15, 23, 42',
    '--color-muted': '100, 116, 139',
    '--color-border': '255, 222, 231',
    '--color-primary': '244, 63, 94',
    '--color-primary-hover': '225, 29, 72',
    '--color-primary-soft': '255, 241, 242',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(225, 29, 72, 0.18)',
  },
  amber: {
    '--color-bg': '255, 249, 242',
    '--color-card': '255, 255, 255',
    '--color-surface': '255, 251, 245',
    '--color-text': '15, 23, 42',
    '--color-muted': '100, 116, 139',
    '--color-border': '252, 228, 196',
    '--color-primary': '245, 158, 11',
    '--color-primary-hover': '217, 119, 6',
    '--color-primary-soft': '255, 251, 235',
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': '0 20px 40px -28px rgba(217, 119, 6, 0.18)',
  },
};

const normalizeHex = (value, fallback = DEFAULT_CUSTOM_THEME.primary) => {
  if (typeof value !== 'string') return fallback;
  const hex = value.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex) ? hex : fallback;
};

const expandHex = (hex) => {
  const cleaned = hex.replace('#', '');
  if (cleaned.length === 3) {
    return cleaned.split('').map((c) => c + c).join('');
  }
  return cleaned.padEnd(6, '0').slice(0, 6);
};

const hexToRgb = (hex) => {
  const normalized = expandHex(normalizeHex(hex));
  const int = parseInt(normalized, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `${r}, ${g}, ${b}`;
};

const mixHex = (hex, targetHex, amount) => {
  const source = expandHex(normalizeHex(hex));
  const target = expandHex(normalizeHex(targetHex));
  const sr = parseInt(source.slice(0, 2), 16);
  const sg = parseInt(source.slice(2, 4), 16);
  const sb = parseInt(source.slice(4, 6), 16);
  const tr = parseInt(target.slice(0, 2), 16);
  const tg = parseInt(target.slice(2, 4), 16);
  const tb = parseInt(target.slice(4, 6), 16);
  const mix = (s, t) => Math.round(s + (t - s) * amount);
  return `#${[mix(sr, tr), mix(sg, tg), mix(sb, tb)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
};

const lightenHex = (hex, amount) => mixHex(hex, '#ffffff', amount);
const darkenHex = (hex, amount) => mixHex(hex, '#000000', amount);

const buildCustomThemeVariables = (primaryHex) => {
  const primary = normalizeHex(primaryHex);
  return {
    '--color-bg': '247, 244, 255',
    '--color-card': '255, 255, 255',
    '--color-surface': '250, 247, 255',
    '--color-text': '24, 24, 27',
    '--color-muted': '113, 113, 122',
    '--color-border': '228, 220, 255',
    '--color-primary': hexToRgb(primary),
    '--color-primary-hover': hexToRgb(darkenHex(primary, 0.12)),
    '--color-primary-soft': hexToRgb(lightenHex(primary, 0.92)),
    '--primary': 'rgb(var(--color-primary))',
    '--primary-hover': 'rgb(var(--color-primary-hover))',
    '--primary-dark': 'rgb(var(--color-primary-hover))',
    '--primary-gradient': 'linear-gradient(135deg, rgb(var(--color-primary)) 0%, rgb(var(--color-primary-hover)) 100%)',
    '--bg-gray': 'rgb(var(--color-surface))',
    '--border-gray': 'rgb(var(--color-border))',
    '--text-main': 'rgb(var(--color-text))',
    '--text-muted': 'rgb(var(--color-muted))',
    '--shadow-soft': `0 20px 40px -28px rgba(${hexToRgb(primary)}, 0.18)`,
  };
};

const getThemeVariables = (safeTheme, customTheme) => {
  if (safeTheme === 'custom') {
    return buildCustomThemeVariables(customTheme.primary);
  }

  return PRESET_THEME_OVERRIDES[safeTheme] || PRESET_THEME_OVERRIDES[DEFAULT_THEME];
};

const getStoredTheme = () => {
  if (typeof window === 'undefined') return DEFAULT_THEME;

  try {
    const savedTheme = window.localStorage.getItem(STORAGE_KEY);
    return isThemeSupported(savedTheme) ? savedTheme : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
};

const getStoredCustomTheme = () => {
  if (typeof window === 'undefined') return DEFAULT_CUSTOM_THEME;

  try {
    const raw = window.localStorage.getItem(CUSTOM_THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOM_THEME;
    const parsed = JSON.parse(raw);
    return {
      primary: normalizeHex(parsed?.primary, DEFAULT_CUSTOM_THEME.primary),
    };
  } catch {
    return DEFAULT_CUSTOM_THEME;
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => getStoredTheme());
  const [customTheme, setCustomTheme] = useState(() => getStoredCustomTheme());

  useEffect(() => {
    const safeTheme = isThemeSupported(theme) ? theme : DEFAULT_THEME;
    const root = document.documentElement;
    root.setAttribute('data-theme', safeTheme);

    try {
      window.localStorage.setItem(STORAGE_KEY, safeTheme);
    } catch {
      // ignore storage failures and keep runtime theme active
    }

    THEME_VARIABLES.forEach((key) => root.style.removeProperty(key));

    const vars = getThemeVariables(safeTheme, customTheme);
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    if (safeTheme === 'custom') {
      try {
        window.localStorage.setItem(
          CUSTOM_THEME_STORAGE_KEY,
          JSON.stringify({ primary: normalizeHex(customTheme.primary) })
        );
      } catch {
        // keep runtime custom theme active
      }
    }
  }, [theme, customTheme]);

  const value = useMemo(
    () => ({ theme, setTheme, themes: AVAILABLE_THEMES, customTheme, setCustomTheme }),
    [theme, customTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
