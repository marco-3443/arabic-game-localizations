/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'sans-serif'],
      },
      colors: {
        obsidian: '#0b0f19',
        card: '#131a2a',
        cardHover: '#192237',
      },
    },
  },
  plugins: [],
};
