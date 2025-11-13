module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"] ,
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        black: '#000000',
        nearblack: '#0b0b0b',
        white: '#ffffff',
        gray: {
          50: '#f9f9f9',
          100: '#f2f2f2',
          200: '#e5e5e5',
          300: '#d1d1d1',
          400: '#a8a8a8',
          500: '#7d7d7d',
          600: '#4a4a4a',
          700: '#2b2b2b',
        }
      },
      borderRadius: {
        '2xl': '1rem'
      }
    }
  },
  plugins: [],
}
