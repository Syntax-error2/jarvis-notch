/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Cascadia Code', 'Consolas', 'monospace'],
      },
      animation: {
        'orb-float': 'orbFloat 3.6s ease-in-out infinite',
        'orb-pulse': 'orbPulse 2s ease-in-out infinite',
        'eq-1': 'eqBar 0.9s ease-in-out infinite',
        'eq-2': 'eqBar 0.7s ease-in-out 0.2s infinite',
        'eq-3': 'eqBar 1.1s ease-in-out 0.1s infinite',
      },
      keyframes: {
        orbFloat: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-2.5px)' },
        },
        orbPulse: {
          '0%, 100%': { opacity: '0.55', transform: 'scale(1)' },
          '50%': { opacity: '0.95', transform: 'scale(1.06)' },
        },
        eqBar: {
          '0%, 100%': { height: '4px' },
          '50%': { height: '12px' },
        },
      },
    },
  },
  plugins: [],
};
