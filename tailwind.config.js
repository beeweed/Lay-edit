/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: {
          50: '#f8f9fc',
          100: '#f1f3f8',
          200: '#e2e6ef',
          300: '#cbd0df',
          400: '#a8aec6',
          500: '#8a91aa',
          600: '#6b728e',
          700: '#555b75',
          800: '#3a3f54',
          900: '#1e2132',
          950: '#121420',
        },
        accent: {
          50: '#eef2ff',
          100: '#dbe4ff',
          200: '#bccdff',
          300: '#8faaff',
          400: '#5c7cff',
          500: '#3b5cff',
          600: '#1a3af5',
          700: '#1229e0',
          800: '#1522b6',
          900: '#17228f',
          950: '#0f1457',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-in': 'slideIn 0.2s ease-out',
        'slide-up': 'slideUp 0.2s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-8px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
