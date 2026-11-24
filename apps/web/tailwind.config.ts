import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: 'var(--background)',
        'surface-subtle': 'var(--surface-subtle)',
        card: 'var(--card)',
        foreground: 'var(--foreground)',
        'muted-foreground': 'var(--muted-foreground)',
        border: 'var(--border)',
        'brand-gold': 'var(--brand-gold)',
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          foreground: 'var(--primary-foreground)',
        },
        'accent-surface': 'var(--accent-surface)',
        'accent-foreground': 'var(--accent-foreground)',
        success: {
          DEFAULT: 'var(--success)',
          surface: 'var(--success-surface)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          surface: 'var(--warning-surface)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          surface: 'var(--destructive-surface)',
        },
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgb(23 21 17 / 0.05)',
        elevated: '0 8px 24px -4px rgb(23 21 17 / 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
