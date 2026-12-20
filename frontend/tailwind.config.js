/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        utb: {
          cream: '#F7F5F0',
          'cream-dark': '#EFECE4',
          white: '#FFFFFF',
          teal: '#14534B',
          'teal-dark': '#0F3F39',
          'teal-soft': '#E7F2F0',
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
      boxShadow: {
        editorial: '0 20px 50px -15px rgba(20, 83, 75, 0.12)',
        book: '0 22px 38px -12px rgba(31, 41, 55, 0.28), 0 8px 16px -8px rgba(31, 41, 55, 0.14)',
        soft: '0 8px 30px rgba(31, 41, 55, 0.05)',
      },
    },
  },
  plugins: [],
};
