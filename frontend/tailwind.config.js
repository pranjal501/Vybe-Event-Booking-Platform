/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        vybe: {
          bg: '#101114',
          surface: '#181A20',
          card: '#20232B',
          lime: '#D6FF62',
          lavender: '#B9A5FF',
          text: '#F5F5F2',
          muted: '#A4A6AE',
          border: 'rgba(255, 255, 255, 0.09)',
        },
      },
      fontFamily: {
        display: ['Manrope', 'sans-serif'],
        sans: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 16px 40px -18px rgba(0, 0, 0, 0.65)',
        elevated: '0 24px 60px -20px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};
