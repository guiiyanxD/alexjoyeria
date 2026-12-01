import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Hanken Grotesk Variable"', '"Hanken Grotesk"', 'system-ui', 'sans-serif'],
        display: ['"Bodoni Moda Variable"', '"Bodoni Moda"', 'Georgia', 'serif'],
      },
      borderRadius: {
        'arch-stage': '200px 200px 20px 20px',
        '2.5xl': '20px',
        '3xl': '28px',
        '4xl': '32px',
      },
      backgroundImage: {
        'gold-shine': 'var(--goldg)',
        'gold-conic': 'conic-gradient(from var(--gold-angle, 0deg), #C98F2E, #FFF1BF, #E2AE3A, #F8E08C, #8E5F17, #FFF1BF, #C98F2E)',
      },
      colors: {
        background: 'rgb(var(--background-rgb) / <alpha-value>)',
        'surface-subtle': 'rgb(var(--surface-subtle-rgb) / <alpha-value>)',
        card: 'rgb(var(--card-rgb) / <alpha-value>)',
        foreground: 'rgb(var(--foreground-rgb) / <alpha-value>)',
        'muted-foreground': 'rgb(var(--muted-foreground-rgb) / <alpha-value>)',
        border: 'rgb(var(--border-rgb) / <alpha-value>)',
        'brand-gold': 'rgb(var(--brand-gold-rgb) / <alpha-value>)',
        scrim: 'rgb(var(--scrim-rgb) / <alpha-value>)',
        primary: {
          DEFAULT: 'rgb(var(--primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--primary-hover-rgb) / <alpha-value>)',
          foreground: 'rgb(var(--primary-foreground-rgb) / <alpha-value>)',
        },
        'accent-surface': 'rgb(var(--accent-surface-rgb) / <alpha-value>)',
        'accent-foreground': 'rgb(var(--accent-foreground-rgb) / <alpha-value>)',
        success: {
          DEFAULT: 'rgb(var(--success-rgb) / <alpha-value>)',
          surface: 'rgb(var(--success-surface-rgb) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--warning-rgb) / <alpha-value>)',
          surface: 'rgb(var(--warning-surface-rgb) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'rgb(var(--destructive-rgb) / <alpha-value>)',
          surface: 'rgb(var(--destructive-surface-rgb) / <alpha-value>)',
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
