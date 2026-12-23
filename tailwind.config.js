/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        surface: {
          DEFAULT: 'var(--surface)',
          secondary: 'var(--surface-secondary)',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar)',
          foreground: 'var(--sidebar-foreground)',
          active: 'var(--sidebar-active)',
          border: 'var(--sidebar-border)',
          muted: 'var(--sidebar-muted)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
        },
        status: {
          new: '#3979BF',
          scheduled: '#5576B8',
          assigned: '#8069B6',
          enroute: '#267C9E',
          inspection: '#B48030',
          approval: '#B97C24',
          parts: '#C1743B',
          progress: '#0A879A',
          completed: '#20814F',
          amc: '#218B72',
          renewal: '#B78327',
          expired: '#C54A4A',
          cancelled: '#929CA4',
        },
      },
      borderRadius: {
        lg: '12px',
        md: '10px',
        sm: '6px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(20, 43, 64, 0.06), 0 1px 2px rgba(20, 43, 64, 0.04)',
        elevated: '0 10px 25px -5px rgba(20, 43, 64, 0.1), 0 4px 10px -6px rgba(20, 43, 64, 0.06)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
