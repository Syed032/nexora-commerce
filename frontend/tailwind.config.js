/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        blush: "#f5dfdc",
        brandRed: "#ff4b4b",
        softBorder: "#ece8e7",
        textMuted: "#5d5d5d"
      },
      boxShadow: {
        floating: "0 18px 40px rgba(33, 33, 33, 0.08)",
        soft: "0 10px 30px rgba(15, 23, 42, 0.08)"
      },
      fontFamily: {
        sans: ["Inter", "Poppins", "Segoe UI", "system-ui", "sans-serif"]
      },
      animation: {
        float: "float 5s ease-in-out infinite"
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" }
        }
      }
    }
  },
  plugins: []
};
