/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'rgb(var(--color-primary))',
          hover: 'rgb(var(--color-primary-hover))',
          soft: 'rgb(var(--color-primary-soft))',
        },
        bg: 'rgb(var(--color-bg))',
        card: 'rgb(var(--color-card))',
        surface: 'rgb(var(--color-surface))',
        text: {
          DEFAULT: 'rgb(var(--color-text))',
          muted: 'rgb(var(--color-muted))',
        },
        border: 'rgb(var(--color-border))',
      },
      fontFamily: {
        sans: ['Manrope', 'Plus Jakarta Sans', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: 'var(--radius)',
      },
      spacing: {
        section: 'var(--gap-section)',
        grid: 'var(--gap-grid)',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
      },
    },
  },
  plugins: [],
}
