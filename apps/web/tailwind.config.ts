import type { Config } from "tailwindcss";

// Palette lifted directly from the original app's CSS custom properties so
// the migrated UI is visually identical to what users already know.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0d2f4a",
        "navy-light": "#134264",
        "navy-hover": "#0E65A7",
        "navy-border": "#1d4d70",
        // Brand blue #0E65A7 — official Invergis Technologies color, matching
        // the logo. Shades derived from it for hover, soft backgrounds, etc.
        blue: {
          DEFAULT: "#0E65A7",
          dark: "#0b5189",
          soft: "#e7f1f9",
          bright: "#3d92d4",
          chart: "#0E65A7",
          pale: "#a9cde8",
        },
        ink: "#172033",
        muted: "#687487",
        line: "#e4e8ef",
        bg: "#f5f7fb",
        good: { DEFAULT: "#138a5b", bg: "#e8f8f1", chart: "#26a774" },
        bad: { DEFAULT: "#d13d4e", bg: "#fff0f1" },
        warn: { DEFAULT: "#a96808", bg: "#fff7dd" },
        expense: "#f0a94e",
        "sidebar-text": "#c7d3e2",
        "sidebar-muted": "#9fb1c8",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      fontSize: {
        base: ["14px", "1.45"],
      },
    },
  },
  plugins: [],
};
export default config;
