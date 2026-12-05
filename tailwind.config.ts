import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#F6F5F1",
        "surface-elevated": "#FFFFFF",
        "surface-sunken": "#EDEBE5",
        "border-subtle": "#E2DFD7",
        "border-strong": "#C9C5BA",
        ink: { DEFAULT: "#16171B", muted: "#5D5F66", faint: "#8C8E94" },
        "accent-primary": { DEFAULT: "#4B2FE0", hover: "#3D22C9", soft: "#ECE8FF", ink: "#2A1890" },
        status: {
          confirmed: "#0F7A4A",
          "confirmed-bg": "#DDF4E7",
          pending: "#9A5B00",
          "pending-bg": "#FFF0CC",
          expired: "#5D5F66",
          "expired-bg": "#ECECEA",
          cancelled: "#B42318",
          "cancelled-bg": "#FDE4E1",
        },
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
      },
      borderRadius: { xl: "14px", "2xl": "20px" },
      boxShadow: {
        card: "0 1px 0 rgba(22,23,27,0.04), 0 1px 3px rgba(22,23,27,0.06)",
        lift: "0 8px 24px -8px rgba(22,23,27,0.18)",
      },
      transitionTimingFunction: { out: "cubic-bezier(0.16, 1, 0.3, 1)" },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: { shimmer: "shimmer 1.4s infinite" },
    },
  },
  plugins: [],
};
export default config;
