/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'kg-red': '#FF6B6B',
        'kg-blue': '#4ECDC4',
        'kg-green': '#95E879',
        'kg-yellow': '#FFE66D',
        'kg-purple': '#A66CFF',
        'kg-orange': '#FFB347',
        'kg-pink': '#FFB8D0',
        'kg-gray': '#B8B8B8',
      },
      boxShadow: {
        'floating': '0 8px 32px rgba(0, 0, 0, 0.12)',
        'floating-hover': '0 12px 48px rgba(0, 0, 0, 0.18)',
      }
    },
  },
  plugins: [],
}
