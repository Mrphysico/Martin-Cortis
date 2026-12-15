/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        newsprint: "#FFFFFF",
        newsprintWarm: "#F8F8F7",
        newsprintDeep: "#EFECE6",
        ink: "#1D1D1D",
        inkMuted: "#555555",
        ruleLine: "#E5E5E5",
        rust: "#B84A1A",
        rustHover: "#9A3B12"
      },
      fontFamily: {
        serif: ['"Playfair Display"', '"Cormorant Garamond"', "Georgia", "serif"],
        crest: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"Inter"', "-apple-system", "BlinkMacSystemFont", "sans-serif"]
      }
    }
  },
  plugins: []
};
