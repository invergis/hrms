import type { Config } from "tailwindcss";

// Bright, cool-neutral enterprise theme: white content on a soft app
// background, blue-gray dividers, restrained Invergis blue accents.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Primary Invergis blue and its interaction states.
        blue: {
          DEFAULT: "#176FB1",
          dark: "#125B92", // primary hover
          soft: "#E8F2FE", // hover / selected surface
          bright: "#3d92d4",
          chart: "#176FB1",
          pale: "#a9cde8",
        },
        link: "#146EB1",
        ink: "#16233A", // main text
        nav: "#52637A", // standard navigation text
        muted: "#718198", // secondary text
        label: "#72829A", // muted label text
        line: "#DCE5F0", // borders and dividers
        bg: "#FFFFFF", // page background
        surface: "#F1F5F9", // subtle alternate surface
        sidebar: "#F8FAFD",
        "btn-line": "#D4DFEC", // secondary button border
        good: { DEFAULT: "#198766", bg: "#EFF8F4", chart: "#26a774" },
        bad: { DEFAULT: "#D13F4E", bg: "#FFF1F3" },
        warn: { DEFAULT: "#C67A0D", bg: "#FFF6E8" },
        expense: "#f0a94e",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "ui-sans-serif", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      fontSize: {
        base: ["14px", "1.45"],
      },
    },
  },
  plugins: [],
};
export default config;
