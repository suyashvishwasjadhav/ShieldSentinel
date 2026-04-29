import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import { useGoogleLogin } from "@react-oauth/google";
import { gsap } from "gsap";
import { Shield, Eye, EyeOff, Mail, Lock, AlertCircle, ArrowRight, WifiOff } from "lucide-react";
import { authApi } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import toast from "react-hot-toast";
import { clsx } from "clsx";

/* ─────────────────────────────────────────────
   Google SVG icon
───────────────────────────────────────────── */
const GOOGLE_ICON = (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
    <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
  </svg>
);

/* ─────────────────────────────────────────────
   Animated Security SVG — the star of the show
───────────────────────────────────────────── */
function SecurityOrb() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const ctx = gsap.context(() => {
      /* Outer orbit ring — slow rotate */
      gsap.to(".orbit-outer", { rotation: 360, duration: 28, repeat: -1, ease: "none", transformOrigin: "300px 300px" });
      /* Inner orbit ring — opposite direction */
      gsap.to(".orbit-inner", { rotation: -360, duration: 18, repeat: -1, ease: "none", transformOrigin: "300px 300px" });
      /* Middle orbit */
      gsap.to(".orbit-mid", { rotation: 360, duration: 22, repeat: -1, ease: "none", transformOrigin: "300px 300px" });

      /* Shield core pulse */
      gsap.to(".shield-core", {
        filter: "drop-shadow(0 0 30px rgba(99,217,255,0.9)) drop-shadow(0 0 60px rgba(99,217,255,0.4))",
        scale: 1.04,
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "300px 300px",
      });

      /* Radar ping */
      gsap.to(".radar-ring-1", { scale: 2.6, opacity: 0, duration: 2.5, repeat: -1, ease: "power2.out", transformOrigin: "300px 300px", delay: 0 });
      gsap.to(".radar-ring-2", { scale: 2.6, opacity: 0, duration: 2.5, repeat: -1, ease: "power2.out", transformOrigin: "300px 300px", delay: 0.8 });
      gsap.to(".radar-ring-3", { scale: 2.6, opacity: 0, duration: 2.5, repeat: -1, ease: "power2.out", transformOrigin: "300px 300px", delay: 1.6 });

      /* Data nodes flicker */
      const nodes = gsap.utils.toArray<Element>(".data-node");
      nodes.forEach((node, i) => {
        gsap.to(node, {
          opacity: gsap.utils.random(0.3, 1),
          scale: gsap.utils.random(0.8, 1.3),
          duration: gsap.utils.random(0.8, 1.8),
          repeat: -1,
          yoyo: true,
          delay: i * 0.25,
          ease: "sine.inOut",
          transformOrigin: "center center",
        });
      });

      /* Circuit trace draw-on */
      const traces = gsap.utils.toArray<SVGPathElement>(".circuit-trace");
      traces.forEach((t) => {
        const len = t.getTotalLength?.() ?? 200;
        gsap.set(t, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(t, { strokeDashoffset: 0, duration: gsap.utils.random(2, 4), delay: gsap.utils.random(0, 1.5), ease: "power2.inOut" });
      });

      /* Floating hex cards bob */
      gsap.to(".hex-card-1", { y: -12, duration: 3, repeat: -1, yoyo: true, ease: "sine.inOut" });
      gsap.to(".hex-card-2", { y: 10, duration: 3.5, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 0.6 });
      gsap.to(".hex-card-3", { y: -8, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 1.1 });

      /* Particle stream along top orbit path */
      gsap.to(".stream-dot-1", { motionPath: { path: "#orbit-path-outer", align: "#orbit-path-outer", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 14, repeat: -1, ease: "none" });
      gsap.to(".stream-dot-2", { motionPath: { path: "#orbit-path-outer", align: "#orbit-path-outer", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 14, repeat: -1, ease: "none", delay: -7 });
      gsap.to(".stream-dot-3", { motionPath: { path: "#orbit-path-inner", align: "#orbit-path-inner", alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 9, repeat: -1, ease: "none" });

      /* Big entrance */
      gsap.from(svgRef.current, { scale: 0.6, opacity: 0, duration: 1.2, ease: "back.out(1.4)", delay: 0.3 });
    }, svgRef);
    return () => ctx.revert();
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 600"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[520px]"
      style={{ overflow: "visible" }}
    >
      <defs>
        {/* Glows */}
        <filter id="glow-accent" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-strong" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="14" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="glow-soft">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>

        {/* Gradients */}
        <radialGradient id="bg-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--surface)" />
          <stop offset="100%" stopColor="var(--bg)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shield-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
          <stop offset="50%" stopColor="var(--accent-secondary)" stopOpacity="0.15" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="shield-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-secondary)" />
        </linearGradient>
        <linearGradient id="trace-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0" />
          <stop offset="50%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hex-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--card)" />
          <stop offset="100%" stopColor="var(--surface)" />
        </linearGradient>

        {/* Clip for hex cards */}
        <clipPath id="hex-clip">
          <polygon points="0,10 17,0 34,10 34,30 17,40 0,30" />
        </clipPath>
      </defs>

      {/* Background radial */}
      <circle cx="300" cy="300" r="280" fill="url(#bg-grad)" />

      {/* Hex grid pattern (subtle) */}
      {[...Array(8)].map((_, row) =>
        [...Array(8)].map((_, col) => {
          const x = 60 + col * 70 + (row % 2) * 35;
          const y = 60 + row * 60;
          return (
            <polygon
              key={`${row}-${col}`}
              points={`${x},${y-18} ${x+15},${y-9} ${x+15},${y+9} ${x},${y+18} ${x-15},${y+9} ${x-15},${y-9}`}
              fill="none"
              stroke="var(--accent)"
              strokeOpacity="0.04"
              strokeWidth="1"
            />
          );
        })
      )}

      {/* ── Radar rings ── */}
      <circle className="radar-ring-1" cx="300" cy="300" r="72" fill="none" stroke="var(--accent)" strokeWidth="2" opacity="0.6" />
      <circle className="radar-ring-2" cx="300" cy="300" r="72" fill="none" stroke="var(--accent)" strokeWidth="1.5" opacity="0.4" />
      <circle className="radar-ring-3" cx="300" cy="300" r="72" fill="none" stroke="var(--accent-secondary)" strokeWidth="1" opacity="0.3" />

      {/* ── Orbit path definitions (invisible, used for motion) ── */}
      <path id="orbit-path-outer" d="M300,100 A200,200 0 1,1 299.9,100" fill="none" stroke="none" />
      <path id="orbit-path-inner" d="M300,168 A132,132 0 1,1 299.9,168" fill="none" stroke="none" />

      {/* ── Outer orbit ring ── */}
      <g className="orbit-outer">
        <circle cx="300" cy="300" r="200" fill="none" stroke="var(--accent)" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="4 10" />
        {/* Outer ring accent dots */}
        {[0, 60, 120, 180, 240, 300].map((angle, i) => {
          const rad = (angle * Math.PI) / 180;
          const x = 300 + 200 * Math.cos(rad);
          const y = 300 + 200 * Math.sin(rad);
          return (
            <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 4 : 2.5}
              fill={i % 2 === 0 ? "var(--accent)" : "var(--accent-secondary)"}
              filter="url(#glow-soft)" opacity="0.9" />
          );
        })}
      </g>

      {/* ── Mid orbit ring ── */}
      <g className="orbit-mid">
        <circle cx="300" cy="300" r="162" fill="none" stroke="var(--accent-secondary)" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="2 14" />
        {[30, 150, 270].map((angle, i) => {
          const rad = (angle * Math.PI) / 180;
          const x = 300 + 162 * Math.cos(rad);
          const y = 300 + 162 * Math.sin(rad);
          return <circle key={i} cx={x} cy={y} r="3" fill="var(--accent-secondary)" opacity="0.8" filter="url(#glow-soft)" />;
        })}
      </g>

      {/* ── Inner orbit ring ── */}
      <g className="orbit-inner">
        <circle cx="300" cy="300" r="132" fill="none" stroke="var(--accent)" strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="6 8" />
        {[45, 135, 225, 315].map((angle, i) => {
          const rad = (angle * Math.PI) / 180;
          const x = 300 + 132 * Math.cos(rad);
          const y = 300 + 132 * Math.sin(rad);
          return <circle key={i} cx={x} cy={y} r="5" fill="none" stroke="var(--accent)" strokeWidth="1.5" opacity="0.9" />;
        })}
      </g>

      {/* ── Circuit traces ── */}
      <path className="circuit-trace" d="M300,168 L300,100 L370,70 L440,100" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.6" />
      <path className="circuit-trace" d="M300,432 L300,500 L220,530 L150,500" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.6" />
      <path className="circuit-trace" d="M168,300 L100,300 L70,230 L100,160" fill="none" stroke="var(--accent-secondary)" strokeWidth="1.5" strokeOpacity="0.6" />
      <path className="circuit-trace" d="M432,300 L500,300 L530,370 L500,440" fill="none" stroke="var(--accent-secondary)" strokeWidth="1.5" strokeOpacity="0.6" />
      {/* Corner trace accents */}
      <path className="circuit-trace" d="M370,70 L420,42" fill="none" stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" />
      <path className="circuit-trace" d="M440,100 L460,80" fill="none" stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" />
      <path className="circuit-trace" d="M150,500 L110,520" fill="none" stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" />

      {/* ── Data nodes on traces ── */}
      {[
        { cx: 370, cy: 70 }, { cx: 440, cy: 100 }, { cx: 300, cy: 100 },
        { cx: 220, cy: 530 }, { cx: 150, cy: 500 }, { cx: 300, cy: 500 },
        { cx: 70, cy: 230 }, { cx: 100, cy: 160 }, { cx: 100, cy: 300 },
        { cx: 530, cy: 370 }, { cx: 500, cy: 440 }, { cx: 500, cy: 300 },
      ].map((pt, i) => (
        <g key={i} className="data-node">
          <circle cx={pt.cx} cy={pt.cy} r="5" fill="var(--bg)" stroke="var(--accent)" strokeWidth="1.5" strokeOpacity="0.8" />
          <circle cx={pt.cx} cy={pt.cy} r="2" fill="var(--accent)" opacity="0.9" />
        </g>
      ))}

      {/* ── Stream dots (motion path) ── */}
      <circle className="stream-dot-1" r="5" fill="var(--accent)" filter="url(#glow-soft)" />
      <circle className="stream-dot-2" r="3.5" fill="var(--accent-secondary)" filter="url(#glow-soft)" />
      <circle className="stream-dot-3" r="4" fill="var(--accent)" filter="url(#glow-soft)" opacity="0.8" />

      {/* ── Central shield body ── */}
      <g className="shield-core" filter="url(#glow-strong)">
        {/* Outer shield */}
        <path
          d="M300,230 L360,252 L360,300 Q360,340 300,365 Q240,340 240,300 L240,252 Z"
          fill="url(#shield-grad)"
          stroke="url(#shield-stroke)"
          strokeWidth="2"
        />
        {/* Inner shield highlight */}
        <path
          d="M300,244 L348,262 L348,300 Q348,333 300,354 Q252,333 252,300 L252,262 Z"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1"
          strokeOpacity="0.3"
        />
        {/* Lock icon inside shield */}
        <rect x="289" y="295" width="22" height="17" rx="3" fill="none" stroke="var(--accent)" strokeWidth="2" strokeOpacity="0.9" />
        <path d="M293,295 Q293,284 300,284 Q307,284 307,295" fill="none" stroke="var(--accent)" strokeWidth="2" strokeOpacity="0.9" />
        <circle cx="300" cy="304" r="2.5" fill="var(--accent)" opacity="0.9" />

        {/* Center glow */}
        <circle cx="300" cy="300" r="72" fill="none" stroke="var(--accent)" strokeOpacity="0.08" strokeWidth="28" />
        <circle cx="300" cy="300" r="72" fill="none" stroke="var(--accent)" strokeOpacity="0.15" strokeWidth="1" />
      </g>

      {/* ── Floating metric cards ── */}
      {/* Card 1 — top right */}
      <g className="hex-card-1" transform="translate(430, 155)">
        <rect x="0" y="0" width="110" height="52" rx="10" fill="url(#hex-grad-1)" stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.4" />
        <rect x="0" y="0" width="110" height="52" rx="10" fill="none" stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.1" />
        <circle cx="16" cy="16" r="5" fill="var(--success)" opacity="0.9" filter="url(#glow-soft)" />
        <text x="28" y="20" fill="var(--accent)" fontSize="9" fontFamily="monospace" opacity="0.8">THREATS BLOCKED</text>
        <text x="10" y="40" fill="var(--text)" fontSize="18" fontFamily="monospace" fontWeight="bold">2,847</text>
      </g>

      {/* Card 2 — bottom left */}
      <g className="hex-card-2" transform="translate(72, 355)">
        <rect x="0" y="0" width="110" height="52" rx="10" fill="url(#hex-grad-1)" stroke="var(--accent-secondary)" strokeWidth="1" strokeOpacity="0.5" />
        <circle cx="16" cy="16" r="5" fill="var(--accent-secondary)" opacity="0.9" filter="url(#glow-soft)" />
        <text x="28" y="20" fill="var(--accent-secondary)" fontSize="9" fontFamily="monospace" opacity="0.8">UPTIME</text>
        <text x="10" y="40" fill="var(--text)" fontSize="18" fontFamily="monospace" fontWeight="bold">99.9%</text>
      </g>

      {/* Card 3 — bottom right */}
      <g className="hex-card-3" transform="translate(420, 390)">
        <rect x="0" y="0" width="118" height="52" rx="10" fill="url(#hex-grad-1)" stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="16" cy="16" r="5" fill="var(--warning)" opacity="0.9" filter="url(#glow-soft)" />
        <text x="28" y="20" fill="var(--accent)" fontSize="9" fontFamily="monospace" opacity="0.8">SCANS TODAY</text>
        <text x="10" y="40" fill="var(--text)" fontSize="18" fontFamily="monospace" fontWeight="bold">142</text>
      </g>

      {/* ── Scan line sweep ── */}
      <line
        x1="100" y1="300" x2="500" y2="300"
        stroke="url(#trace-grad)"
        strokeWidth="1.5"
        opacity="0.5"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 300 300"
          to="360 300 300"
          dur="6s"
          repeatCount="indefinite"
        />
      </line>

      {/* Corner brackets */}
      {[
        ["M80,80 L80,110 M80,80 L110,80", "var(--accent)"],
        ["M520,80 L520,110 M520,80 L490,80", "var(--accent)"],
        ["M80,520 L80,490 M80,520 L110,520", "var(--accent-secondary)"],
        ["M520,520 L520,490 M520,520 L490,520", "var(--accent-secondary)"],
      ].map(([d, stroke], i) => (
        <path key={i} d={d as string} stroke={stroke as string} strokeWidth="2.5" fill="none" strokeOpacity="0.6" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/* ─────────────────────────────────────────────
   Glitch text component
───────────────────────────────────────────── */
function GlitchText({ children, className }: { children: string; className?: string }) {
  return (
    <span className={clsx("relative inline-block", className)} data-text={children}>
      <span className="glitch-main">{children}</span>
      <span className="glitch-clone-1" aria-hidden>{children}</span>
      <span className="glitch-clone-2" aria-hidden>{children}</span>
      <style>{`
        .glitch-main { position: relative; z-index: 1; }
        .glitch-clone-1, .glitch-clone-2 {
          position: absolute; top: 0; left: 0; width: 100%; overflow: hidden;
        }
        .glitch-clone-1 {
          color: var(--accent); clip-path: polygon(0 0, 100% 0, 100% 45%, 0 45%);
          animation: glitch1 4s infinite;
        }
        .glitch-clone-2 {
          color: var(--accent-secondary); clip-path: polygon(0 55%, 100% 55%, 100% 100%, 0 100%);
          animation: glitch2 4s infinite;
        }
        @keyframes glitch1 {
          0%,94%,100% { transform: translate(0); opacity: 0; }
          95% { transform: translate(-3px, 1px); opacity: 0.8; }
          97% { transform: translate(3px, -1px); opacity: 0.6; }
          99% { transform: translate(-2px, 2px); opacity: 0.7; }
        }
        @keyframes glitch2 {
          0%,91%,100% { transform: translate(0); opacity: 0; }
          92% { transform: translate(3px, -1px); opacity: 0.7; }
          94% { transform: translate(-2px, 1px); opacity: 0.5; }
          96% { transform: translate(2px, -2px); opacity: 0.6; }
        }
      `}</style>
    </span>
  );
}

/* ─────────────────────────────────────────────
   Magnetic button wrapper
───────────────────────────────────────────── */
function MagneticWrap({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 14 });
  const sy = useSpring(y, { stiffness: 200, damping: 14 });

  const onMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    x.set((e.clientX - cx) * 0.28);
    y.set((e.clientY - cy) * 0.28);
  }, [x, y]);

  const onLeave = useCallback(() => { x.set(0); y.set(0); }, [x, y]);

  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}>
      <motion.div style={{ x: sx, y: sy }}>{children}</motion.div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Cyber input field
───────────────────────────────────────────── */
function CyberInput({
  icon, type, value, onChange, placeholder, label, rightSlot, hasError,
}: {
  icon: React.ReactNode;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  rightSlot?: React.ReactNode;
  hasError?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="login-field group">
      <label className="block text-[10px] tracking-[0.2em] text-accent/60 uppercase mb-2 font-mono">
        {label}
      </label>
      <div className={clsx(
        "relative rounded-xl overflow-hidden transition-all duration-300",
        "border",
        focused
          ? "border-accent shadow-[0_0_20px_var(--accent-glow)]"
          : hasError
            ? "border-danger/50"
            : "border-border",
      )}>
        {/* Animated top-border accent */}
        <div className={clsx(
          "absolute top-0 left-0 h-[1px] bg-gradient-to-r from-transparent via-accent to-transparent transition-all duration-500",
          focused ? "w-full opacity-100" : "w-0 opacity-0",
        )} />

        {/* Background */}
        <div className="absolute inset-0 bg-card/80 backdrop-blur-sm" />

        <div className="relative flex items-center">
          <span className="absolute left-3.5 text-accent/40">{icon}</span>
          <input
            type={type}
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="relative w-full bg-transparent pl-10 pr-10 py-3.5 text-sm text-text placeholder-muted/20 outline-none font-mono tracking-wide"
          />
          {rightSlot && (
            <span className="absolute right-3.5">{rightSlot}</span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main Login component
───────────────────────────────────────────── */
export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isBackendOffline } = useAuth();
  const from = (location.state as any)?.from?.pathname || "/dashboard";
  const formRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  /* GSAP entrance */
  useEffect(() => {
    if (!formRef.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".login-back",       { x: -24, opacity: 0, duration: 0.5 }, 0.2)
        .from(".login-eyebrow",    { y: 16, opacity: 0, duration: 0.5 }, 0.35)
        .from(".login-title",      { y: 40, opacity: 0, skewX: -4, duration: 0.8 }, 0.45)
        .from(".login-subtitle",   { y: 24, opacity: 0, duration: 0.55 }, 0.6)
        .from(".login-google-btn", { y: 20, opacity: 0, scale: 0.96, duration: 0.55 }, 0.72)
        .from(".login-divider",    { scaleX: 0, opacity: 0, duration: 0.45 }, 0.86)
        .from(".login-field",      { y: 22, opacity: 0, stagger: 0.1, duration: 0.55 }, 0.94)
        .from(".login-submit",     { y: 18, opacity: 0, scale: 0.96, duration: 0.5 }, 1.2)
        .from(".login-footer",     { y: 12, opacity: 0, duration: 0.4 }, 1.35);
    }, formRef);
    return () => ctx.revert();
  }, []);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true);
      setError("");
      try {
        const { data } = await authApi.googleVerify(tokenResponse.access_token);
        if (data.status === "existing_user" && data.access_token) {
          login(data.access_token, data.user);
          toast.success(`Welcome back, ${data.user.full_name.split(" ")[0]}!`);
          window.location.href = from;
        } else if (data.status === "incomplete" || data.status === "new_user") {
          navigate("/signup", {
            state: { google_id: data.google_id, email: data.email, full_name: data.full_name, avatar_url: data.avatar_url },
          });
        } else if (data.status === "not_registered") {
          setError("No account found for this Google account. Please sign up first.");
          triggerShake();
        }
      } catch (err: any) {
        setError(err.response?.data?.detail || "Google sign-in failed. Try again.");
        triggerShake();
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => setError("Google sign-in was cancelled."),
    flow: "implicit",
  });

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError("Please enter your email and password."); triggerShake(); return; }
    setLoading(true);
    setError("");
    try {
      const { data } = await authApi.login(email, password);
      login(data.access_token, data.user);
      toast.success(`Welcome back, ${data.user.full_name.split(" ")[0]}!`);
      window.location.href = from;
    } catch (err: any) {
      setError(err.response?.data?.detail || "Invalid email or password.");
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex"
      style={{
        background: "linear-gradient(135deg, var(--bg) 0%, var(--surface) 100%)",
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      }}
    >
      {/* ══ LEFT PANEL ══ */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden items-center justify-center">
        {/* Noise grain overlay */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
            backgroundSize: "200px 200px",
          }}
        />

        {/* Subtle grid lines */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: "linear-gradient(var(--accent) 1px, transparent 1px), linear-gradient(90deg, var(--accent) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        {/* Glow blobs */}
        <div className="absolute top-[-10%] left-[20%] w-[40%] h-[40%] rounded-full opacity-[0.08]"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 70%)" }} />
        <div className="absolute bottom-[10%] right-[15%] w-[35%] h-[35%] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(circle, var(--accent-secondary), transparent 70%)" }} />

        {/* Horizontal scan line */}
        <div className="absolute left-0 right-0 h-px pointer-events-none overflow-hidden">
          <div
            className="h-px w-full"
            style={{
              background: "linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)",
              animation: "scanY 6s linear infinite",
            }}
          />
        </div>

        {/* The SVG orb */}
        <div className="relative z-10 flex flex-col items-center px-10 w-full">
          <SecurityOrb />

          {/* Tagline beneath */}
          <div className="mt-2 text-center">
            <p className="text-xs tracking-[0.3em] text-accent/50 uppercase font-mono">
              ShieldSentinel — Next-Gen Security Platform
            </p>
          </div>
        </div>

        <style>{`
          @keyframes scanY {
            0%   { transform: translateY(-100vh); }
            100% { transform: translateY(100vh); }
          }
        `}</style>
      </div>

      {/* ══ RIGHT PANEL ══ */}
      <div
        className="flex-1 flex items-center justify-center px-8 py-12 relative"
        style={{ borderLeft: "1px solid var(--border)" }}
      >
        {/* Corner bracket decorations */}
        <svg className="absolute top-6 right-6 w-10 h-10 opacity-30" viewBox="0 0 40 40">
          <path d="M40,0 L40,14 M40,0 L26,0" stroke="var(--accent)" strokeWidth="2" fill="none" strokeLinecap="round"/>
        </svg>
        <svg className="absolute bottom-6 left-6 w-10 h-10 opacity-30" viewBox="0 0 40 40">
          <path d="M0,40 L0,26 M0,40 L14,40" stroke="var(--accent-secondary)" strokeWidth="2" fill="none" strokeLinecap="round"/>
        </svg>

        <div ref={formRef} className="w-full max-w-[400px]">

          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-6 lg:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, var(--accent-glow), transparent)", border: "1px solid var(--accent)" }}>
              <Shield className="w-4 h-4 text-accent" />
            </div>
            <span className="font-mono font-bold text-lg text-text">
              Shield<span className="text-accent">Sentinel</span>
            </span>
          </div>

          {/* Backend offline banner */}
          <AnimatePresence>
            {isBackendOffline && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 rounded-xl flex items-center gap-2 text-xs text-danger"
                style={{ background: "var(--accent-glow)", border: "1px solid var(--danger)" }}
              >
                <WifiOff className="w-4 h-4 flex-shrink-0" />
                Backend unreachable — some features may be disabled.
              </motion.div>
            )}
          </AnimatePresence>

          {/* Back link */}
          <Link
            to="/"
            className="login-back inline-flex items-center gap-1.5 text-xs text-muted hover:text-accent transition-colors mb-8 font-mono tracking-wider"
          >
            ← BACK TO HOME
          </Link>

          {/* Eyebrow */}
          <p className="login-eyebrow text-[10px] tracking-[0.3em] text-accent/60 uppercase font-mono mb-3">
            Authentication Portal
          </p>

          {/* Title with glitch */}
          <h1 className="login-title text-[2.4rem] font-bold text-text leading-tight mb-2 tracking-tight" style={{ fontFamily: "inherit" }}>
            Welcome <GlitchText className="text-accent">Back</GlitchText>
          </h1>

          <p className="login-subtitle text-sm text-muted mb-8 font-mono tracking-wide">
            Authenticate to access your security dashboard
          </p>

          {/* Google button */}
          <MagneticWrap>
            <motion.button
              className="login-google-btn w-full"
              onClick={() => {
                if (!hasGoogleClientId) { setError("Google OAuth is not configured. Add VITE_GOOGLE_CLIENT_ID."); return; }
                googleLogin();
              }}
              disabled={googleLoading || loading || !hasGoogleClientId}
              whileTap={{ scale: 0.98 }}
            >
              <div
                className="w-full flex items-center justify-center gap-3 py-3.5 px-4 text-sm rounded-xl transition-all duration-300 font-mono tracking-wider"
                style={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                }}
                onMouseEnter={e => (e.currentTarget.style.background = "var(--surface)")}
                onMouseLeave={e => (e.currentTarget.style.background = "var(--card)")}
              >
                {googleLoading ? (
                  <div className="w-4 h-4 border-2 border-muted border-t-text rounded-full animate-spin" />
                ) : GOOGLE_ICON}
                {hasGoogleClientId ? "CONTINUE WITH GOOGLE" : "GOOGLE UNAVAILABLE"}
              </div>
            </motion.button>
          </MagneticWrap>

          {/* Divider */}
          <div className="login-divider relative my-7">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full" style={{ borderTop: "1px solid var(--border)" }} />
            </div>
            <div className="relative flex justify-center">
              <span className="px-4 text-[10px] tracking-[0.25em] text-muted font-mono"
                style={{ background: "var(--bg)" }}>
                OR SIGN IN WITH EMAIL
              </span>
            </div>
          </div>

          {/* Form */}
          <motion.form
            onSubmit={handleEmailLogin}
            animate={shake ? { x: [0, -10, 10, -10, 10, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  className="flex items-center gap-2 p-3 rounded-xl text-danger text-xs font-mono"
                  style={{ background: "var(--accent-glow)", border: "1px solid var(--danger)" }}
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <CyberInput
              label="Email Address"
              icon={<Mail className="w-4 h-4" />}
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              hasError={!!error}
            />

            <CyberInput
              label="Password"
              icon={<Lock className="w-4 h-4" />}
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              hasError={!!error}
              rightSlot={
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="text-muted hover:text-accent transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              }
            />

            {/* Forgot password link */}
            <div className="flex justify-end -mt-1">
              <button type="button" className="text-[10px] text-accent hover:text-accent-secondary transition-colors font-mono tracking-widest uppercase">
                Forgot Password?
              </button>
            </div>

            {/* Submit */}
            <div className="login-submit pt-1">
              <MagneticWrap>
                <motion.button
                  type="submit"
                  disabled={loading}
                  whileTap={{ scale: 0.98 }}
                  className="relative w-full py-3.5 rounded-xl text-sm font-mono tracking-[0.2em] font-bold overflow-hidden group transition-all duration-300"
                  style={{
                    background: "var(--accent)",
                    border: "1px solid var(--accent-secondary)",
                    color: "#ffffff",
                    boxShadow: "0 0 30px var(--accent-glow), inset 0 1px 0 rgba(255,255,255,0.15)",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 40px var(--accent-glow), inset 0 1px 0 rgba(255,255,255,0.25)";
                    (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--accent)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 30px var(--accent-glow), inset 0 1px 0 rgba(255,255,255,0.15)";
                    (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--accent-secondary)";
                  }}
                >
                  {/* Shimmer sweep */}
                  <span
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{ background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.1) 50%, transparent 70%)" }}
                  />

                  <span className="relative flex items-center justify-center gap-2.5">
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        SIGN IN
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </span>
                </motion.button>
              </MagneticWrap>
            </div>
          </motion.form>

          {/* Footer */}
          <p className="login-footer text-center text-xs text-muted mt-8 font-mono tracking-wider">
            NO ACCOUNT?{" "}
            <Link to="/signup" className="text-accent hover:text-accent-secondary transition-colors font-bold tracking-widest">
              CREATE ONE
            </Link>
          </p>

          {/* Status indicator */}
          <div className="flex items-center justify-center gap-2 mt-6">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[9px] text-muted font-mono tracking-[0.25em]">SYSTEMS OPERATIONAL</span>
          </div>
        </div>
      </div>
    </div>
  );
}