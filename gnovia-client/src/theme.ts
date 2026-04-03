import { createTheme, DEFAULT_THEME } from '@mantine/core';

// ── Refined Color Palette ──
// Deep violet primary for a premium, sophisticated look
const brand = [
  '#f3e8ff', '#e0cffc', '#c9a5f5', '#b07ced', '#9b59e5',
  '#8b45de', '#7c3acd', '#6b2fb8', '#5a259f', '#4a1d84',
] as const;

// Electric cyan for highlights and accents
const ocean = [
  '#e0f7ff', '#b3ecff', '#80dffe', '#4dd2fe', '#26c6fe',
  '#00b8ff', '#00a3e0', '#008cc2', '#0076a3', '#006185',
] as const;

// Warm amber-gold for attention-drawing accents
const accent = [
  '#fff8e1', '#ffecb3', '#ffe082', '#ffd54f', '#ffca28',
  '#ffc107', '#ffb300', '#ffa000', '#ff8f00', '#ff6f00',
] as const;

// Soft rose for favorites / hearts
const rose = [
  '#fff0f6', '#ffd6e7', '#faa2c1', '#f783ac', '#f06595',
  '#e64980', '#d6336c', '#c2255c', '#a61e4d', '#8c1842',
] as const;

export const theme = createTheme({
  // ── Colors ──
  colors: {
    brand,
    ocean,
    accent,
    rose,
  },
  primaryColor: 'brand',
  primaryShade: { light: 6, dark: 4 },

  // ── Typography ──
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  headings: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontWeight: '800',
  },

  // ── Radius ──
  defaultRadius: 'md',
  radius: {
    xs: '0.25rem',
    sm: '0.375rem',
    md: '0.625rem',
    lg: '1rem',
    xl: '1.25rem',
  },

  // ── Shadows ──
  shadows: {
    ...DEFAULT_THEME.shadows,
    xs: '0 1px 3px rgba(0, 0, 0, 0.12)',
    sm: '0 2px 8px rgba(0, 0, 0, 0.15)',
    md: '0 4px 16px rgba(0, 0, 0, 0.2)',
    lg: '0 8px 32px rgba(0, 0, 0, 0.25)',
    xl: '0 16px 48px rgba(0, 0, 0, 0.3)',
  },

  // ── Component Defaults ──
  components: {
    Button: {
      defaultProps: {
        radius: 'md',
      },
    },
    Card: {
      defaultProps: {
        radius: 'lg',
        shadow: 'md',
      },
    },
    TextInput: {
      defaultProps: {
        radius: 'md',
      },
    },
    Select: {
      defaultProps: {
        radius: 'md',
      },
    },
    Badge: {
      defaultProps: {
        radius: 'sm',
      },
    },
    Modal: {
      defaultProps: {
        radius: 'lg',
        centered: true,
      },
    },
    ActionIcon: {
      defaultProps: {
        radius: 'md',
      },
    },
    Paper: {
      defaultProps: {
        radius: 'lg',
      },
    },
  },

  // ── Other ──
  cursorType: 'pointer',
});
