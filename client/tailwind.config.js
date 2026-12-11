/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand palette (approved colour change)
        brand: {
          DEFAULT: '#C9192E', // Primary red: logo, buttons, highlights
          deep: '#A30F25', // Deep red: hover states, emphasis
        },
        surface: '#F5F5F5', // Light grey: page backgrounds, sections
        ink: '#222222', // Charcoal: headings, body text
        success: '#16A34A', // Green: stock available, success
      },
      fontFamily: {
        display: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: [
          '"Inter Variable"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgb(34 34 34 / 0.06), 0 1px 3px rgb(34 34 34 / 0.05)',
        lift: '0 6px 20px -6px rgb(34 34 34 / 0.18)',
        drawer: '-12px 0 40px -12px rgb(34 34 34 / 0.35)',
      },
      keyframes: {
        'drawer-in': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'badge-pop': {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.3)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'drawer-in': 'drawer-in 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        'fade-in': 'fade-in 200ms ease-out',
        'badge-pop': 'badge-pop 320ms ease-out',
      },
    },
  },
  plugins: [],
};
