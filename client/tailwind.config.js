/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#FFFDF7',
          100: '#FBF6EA',
          200: '#F3EBD8',
          300: '#E7DBC0',
          400: '#D6C7A1',
        },
        ink: {
          DEFAULT: '#2C2416',
          soft: '#5C5345',
          muted: '#7A7060',
          faint: '#A49A88',
        },
        olive: {
          50: '#F2F5EF',
          100: '#E3E9DC',
          200: '#C6D2B7',
          500: '#5E7250',
          600: '#4A5D3A',
          700: '#3C4D30',
          800: '#2F3D26',
        },
        rust: {
          50: '#FDF3F0',
          100: '#F9E3DB',
          500: '#C96B4B',
          600: '#B85C38',
          700: '#96482B',
        },
        gold: {
          50: '#FFF9E8',
          100: '#F3E6BF',
          500: '#C9A227',
          600: '#A8871E',
        },
        danger: {
          50: '#FDF1EF',
          600: '#B54A3C',
          700: '#943B30',
        },
        success: {
          50: '#EFF5EF',
          600: '#4A7A52',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        body: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '4px 4px 0 0 #D6C7A1',
        cardHover: '6px 6px 0 0 #C6B48A',
        soft: '0 8px 24px -12px rgba(44,36,22,.18)',
      },
      borderRadius: {
        retro: '18px',
      },
      backgroundImage: {
        grain: 'radial-gradient(circle at 1px 1px, rgba(44,36,22,.06) 1px, transparent 0)',
      },
    },
  },
  plugins: [],
};
