import { useEffect, useRef } from "react";

interface ShieldLoaderProps {
  /** Size in px — maps to both width and height */
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  /** Optional className wrapper override */
  className?: string;
  /** Override the label shown below the shield */
  label?: string;
  /** Show a text label below the shield */
  showLabel?: boolean;
}

const SIZES = {
  xs: 20,
  sm: 28,
  md: 40,
  lg: 64,
  xl: 96,
};

/**
 * ShieldLoader — replaces all circular spinners.
 * Automatically adapts to dark/light theme via CSS variables.
 * - Dark theme : animated red plasma glow, dark shield body
 * - Light theme: animated red glow, white/light shield body
 */
export default function ShieldLoader({
  size = "md",
  className = "",
  label,
  showLabel = false,
}: ShieldLoaderProps) {
  const px = SIZES[size];
  const id = useRef(`sl-${Math.random().toString(36).slice(2, 8)}`).current;

  return (
    <span
      className={`inline-flex flex-col items-center justify-center gap-2 ${className}`}
      role="status"
      aria-label="Loading…"
    >
      <span
        style={{ width: px, height: px }}
        className="relative inline-block flex-shrink-0"
      >
        {/* Outer red glow ring */}
        <span
          className="shield-glow-ring absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(220,38,38,0.35) 0%, transparent 70%)",
            animation: "shield-pulse 2s ease-in-out infinite",
          }}
        />

        {/* SVG Shield */}
        <svg
          viewBox="0 0 100 115"
          xmlns="http://www.w3.org/2000/svg"
          width={px}
          height={px}
          style={{ position: "relative", zIndex: 1, overflow: "visible" }}
        >
          <defs>
            {/* Dark theme gradient — deep black + red plasma */}
            <linearGradient id={`${id}-dark-body`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1a0000" />
              <stop offset="40%" stopColor="#0d0d0d" />
              <stop offset="100%" stopColor="#1a0000" />
            </linearGradient>

            {/* Light theme gradient — white + soft red */}
            <linearGradient id={`${id}-light-body`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#f9f9f9" />
              <stop offset="100%" stopColor="#fff0f0" />
            </linearGradient>

            {/* Red energy gradient for the animated core */}
            <radialGradient id={`${id}-red-core`} cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="#ff2222" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#dc2626" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#991b1b" stopOpacity="0" />
            </radialGradient>

            {/* Shield edge glow filter */}
            <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
              <feColorMatrix in="blur" type="matrix"
                values="2 0 0 0 0.8  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="redGlow"
              />
              <feMerge>
                <feMergeNode in="redGlow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Shimmer clip path */}
            <clipPath id={`${id}-clip`}>
              <path d="M50 4 L88 18 L88 52 Q88 82 50 100 Q12 82 12 52 L12 18 Z" />
            </clipPath>
          </defs>

          {/* ─── DROP SHADOW ─── */}
          <ellipse cx="50" cy="110" rx="24" ry="5"
            fill="rgba(220,38,38,0.18)"
            style={{ animation: "shield-shadow 2s ease-in-out infinite" }}
          />

          {/* ─── SHIELD BODY (dark theme) ─── */}
          <path
            className="shield-body-dark"
            d="M50 4 L88 18 L88 52 Q88 82 50 100 Q12 82 12 52 L12 18 Z"
            fill={`url(#${id}-dark-body)`}
            filter={`url(#${id}-glow)`}
            style={{ animation: "shield-float 2s ease-in-out infinite" }}
          />

          {/* ─── SHIELD BODY (light theme) ─── */}
          <path
            className="shield-body-light"
            d="M50 4 L88 18 L88 52 Q88 82 50 100 Q12 82 12 52 L12 18 Z"
            fill={`url(#${id}-light-body)`}
            filter={`url(#${id}-glow)`}
            style={{ animation: "shield-float 2s ease-in-out infinite" }}
          />

          {/* ─── RED PLASMA CORE (energy pulse inside) ─── */}
          <ellipse
            cx="50" cy="50"
            rx="26" ry="30"
            fill={`url(#${id}-red-core)`}
            clipPath={`url(#${id}-clip)`}
            style={{ animation: "shield-core 2s ease-in-out infinite" }}
          />

          {/* ─── SHIELD BORDER ─── */}
          {/* Dark border */}
          <path
            className="shield-border-dark"
            d="M50 4 L88 18 L88 52 Q88 82 50 100 Q12 82 12 52 L12 18 Z"
            fill="none"
            stroke="rgba(220,38,38,0.85)"
            strokeWidth="2.5"
            style={{ animation: "shield-border 2s ease-in-out infinite" }}
          />
          {/* Light border */}
          <path
            className="shield-border-light"
            d="M50 4 L88 18 L88 52 Q88 82 50 100 Q12 82 12 52 L12 18 Z"
            fill="none"
            stroke="rgba(185,28,28,0.65)"
            strokeWidth="2"
            style={{ animation: "shield-border 2s ease-in-out infinite" }}
          />

          {/* ─── INNER HIGHLIGHT SHEEN ─── */}
          <rect
            x="0" y="0" width="200" height="200"
            fill="rgba(255,255,255,0.07)"
            clipPath={`url(#${id}-clip)`}
            style={{ animation: "shield-sheen 2.4s ease-in-out infinite", transformOrigin: "50% 50%" }}
          />

          {/* ─── CENTER SHIELD EMBLEM ─── */}
          {/* Outer emblem ring */}
          <circle cx="50" cy="54" r="16"
            fill="none"
            stroke="rgba(220,38,38,0.5)"
            strokeWidth="1"
          />
          {/* Lock / emblem icon */}
          <path
            d="M44 54 L44 62 L56 62 L56 54 L54 54 L54 50 Q54 46 50 46 Q46 46 46 50 L46 54 Z"
            className="shield-icon-dark"
            style={{ animation: "shield-icon 2s ease-in-out infinite" }}
          />
          <path
            d="M44 54 L44 62 L56 62 L56 54 L54 54 L54 50 Q54 46 50 46 Q46 46 46 50 L46 54 Z"
            className="shield-icon-light"
            style={{ animation: "shield-icon 2s ease-in-out infinite" }}
          />
          {/* Key hole */}
          <circle cx="50" cy="56" r="2.5" fill="rgba(220,38,38,0.9)" />
          <rect x="49" y="57" width="2" height="3.5" rx="1" fill="rgba(220,38,38,0.9)" />

          {/* ─── SCAN LINE effect (moves top→bottom) ─── */}
          <rect
            x="12" y="0" width="76" height="2"
            fill="rgba(220,38,38,0.6)"
            clipPath={`url(#${id}-clip)`}
            style={{ animation: "shield-scan 1.8s linear infinite" }}
          />

          {/* ─── TOP HIGHLIGHT ─── */}
          <path
            d="M30 20 Q50 13 70 20"
            fill="none"
            stroke="rgba(255,255,255,0.25)"
            strokeWidth="2"
            strokeLinecap="round"
            clipPath={`url(#${id}-clip)`}
          />
        </svg>
      </span>

      {showLabel && (
        <span className="text-[10px] font-mono tracking-widest text-muted uppercase opacity-80 shield-label">
          {label || "Loading…"}
        </span>
      )}

      {/* Keyframe styles injected once */}
      <style>{`
        @keyframes shield-float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-4px); }
        }
        @keyframes shield-pulse {
          0%, 100% { opacity: 0.5; transform: scale(0.9); }
          50%       { opacity: 1;   transform: scale(1.15); }
        }
        @keyframes shield-core {
          0%, 100% { opacity: 0.4; rx: 22; ry: 26; }
          50%       { opacity: 0.9; rx: 28; ry: 32; }
        }
        @keyframes shield-border {
          0%, 100% { stroke-opacity: 0.6; }
          50%       { stroke-opacity: 1;   filter: drop-shadow(0 0 6px #dc2626); }
        }
        @keyframes shield-shadow {
          0%, 100% { opacity: 0.4; transform: scaleX(0.85); }
          50%       { opacity: 0.7; transform: scaleX(1.05); }
        }
        @keyframes shield-sheen {
          0%   { transform: translateX(-120%) skewX(-20deg); opacity: 0; }
          30%  { opacity: 1; }
          60%  { transform: translateX(120%)  skewX(-20deg); opacity: 0; }
          100% { transform: translateX(120%)  skewX(-20deg); opacity: 0; }
        }
        @keyframes shield-scan {
          0%   { transform: translateY(10px);  opacity: 0; }
          10%  { opacity: 0.8; }
          80%  { opacity: 0.5; }
          100% { transform: translateY(85px); opacity: 0; }
        }
        @keyframes shield-icon {
          0%, 100% { opacity: 0.7; }
          50%       { opacity: 1; filter: drop-shadow(0 0 4px #dc2626); }
        }

        /* ─── Theme-aware visibility ─── */
        /* Dark theme (default) */
        .shield-body-dark  { display: block; }
        .shield-body-light { display: none; }
        .shield-border-dark  { display: block; }
        .shield-border-light { display: none; }
        .shield-icon-dark  { fill: rgba(220,38,38,0.85); display: block; }
        .shield-icon-light { display: none; }

        /* Light theme override */
        [data-theme="light"] .shield-body-dark  { display: none; }
        [data-theme="light"] .shield-body-light { display: block; }
        [data-theme="light"] .shield-border-dark  { display: none; }
        [data-theme="light"] .shield-border-light { display: block; }
        [data-theme="light"] .shield-icon-dark  { display: none; }
        [data-theme="light"] .shield-icon-light {
          fill: rgba(185,28,28,0.9);
          display: block;
        }
        [data-theme="light"] .shield-label { color: #374151; }
      `}</style>
    </span>
  );
}
