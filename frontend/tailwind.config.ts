import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg:           "var(--bg)",
        surface:      "var(--surface)",
        card:         "var(--card)",
        "card-hover": "var(--card-hover)",
        border:       "var(--border)",
        "border-hover":"var(--border-hover)",
        accent:       "var(--accent)",
        "accent-hover":"#2dd4bf",
        "accent-dim": "rgba(var(--accent-rgb), 0.05)",
        "accent-glow":"var(--accent-glow)",
        text:         "var(--text)",
        muted:        "var(--muted)",
        dim:          "var(--dim)",
        success:      "var(--success)",
        danger:       "var(--danger)",
        warning:      "var(--warning)",
        info:         "#3b82f6",
      },
      fontFamily: {
        head: ["Sora", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      animation: {
        "fade-up":    "fadeUp 0.5s ease forwards",
        "fade-in":    "fadeIn 0.3s ease forwards",
        "slide-in":   "slideIn 0.4s ease forwards",
        "pulse-slow": "pulse 3s ease-in-out infinite",
        "spin-slow":  "spin 8s linear infinite",
        "shimmer":    "shimmer 2s infinite linear",
        "float":      "float 6s ease-in-out infinite",
        "glow":       "glow 2s ease-in-out infinite",
        "scan-line":  "scanLine 2s linear infinite",
      },
      keyframes: {
        fadeUp: {
          "0%":   { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideIn: {
          "0%":   { opacity: "0", transform: "translateX(-16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":      { transform: "translateY(-8px)" },
        },
        glow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(99,102,241,0.2)" },
          "50%":      { boxShadow: "0 0 40px rgba(99,102,241,0.4)" },
        },
        scanLine: {
          "0%":   { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
      },
      backgroundImage: {
        "grid-pattern": 
          "linear-gradient(rgba(var(--accent-rgb), 0.04) 1px, transparent 1px)," +
          "linear-gradient(90deg, rgba(var(--accent-rgb), 0.04) 1px, transparent 1px)",
        "radial-glow":
          "radial-gradient(ellipse 80% 50% at 50% -10%," +
          "rgba(var(--accent-rgb), 0.12), transparent)",
        "shimmer-gradient":
          "linear-gradient(90deg, transparent 0%," +
          "rgba(var(--accent-rgb), 0.05) 50%, transparent 100%)",
      },
      backgroundSize: {
        "grid": "60px 60px",
      },
      boxShadow: {
        "accent":     "0 0 40px rgba(var(--accent-rgb), 0.25)",
        "accent-lg":  "0 0 80px rgba(var(--accent-rgb), 0.35)",
        "card":       "0 4px 24px rgba(0,0,0,0.4)",
        "card-hover": "0 8px 40px rgba(0,0,0,0.6)",
      },
    },
  },
  plugins: [],
} satisfies Config;
