/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Primary palette driven by CSS custom properties — swaps at runtime per scheme theme.
        primary: {
          50:  'var(--c-50)',
          100: 'var(--c-100)',
          200: 'var(--c-200)',
          300: 'var(--c-300)',
          400: 'var(--c-400)',
          500: 'var(--c-500)',
          600: 'var(--c-600)',
          700: 'var(--c-700)',
          800: 'var(--c-800)',
          900: 'var(--c-900)',
        },
      },
    },
  },
  plugins: [],
}
