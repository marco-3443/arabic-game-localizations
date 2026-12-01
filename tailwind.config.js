/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './game.html',
    './auth.html',
    './reports.html',
    './tickets.html',
    './admin.html',
    './src/**/*.{js,ts,html}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'sans-serif'],
      },
      colors: {
        obsidian: '#050811',
        navyDeep: '#0c1322',
        card: '#0f172a',
        cardHover: '#162038',
      },
    },
  },
  plugins: [],
};
