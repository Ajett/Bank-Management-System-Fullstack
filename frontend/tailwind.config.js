/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bank: {
          950: '#070d1f',
          900: '#0f172a',
          800: '#1e293b',
          700: '#1e3a8a',
          600: '#2563eb',
          500: '#3b82f6',
          accent: '#10b981'
        }
      }
    },
  },
  plugins: [],
}
