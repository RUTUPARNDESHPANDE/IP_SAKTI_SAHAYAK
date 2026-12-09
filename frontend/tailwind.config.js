/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#FFFFFF',
          secondary: '#F7F9F6',
        },
        brand: {
          DEFAULT: '#64866B',
          hover: '#537259',
          dark: '#3F5644',
          light: '#E7F0E7',
          soft: '#F0F6F0',
          border: '#C8D9C8',
        },
        content: {
          primary: '#202820',
          secondary: '#737D73',
          muted: '#9AA39A',
        },
        line: {
          DEFAULT: '#E5EAE3',
          light: '#F0F4EE',
          dark: '#D0D8CE',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans',
          'Noto Sans Kannada',
          'Noto Sans Devanagari',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(32, 40, 32, 0.05), 0 1px 2px -1px rgba(32, 40, 32, 0.05)',
        'card': '0 2px 8px -2px rgba(32, 40, 32, 0.06), 0 1px 4px -1px rgba(32, 40, 32, 0.04)',
        'float': '0 8px 24px -4px rgba(32, 40, 32, 0.08), 0 2px 6px -1px rgba(32, 40, 32, 0.04)',
      },
    },
  },
  plugins: [],
}
