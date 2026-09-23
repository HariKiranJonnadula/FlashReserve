/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        dark: {
          950: '#04060A',
          900: '#080B10',
          850: '#0B0F17',
          800: '#0E131F',
          700: '#161D2F',
          600: '#222C44',
          500: '#323E5E',
        },
        brand: {
          50: '#F0F7FF',
          100: '#E0EFFF',
          400: '#38BDF8',
          500: '#0284C7',
          600: '#0369A1',
          glow: '#00F2FE',
        },
        seat: {
          available: '#10B981',
          heldSelf: '#F59E0B',
          heldOther: '#EF4444',
          booked: '#475569',
          selected: '#06B6D4',
        },
      },
      boxShadow: {
        'glow-brand': '0 0 30px -5px rgba(56, 189, 248, 0.45)',
        'glow-emerald': '0 0 25px -3px rgba(16, 185, 129, 0.4)',
        'glow-amber': '0 0 25px -3px rgba(245, 158, 11, 0.45)',
        'glow-rose': '0 0 25px -3px rgba(239, 68, 68, 0.45)',
        'glow-cyan': '0 0 25px -3px rgba(6, 182, 212, 0.5)',
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flash-scan': 'flashScan 3s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.7', transform: 'scale(1.03)' },
        },
        flashScan: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
    },
  },
  plugins: [],
};
