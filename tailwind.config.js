/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        baloo: ['var(--font-baloo)', 'Baloo 2', 'sans-serif'],
        poppins: ['var(--font-poppins)', 'Poppins', 'sans-serif'],
      },
      colors: {
        blendu: {
          berry: '#C2B0DC',
          kiwi: '#B4D58A',
          banana: '#F7D54A',
          strawberry: '#FF7A90',
          dark: '#2B2233',
          ink: '#3B2F4A',
          warm: '#FFFCF6',
          cream: '#FFF7EC',
          accent: '#FF4E74'
        }
      }
    },
  },
  plugins: [],
};
