/** @type {import('tailwindcss').Config} */
export default {
  // Scan all source files for class names so Tailwind can tree-shake unused styles
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],

  // Enable dark mode via a CSS class on <html> — gives us full control over theme switching
  darkMode: "class",

  theme: {
    extend: {
      // Study Environment custom palette — extend here as the design evolves
      colors: {
        "idea-bg":      "#0d0f1a",
        "idea-surface": "#161827",
        "idea-accent":  "#7c6af7",
        "idea-muted":   "#3b3d52",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
}


