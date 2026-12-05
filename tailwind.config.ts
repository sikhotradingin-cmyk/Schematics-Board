import type { Config } from 'tailwindcss';

/**
 * Design tokens are declared once in `src/app/globals.css` as CSS custom
 * properties so the palette can be tuned without touching component classes.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--sb-canvas)',
        surface: 'var(--sb-surface)',
        'surface-raised': 'var(--sb-surface-raised)',
        ink: 'var(--sb-ink)',
        muted: 'var(--sb-muted)',
        line: 'var(--sb-line)',
        brand: {
          DEFAULT: 'var(--sb-brand)',
          strong: 'var(--sb-brand-strong)',
          soft: 'var(--sb-brand-soft)'
        },
        accent: 'var(--sb-accent)',
        deep: {
          DEFAULT: 'var(--sb-deep)',
          soft: 'var(--sb-deep-soft)',
          line: 'var(--sb-deep-line)',
          muted: 'var(--sb-deep-muted)'
        },
        success: 'var(--sb-success)',
        warning: 'var(--sb-warning)'
      },
      fontFamily: {
        sans: ['var(--sb-font-sans)'],
        mono: ['var(--sb-font-mono)']
      },
      maxWidth: {
        prose: '68ch'
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 18, 32, 0.05), 0 18px 40px -24px rgba(11, 18, 32, 0.35)',
        lift: '0 2px 4px rgba(11, 18, 32, 0.06), 0 28px 60px -28px rgba(11, 18, 32, 0.45)',
        focus: '0 0 0 3px var(--sb-brand-soft)'
      },
      letterSpacing: {
        caps: '0.12em'
      }
    }
  },
  plugins: []
};

export default config;
