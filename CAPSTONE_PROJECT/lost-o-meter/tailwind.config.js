/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          900: "#17332B",
          800: "#1F4A3C",
          700: "#2E7D5B",
          600: "#3D5A50",
          500: "#4D5F58",
          400: "#587068",
          300: "#8FB9A8",
          200: "#ADC9BD",
          100: "#C9D8D1",
          50: "#EDF3F0",
        },
        lost: {
          DEFAULT: "#E4572E",
          hover: "#C84720",
          dark: "#B5401D",
          darker: "#963414",
          light: "#FDF2EF",
        },
        amber: {
          accent: "#F2A93B",
          dark: "#8A5A08",
        },
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        rise: {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-subtle": {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.02)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 200ms ease-out",
        rise: "rise 250ms ease-out",
        "pulse-subtle": "pulse-subtle 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
}
