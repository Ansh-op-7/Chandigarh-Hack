/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#080c14",
          card: "#0f1626",
          border: "#1f293d",
          accent: "#00d2ff",
          text: "#f8fafc",
          muted: "#94a3b8",
          warning: "#f59e0b",
          danger: "#ef4444",
          success: "#10b981",
        }
      },
      fontFamily: {
        mono: ["Consolas", "Courier New", "monospace"],
      }
    },
  },
  plugins: [],
}
