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
        obsidian: '#080a0f',
        card: '#111622',
        cardHover: '#171e2f',
      },
    },
  },
  plugins: [],
};
