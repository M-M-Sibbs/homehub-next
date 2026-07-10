/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#E8484F',
        'primary-dark': '#C73037',
        'primary-light': '#FCE9EA',
        terracotta: '#B86B3D',
        'terracotta-light': '#F5E8DD',
        verified: '#00824B',
        'verified-light': '#E2F3EA',
        ink: '#222222',
        'ink-soft': '#717171',
        'bg-soft': '#F7F7F5',
        line: '#DDDDDD',
        star: '#FFB400',
      },
      fontFamily: {
        display: ['var(--font-poppins)', 'sans-serif'],
        body: ['var(--font-inter)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
