/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './*.html',
    './src/**/*.js',
  ],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
