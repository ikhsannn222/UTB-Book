/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './modules/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        utb: {
          cream: '#F7F5F0',
          teal: '#14534B',
          'teal-dark': '#0F3F39',
          'teal-light': '#E6F2F0',
          charcoal: '#1F2937',
          amber: '#F59E0B',
          terracotta: '#D94E28',
          royal: '#1D4ED8',
          plum: '#9D4EDD',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
