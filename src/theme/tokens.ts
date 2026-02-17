/**
 * Theme Tokens
 * -------------
 * PLACEHOLDERS – Replace hex values with your final brand colors.
 * Inspired by StartSchool's electric blue + pink pill aesthetic.
 */

export const theme = {
  colors: {
    // ─────────────────────────────────────────────────────────────
    // PRIMARY: Electric blue (placeholder)
    // ─────────────────────────────────────────────────────────────
    primary: '#00D4FF', // ← Replace with brand primary
    primaryHover: '#00B8E6',
    primaryMuted: '#00D4FF33', // 20% opacity

    // ─────────────────────────────────────────────────────────────
    // ACCENT: Hot pink / magenta (placeholder)
    // ─────────────────────────────────────────────────────────────
    accent: '#FF3CAC', // ← Replace with brand accent
    accentHover: '#E6359B',
    accentMuted: '#FF3CAC33',

    // ─────────────────────────────────────────────────────────────
    // BACKGROUNDS (placeholder)
    // ─────────────────────────────────────────────────────────────
    bgDeep: '#0A0A12', // Page background
    bgSurface: '#12121C', // Card/container background
    bgElevated: '#1A1A28', // Elevated elements (modals, dropdowns)

    // ─────────────────────────────────────────────────────────────
    // TEXT (placeholder)
    // ─────────────────────────────────────────────────────────────
    textPrimary: '#FFFFFF',
    textSecondary: '#A1A1B5',
    textMuted: '#6B6B80',

    // ─────────────────────────────────────────────────────────────
    // BORDERS & DIVIDERS (placeholder)
    // ─────────────────────────────────────────────────────────────
    border: '#2A2A3A',
    borderFocus: '#00D4FF',

    // ─────────────────────────────────────────────────────────────
    // STATUS (placeholder)
    // ─────────────────────────────────────────────────────────────
    success: '#4ADE80',
    warning: '#FACC15',
    error: '#F87171',
  },

  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },

  radius: {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    pill: '9999px', // Pill-style buttons
  },

  font: {
    // ─────────────────────────────────────────────────────────────
    // FONT FAMILIES (placeholder)
    // ─────────────────────────────────────────────────────────────
    display: "'Space Grotesk', 'Inter', system-ui, sans-serif", // ← Replace
    body: "'Inter', system-ui, sans-serif", // ← Replace
    mono: "'JetBrains Mono', 'Fira Code', monospace",

    // ─────────────────────────────────────────────────────────────
    // FONT SIZES
    // ─────────────────────────────────────────────────────────────
    sizeXs: '12px',
    sizeSm: '14px',
    sizeMd: '16px',
    sizeLg: '20px',
    sizeXl: '24px',
    size2xl: '32px',
    size3xl: '48px',

    // ─────────────────────────────────────────────────────────────
    // FONT WEIGHTS
    // ─────────────────────────────────────────────────────────────
    weightNormal: '400',
    weightMedium: '500',
    weightSemibold: '600',
    weightBold: '700',
  },

  shadow: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.4)',
    md: '0 4px 12px rgba(0, 0, 0, 0.5)',
    lg: '0 8px 24px rgba(0, 0, 0, 0.6)',
    glow: '0 0 20px rgba(0, 212, 255, 0.3)', // Primary glow
    glowAccent: '0 0 20px rgba(255, 60, 172, 0.3)', // Accent glow
  },

  transition: {
    fast: '150ms ease',
    normal: '250ms ease',
    slow: '400ms ease',
  },
} as const;

/** Type-safe theme access */
export type Theme = typeof theme;
export type ThemeColors = keyof typeof theme.colors;
export type ThemeSpacing = keyof typeof theme.spacing;
export type ThemeRadius = keyof typeof theme.radius;

