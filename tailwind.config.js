/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        skyGame: '#BFE6F5',
        grass: { DEFAULT: '#7CB342', light: '#8BC34A', dark: '#558B2F' },
        tire: '#1A1A1A',
        accent: '#FFC107',
        paintPink: '#FF2D78',
        paintBlue: '#2D9CFF',
        paintGreen: '#2DFF7A',
      },
      fontFamily: {
        display: ['"Baloo 2"', '"Nunito"', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        game: '0 10px 30px rgba(0,0,0,.18)',
        tire: '0 6px 0 rgba(0,0,0,.25)',
      },
    },
  },
  plugins: [],
}
