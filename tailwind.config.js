/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './game.html', './auth.html', './reports.html', './tickets.html', './admin.html', './src/**/*.{js,ts,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'sans-serif'],
      },
      colors: {
        obsidian: '#090b10',
        card: 'rgba(17, 22, 34, 0.85)',
        cardHover: 'rgba(24, 31, 48, 0.95)',
      },
    },
  },
  plugins: [],
};
