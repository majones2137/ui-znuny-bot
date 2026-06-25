/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          900: '#0f1117',
          800: '#171c27',
          700: '#1e2535',
          600: '#252d40'
        }
      }
    }
  },
  plugins: []
};
