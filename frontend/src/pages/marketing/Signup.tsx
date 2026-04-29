import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useGoogleLogin } from "@react-oauth/google";
import { gsap } from "gsap";
import {
  Shield, Eye, EyeOff, Lock,
  AlertCircle, CheckCircle, XCircle,
} from "lucide-react";
import { authApi } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import { SafeAvatar } from "../../components/shared/SafeAvatar";
import toast from "react-hot-toast";
import { clsx } from "clsx";

/* ─── Animated Canvas Particle Field ──────────────────────────────── */
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener("resize", resize);

    const W = () => canvas.offsetWidth;
    const H = () => canvas.offsetHeight;

    const PARTICLE_COUNT = 80;
    type Particle = {
      x: number; y: number; vx: number; vy: number;
      r: number; alpha: number; color: string;
    };

    const COLORS = ["#6366f1", "#818cf8", "#38bdf8", "#34d399"];
    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: Math.random() * W(),
      y: Math.random() * H(),
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.8 + 0.4,
      alpha: Math.random() * 0.5 + 0.1,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    const draw = () => {
      ctx.clearRect(0, 0, W(), H());
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(99,102,241,${0.12 * (1 - dist / 100)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      // draw particles
      particles.forEach(p => {
        const dx = p.x - mx;
        const dy = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const repel = dist < 120 ? (120 - dist) / 120 : 0;

        p.x += p.vx + (dx / dist || 0) * repel * 1.5;
        p.y += p.vy + (dy / dist || 0) * repel * 1.5;

        if (p.x < 0) p.x = W();
        if (p.x > W()) p.x = 0;
        if (p.y < 0) p.y = H();
        if (p.y > H()) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + Math.round(p.alpha * 255).toString(16).padStart(2, "0");
        ctx.fill();
      });

      animRef.current = requestAnimationFrame(draw);
    };
    draw();

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    canvas.addEventListener("mousemove", onMove);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.9 }}
    />
  );
}

/* ─── Animated Shield SVG ──────────────────────────────────────────── */
function AnimatedShield({ step }: { step: 1 | 2 }) {
  const shieldRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!shieldRef.current) return;
    const rings = shieldRef.current.querySelectorAll(".ring");
    const glowPath = shieldRef.current.querySelector(".glow-path");
    const innerShield = shieldRef.current.querySelector(".inner-shield");
    const scanLine = shieldRef.current.querySelector(".scan-line");
    const dots = shieldRef.current.querySelectorAll(".orbit-dot");

    const tl = gsap.timeline({ repeat: -1 });

    // Pulse rings
    rings.forEach((ring, i) => {
      gsap.to(ring, {
        scale: 1.08,
        opacity: 0.3,
        duration: 2 + i * 0.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "center",
        delay: i * 0.3,
      });
    });

    // Rotate outer ring
    gsap.to(rings[0], {
      rotation: 360,
      duration: 12,
      repeat: -1,
      ease: "none",
      transformOrigin: "center",
    });
    gsap.to(rings[1], {
      rotation: -360,
      duration: 18,
      repeat: -1,
      ease: "none",
      transformOrigin: "center",
    });

    // Scan line sweep
    if (scanLine) {
      gsap.to(scanLine, {
        y: 90,
        opacity: 0,
        duration: 2,
        repeat: -1,
        ease: "power2.in",
        delay: 0.5,
      });
    }

    // Inner shield breathe
    if (innerShield) {
      gsap.to(innerShield, {
        scale: 1.05,
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "center",
      });
    }

    // Orbit dots
    dots.forEach((dot, i) => {
      gsap.to(dot, {
        motionPath: {
          path: `M0,0 a50,50 0 1,1 0.001,0`,
          align: "self",
          autoRotate: false,
        } as any,
        duration: 5 + i * 1.5,
        repeat: -1,
        ease: "none",
        transformOrigin: "center",
      });
    });

    return () => { gsap.killTweensOf([...rings, scanLine, innerShield, ...dots]); };
  }, []);

  return (
    <svg
      ref={shieldRef}
      viewBox="-60 -60 320 320"
      width="200"
      height="200"
      className="drop-shadow-[0_0_40px_rgba(99,102,241,0.4)]"
    >
      <defs>
        <radialGradient id="shieldGrad" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#818cf8" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#6366f1" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#4338ca" stopOpacity="0.4" />
        </radialGradient>
        <radialGradient id="coreGrad" cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#e0e7ff" stopOpacity="1" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.6" />
        </radialGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="softGlow">
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" />
        </filter>
        <clipPath id="shieldClip">
          <path d="M100 8 L185 40 L185 105 Q185 165 100 195 Q15 165 15 105 L15 40 Z" />
        </clipPath>
        <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#818cf8" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ambient glow */}
      <ellipse cx="100" cy="110" rx="80" ry="70" fill="#6366f1" opacity="0.12" filter="url(#softGlow)" />

      {/* Outer rotating ring — dashed */}
      <circle className="ring" cx="100" cy="105" r="98"
        fill="none" stroke="#6366f1" strokeWidth="1"
        strokeDasharray="6 10" opacity="0.5" />

      {/* Middle ring */}
      <circle className="ring" cx="100" cy="105" r="78"
        fill="none" stroke="#818cf8" strokeWidth="0.8"
        strokeDasharray="3 8" opacity="0.35" />

      {/* Tick marks on outer ring */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const r1 = 94, r2 = 100;
        return (
          <line key={i}
            x1={100 + Math.cos(angle) * r1}
            y1={105 + Math.sin(angle) * r1}
            x2={100 + Math.cos(angle) * r2}
            y2={105 + Math.sin(angle) * r2}
            stroke="#6366f1" strokeWidth="1.5" opacity="0.4"
          />
        );
      })}

      {/* Shield body */}
      <path
        className="inner-shield"
        d="M100 8 L185 40 L185 105 Q185 165 100 195 Q15 165 15 105 L15 40 Z"
        fill="url(#shieldGrad)"
        stroke="#818cf8"
        strokeWidth="1.5"
        filter="url(#glow)"
      />

      {/* Shield inner highlight */}
      <path
        d="M100 20 L175 48 L175 105 Q175 158 100 183 Q25 158 25 105 L25 48 Z"
        fill="none"
        stroke="rgba(255,255,255,0.15)"
        strokeWidth="1"
      />

      {/* Scan line */}
      <rect
        className="scan-line"
        x="15" y="40" width="170" height="30"
        fill="url(#scanGrad)"
        clipPath="url(#shieldClip)"
        opacity="0.6"
      />

      {/* Grid overlay inside shield */}
      <g clipPath="url(#shieldClip)" opacity="0.15">
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`h${i}`}
            x1="15" y1={40 + i * 22} x2="185" y2={40 + i * 22}
            stroke="#818cf8" strokeWidth="0.5"
          />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`v${i}`}
            x1={15 + i * 22} y1="40" x2={15 + i * 22} y2="195"
            stroke="#818cf8" strokeWidth="0.5"
          />
        ))}
      </g>

      {/* Center lock icon */}
      <g transform="translate(75, 75)">
        <rect x="5" y="15" width="40" height="30" rx="4"
          fill="url(#coreGrad)" opacity="0.9" />
        <path d="M15 15 Q15 5 25 5 Q35 5 35 15"
          fill="none" stroke="url(#coreGrad)" strokeWidth="4"
          strokeLinecap="round" />
        <circle cx="25" cy="28" r="4" fill="#1e1b4b" opacity="0.8" />
        <rect x="23" y="28" width="4" height="8" rx="2" fill="#1e1b4b" opacity="0.8" />
      </g>

      {/* Orbit dots */}
      {step === 2 && (
        <>
          <circle className="orbit-dot" cx="100" cy="7" r="4"
            fill="#34d399" filter="url(#glow)" opacity="0.9" />
          <circle className="orbit-dot" cx="185" cy="55" r="3"
            fill="#38bdf8" filter="url(#glow)" opacity="0.8" />
          <circle className="orbit-dot" cx="15" cy="155" r="3"
            fill="#f472b6" filter="url(#glow)" opacity="0.8" />
        </>
      )}

      {/* Corner accent brackets */}
      <path d="M-45,-45 L-45,-30 M-45,-45 L-30,-45"
        stroke="#6366f1" strokeWidth="2" opacity="0.6" />
      <path d="M245,-45 L245,-30 M245,-45 L230,-45"
        stroke="#6366f1" strokeWidth="2" opacity="0.6" />
      <path d="M-45,245 L-45,230 M-45,245 L-30,245"
        stroke="#6366f1" strokeWidth="2" opacity="0.6" />
      <path d="M245,245 L245,230 M245,245 L230,245"
        stroke="#6366f1" strokeWidth="2" opacity="0.6" />
    </svg>
  );
}

/* ─── Radar Sweep SVG ──────────────────────────────────────────────── */
function RadarSweep() {
  const sweepRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!sweepRef.current) return;
    gsap.to(sweepRef.current, {
      rotation: 360,
      duration: 4,
      repeat: -1,
      ease: "none",
      transformOrigin: "100px 100px",
    });
    return () => { gsap.killTweensOf(sweepRef.current); };
  }, []);

  return (
    <svg viewBox="0 0 200 200" width="180" height="180"
      className="absolute bottom-8 right-8 opacity-20">
      <defs>
        <radialGradient id="radarGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
          <stop offset="100%" stopColor="#6366f1" stopOpacity="0.3" />
        </radialGradient>
        <mask id="radarMask">
          <circle cx="100" cy="100" r="95" fill="white" />
        </mask>
      </defs>
      {[80, 60, 40, 20].map(r => (
        <circle key={r} cx="100" cy="100" r={r}
          fill="none" stroke="#6366f1" strokeWidth="0.8" opacity="0.5" />
      ))}
      <line x1="5" y1="100" x2="195" y2="100"
        stroke="#6366f1" strokeWidth="0.5" opacity="0.4" />
      <line x1="100" y1="5" x2="100" y2="195"
        stroke="#6366f1" strokeWidth="0.5" opacity="0.4" />
      <g ref={sweepRef} mask="url(#radarMask)">
        <path d="M100,100 L100,5 A95,95 0 0,1 195,100 Z"
          fill="url(#radarGrad)" opacity="0.8" />
        <line x1="100" y1="100" x2="100" y2="5"
          stroke="#6366f1" strokeWidth="1.5" opacity="0.9" />
      </g>
      {/* Blip */}
      <circle cx="140" cy="65" r="2.5" fill="#34d399" opacity="0.8">
        <animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx="70" cy="130" r="1.5" fill="#f472b6" opacity="0.7">
        <animate attributeName="opacity" values="0.7;0;0.7" dur="3s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

/* ─── Circuit Board Lines ──────────────────────────────────────────── */
function CircuitLines() {
  return (
    <svg viewBox="0 0 600 400" className="absolute inset-0 w-full h-full opacity-[0.06]"
      preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id="circuitGlow">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2" />
        </filter>
      </defs>
      {[
        "M0,80 H120 V200 H240 V80 H400 V300 H600",
        "M0,200 H60 V120 H200 V320 H400 V240 H600",
        "M100,0 V60 H300 V180 H500 V0",
        "M200,400 V300 H360 V180 H480 V300 H600",
        "M0,320 H80 V260 H280 V340 H500 V400",
      ].map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#818cf8" strokeWidth="1.5">
          <animate
            attributeName="stroke-dashoffset"
            from="1000" to="0"
            dur={`${8 + i * 2}s`}
            repeatCount="indefinite"
          />
          <animate
            attributeName="stroke-dasharray"
            values="0 1000;200 800;0 1000"
            dur={`${8 + i * 2}s`}
            repeatCount="indefinite"
          />
        </path>
      ))}
      {/* Junction dots */}
      {[
        [120, 80], [240, 80], [240, 200], [400, 80], [400, 300],
        [200, 120], [200, 320], [480, 300], [360, 180],
      ].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3" fill="#6366f1">
          <animate attributeName="opacity" values="0.3;1;0.3"
            dur={`${2 + i * 0.5}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  );
}

/* ─── Glitch Text ──────────────────────────────────────────────────── */
function GlitchText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={clsx("relative inline-block", className)}>
      <span className="relative z-10">{text}</span>
      <span
        aria-hidden
        className="absolute inset-0 text-[#38bdf8] opacity-0"
        style={{ animation: "glitch1 4s infinite 1s" }}
      >
        {text}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 text-[#f472b6] opacity-0"
        style={{ animation: "glitch2 4s infinite 1.2s" }}
      >
        {text}
      </span>
      <style>{`
        @keyframes glitch1 {
          0%,90%,100% { opacity:0; transform:translate(0,0); clip-path:none; }
          91% { opacity:0.6; transform:translate(-2px,1px); clip-path:polygon(0 30%,100% 30%,100% 50%,0 50%); }
          93% { opacity:0.6; transform:translate(2px,-1px); clip-path:polygon(0 60%,100% 60%,100% 80%,0 80%); }
          95% { opacity:0; }
        }
        @keyframes glitch2 {
          0%,88%,100% { opacity:0; transform:translate(0,0); clip-path:none; }
          89% { opacity:0.5; transform:translate(3px,0); clip-path:polygon(0 45%,100% 45%,100% 65%,0 65%); }
          91% { opacity:0; }
        }
      `}</style>
    </span>
  );
}

/* ─── Morphing Background Orbs ─────────────────────────────────────── */
function MorphOrbs() {
  const orb1 = useRef<HTMLDivElement>(null);
  const orb2 = useRef<HTMLDivElement>(null);
  const orb3 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const orbs = [orb1, orb2, orb3].map(r => r.current).filter(Boolean);
    orbs.forEach((orb, i) => {
      gsap.to(orb!, {
        x: `${(i % 2 === 0 ? 1 : -1) * (30 + i * 10)}px`,
        y: `${(i % 2 === 0 ? -1 : 1) * (20 + i * 8)}px`,
        duration: 6 + i * 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(orb!, {
        scale: 1 + 0.1 * (i + 1),
        duration: 4 + i,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: i * 0.5,
      });
    });
    return () => { orbs.forEach(o => gsap.killTweensOf(o)); };
  }, []);

  return (
    <>
      <div ref={orb1}
        className="absolute top-[-10%] left-[-5%] w-[55%] h-[55%] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />
      <div ref={orb2}
        className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%)",
          filter: "blur(50px)",
        }}
      />
      <div ref={orb3}
        className="absolute top-[40%] right-[20%] w-[30%] h-[30%] rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(244,114,182,0.08) 0%, transparent 70%)",
          filter: "blur(35px)",
        }}
      />
    </>
  );
}

/* ─── Holographic Card Wrapper ──────────────────────────────────────── */
function HoloCard({ children }: { children: React.ReactNode }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((e: React.MouseEvent) => {
    const card = cardRef.current;
    const glare = glareRef.current;
    if (!card || !glare) return;
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);

    gsap.to(card, {
      rotateY: dx * 6,
      rotateX: -dy * 4,
      duration: 0.4,
      ease: "power2.out",
      transformPerspective: 1000,
    });
    gsap.to(glare, {
      opacity: 0.12,
      x: `${(dx + 1) * 50}%`,
      y: `${(dy + 1) * 50}%`,
      duration: 0.4,
    });
  }, []);

  const handleLeave = useCallback(() => {
    const card = cardRef.current;
    const glare = glareRef.current;
    if (!card || !glare) return;
    gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.6, ease: "elastic.out(1,0.7)" });
    gsap.to(glare, { opacity: 0, duration: 0.4 });
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative will-change-transform"
      style={{ transformStyle: "preserve-3d" }}
    >
      <div
        ref={glareRef}
        className="absolute inset-0 rounded-2xl pointer-events-none z-10 opacity-0"
        style={{
          background: "radial-gradient(circle at center, rgba(255,255,255,0.4) 0%, transparent 60%)",
          width: "100px",
          height: "100px",
          transform: "translate(-50%,-50%)",
        }}
      />
      {children}
    </div>
  );
}

/* ─── Feature Check Item ────────────────────────────────────────────── */
function FeatureItem({ text, index }: { text: string; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    gsap.fromTo(ref.current,
      { opacity: 0, x: -20 },
      { opacity: 1, x: 0, duration: 0.5, delay: 0.6 + index * 0.12, ease: "power2.out" }
    );
  }, [index]);
  return (
    <div ref={ref} className="flex items-center gap-3 mb-3 opacity-0">
      <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/40
                      flex items-center justify-center flex-shrink-0">
        <CheckCircle className="w-3 h-3 text-indigo-400" />
      </div>
      <span className="text-sm text-slate-400">{text}</span>
    </div>
  );
}

/* ─── Password Strength ─────────────────────────────────────────────── */
function getPasswordStrength(password: string) {
  let score = 0;
  if (password.length >= 8)  score++;
  if (password.length >= 16) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  const levels = [
    { label: "Too short",   color: "#ef4444" },
    { label: "Weak",        color: "#ef4444" },
    { label: "Moderate",    color: "#f59e0b" },
    { label: "Strong",      color: "#22c55e" },
    { label: "Very strong", color: "#22c55e" },
    { label: "Excellent",   color: "#6366f1" },
  ];
  return { score, ...levels[Math.min(score, 5)] };
}

/* ─── Google SVG ────────────────────────────────────────────────────── */
const GOOGLE_ICON = (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
    <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
  </svg>
);

/* ─── Types ─────────────────────────────────────────────────────────── */
interface GoogleData {
  google_id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
}

/* ═══════════════════════════════════════════════════════════════════ */
/*  MAIN COMPONENT                                                     */
/* ═══════════════════════════════════════════════════════════════════ */
export default function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const prefilled = (location.state as GoogleData | null);
  const [step, setStep] = useState<1 | 2>(prefilled?.google_id ? 2 : 1);
  const [googleData, setGoogleData] = useState<GoogleData | null>(prefilled || null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const strength = getPasswordStrength(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  /* GSAP entrance animation */
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const leftContentRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tl = gsap.timeline();
    if (leftContentRef.current) {
      tl.fromTo(leftContentRef.current,
        { opacity: 0, x: -40 },
        { opacity: 1, x: 0, duration: 0.8, ease: "power3.out" }
      );
    }
    if (rightPanelRef.current) {
      tl.fromTo(rightPanelRef.current,
        { opacity: 0, x: 40, scale: 0.97 },
        { opacity: 1, x: 0, scale: 1, duration: 0.8, ease: "power3.out" },
        "-=0.5"
      );
    }
  }, []);

  useEffect(() => {
    if (!rightPanelRef.current) return;
    gsap.fromTo(rightPanelRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
    );
  }, [step]);

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true);
      setError("");
      try {
        const { data } = await authApi.googleVerify(tokenResponse.access_token);
        if (data.status === "existing_user" && data.access_token) {
          login(data.access_token, data.user);
          toast.success("Welcome back!");
          window.location.href = "/dashboard";
          return;
        }
        setGoogleData({
          google_id: data.google_id, email: data.email,
          full_name: data.full_name, avatar_url: data.avatar_url,
        });
        setStep(2);
      } catch (err: any) {
        setError(err.response?.data?.detail || "Google verification failed.");
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => setError("Google sign-in was cancelled."),
    flow: "implicit",
  });

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleData) return;
    if (strength.score < 2) { setError("Please choose a stronger password."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true); setError("");
    try {
      const { data } = await authApi.completeSignup(googleData.google_id, password, confirmPassword);
      login(data.access_token, data.user);
      toast.success(`Welcome to ShieldSentinel, ${data.user.full_name.split(" ")[0]}!`);
      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(err.response?.data?.detail || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07080f] flex overflow-hidden relative">
      {/* Global styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=Syne:wght@700;800&family=JetBrains+Mono:wght@400;500&display=swap');

        :root {
          --accent: #6366f1;
          --accent-light: #818cf8;
          --success: #34d399;
          --danger: #f87171;
          --warning: #fbbf24;
        }
        .font-display { font-family: 'Syne', sans-serif; }
        .font-body { font-family: 'Space Grotesk', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }

        .gradient-text {
          background: linear-gradient(135deg, #818cf8 0%, #38bdf8 50%, #34d399 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .glass-card {
          background: rgba(255,255,255,0.03);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255,255,255,0.07);
        }

        .glow-border {
          box-shadow: 0 0 0 1px rgba(99,102,241,0.3),
                      0 0 30px rgba(99,102,241,0.08),
                      inset 0 0 30px rgba(99,102,241,0.03);
        }

        .input-field {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          color: #e2e8f0;
          transition: all 0.2s;
          font-family: 'Space Grotesk', sans-serif;
        }
        .input-field::placeholder { color: rgba(148,163,184,0.4); }
        .input-field:focus {
          outline: none;
          border-color: rgba(99,102,241,0.6);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
          background: rgba(255,255,255,0.06);
        }

        .btn-google {
          background: rgba(255,255,255,0.94);
          color: #1e293b;
          border: 1px solid rgba(255,255,255,0.2);
          transition: all 0.25s;
          font-family: 'Space Grotesk', sans-serif;
        }
        .btn-google:hover:not(:disabled) {
          background: white;
          box-shadow: 0 8px 30px rgba(0,0,0,0.3), 0 0 0 1px rgba(99,102,241,0.3);
          transform: translateY(-1px);
        }
        .btn-google:disabled { opacity: 0.5; cursor: not-allowed; }

        .step-connector {
          background: linear-gradient(90deg, rgba(99,102,241,0.6), rgba(99,102,241,0.1));
        }

        @keyframes scanline {
          0% { transform: translateY(-100%); opacity: 1; }
          100% { transform: translateY(100vh); opacity: 0; }
        }
        .scan-effect {
          animation: scanline 6s linear infinite;
        }

        @keyframes float-badge {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50% { transform: translateY(-8px) rotate(-3deg); }
        }
        .float-badge { animation: float-badge 4s ease-in-out infinite; }
        .float-badge-delay { animation: float-badge 4s ease-in-out infinite 1.5s; }

        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(1.8); opacity: 0; }
        }
        .pulse-ring {
          animation: pulse-ring 2.5s ease-out infinite;
        }

        .neon-line {
          background: linear-gradient(90deg, transparent, rgba(99,102,241,0.8), transparent);
          animation: neon-slide 3s ease-in-out infinite;
        }
        @keyframes neon-slide {
          0%, 100% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
        }
      `}</style>

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden items-center justify-center">
        {/* Deep background */}
        <div className="absolute inset-0 bg-[#060710]" />

        {/* Particle canvas */}
        <div className="absolute inset-0">
          <ParticleCanvas />
        </div>

        {/* Circuit lines */}
        <CircuitLines />

        {/* Morphing orbs */}
        <MorphOrbs />

        {/* Horizontal scan line */}
        <div className="absolute inset-x-0 h-px bg-indigo-500/20 scan-effect top-0 pointer-events-none" />

        {/* Radar in corner */}
        <RadarSweep />

        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(99,102,241,1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(99,102,241,1) 1px, transparent 1px)
            `,
            backgroundSize: "40px 40px",
          }}
        />

        {/* Content */}
        <div ref={leftContentRef} className="relative z-10 px-14 max-w-[480px] w-full">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-12">
            <div className="relative">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -inset-1 bg-indigo-500 rounded-xl opacity-20 pulse-ring" />
            </div>
            <span className="font-display text-xl font-bold">
              <GlitchText text="Shield" className="text-white" />
              <span className="text-indigo-400">Sentinel</span>
            </span>
          </div>

          {/* Animated shield */}
          <div className="flex justify-center mb-10">
            <AnimatedShield step={step} />
          </div>

          {/* Copy */}
          <AnimatePresence mode="wait">
            <motion.div key={step}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              {step === 1 ? (
                <>
                  <h2 className="font-display text-4xl font-bold text-white mb-4 leading-tight">
                    Find vulnerabilities<br />
                    <span className="gradient-text">before attackers do.</span>
                  </h2>
                  <p className="font-body text-slate-400 text-base leading-relaxed mb-8">
                    Enterprise-grade security scanning, powered by AI. Get started in 30 seconds.
                  </p>
                  <div className="space-y-1">
                    {[
                      "5 URL scans free every month",
                      "AI-powered vulnerability fixes",
                      "WAF rules auto-generated",
                      "PDF compliance reports",
                    ].map((item, i) => (
                      <FeatureItem key={i} text={item} index={i} />
                    ))}
                  </div>

                  {/* Floating stat badges */}
                  <div className="mt-10 flex gap-3">
                    <div className="float-badge glass-card rounded-xl px-4 py-3 border border-indigo-500/20">
                      <div className="font-mono text-2xl font-bold text-indigo-400">99.9%</div>
                      <div className="font-body text-xs text-slate-500 mt-0.5">Uptime SLA</div>
                    </div>
                    <div className="float-badge-delay glass-card rounded-xl px-4 py-3 border border-emerald-500/20">
                      <div className="font-mono text-2xl font-bold text-emerald-400">12k+</div>
                      <div className="font-body text-xs text-slate-500 mt-0.5">Threats blocked</div>
                    </div>
                    <div className="float-badge glass-card rounded-xl px-4 py-3 border border-sky-500/20">
                      <div className="font-mono text-2xl font-bold text-sky-400">&lt;2ms</div>
                      <div className="font-body text-xs text-slate-500 mt-0.5">Scan latency</div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-display text-4xl font-bold text-white mb-4 leading-tight">
                    One last step.<br />
                    <span className="gradient-text">Lock it down.</span>
                  </h2>
                  <p className="font-body text-slate-400 text-base leading-relaxed mb-8">
                    Your Google identity is verified. Set a strong password to protect your account.
                  </p>
                  <div className="glass-card rounded-2xl p-5 border border-white/[0.06]">
                    <p className="font-mono text-[10px] text-indigo-400 uppercase tracking-widest mb-4">
                      Password requirements
                    </p>
                    {[
                      ["At least 8 characters", password.length >= 8],
                      ["At least one number", /[0-9]/.test(password)],
                      ["At least one uppercase", /[A-Z]/.test(password)],
                      ["At least one symbol", /[^a-zA-Z0-9]/.test(password)],
                    ].map(([req, met], i) => (
                      <div key={i} className="flex items-center gap-2.5 mb-2.5">
                        <div className={clsx(
                          "w-4 h-4 rounded-full border flex items-center justify-center transition-all duration-300",
                          met ? "border-emerald-500/60 bg-emerald-500/20" : "border-slate-600 bg-transparent",
                        )}>
                          {met && <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />}
                        </div>
                        <span className={clsx(
                          "font-body text-xs transition-colors duration-300",
                          met ? "text-slate-300" : "text-slate-600",
                        )}>{req as string}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex items-center justify-center px-5 py-10 sm:px-10 relative">
        {/* Subtle bg */}
        <div className="absolute inset-0 bg-[#09090f]" />
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle, #6366f1 1px, transparent 1px)`,
            backgroundSize: "28px 28px",
          }}
        />
        <div className="absolute top-0 left-0 right-0 h-px neon-line" />

        <div ref={rightPanelRef} className="relative z-10 w-full max-w-[420px]">

          {/* Mobile brand */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-lg">
              <span className="text-white">Shield</span>
              <span className="text-indigo-400">Sentinel</span>
            </span>
          </div>

          {/* Back link */}
          <Link to="/"
            className="inline-flex items-center gap-1.5 font-body text-xs text-slate-600
                       hover:text-slate-400 transition-colors mb-7 group">
            <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
            Back to home
          </Link>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <motion.div
                  animate={step === s ? { scale: [1, 1.15, 1] } : {}}
                  transition={{ duration: 0.3 }}
                  className={clsx(
                    "w-7 h-7 rounded-full border-2 flex items-center justify-center",
                    "font-mono text-xs transition-all duration-300",
                    step >= s
                      ? "border-indigo-500 bg-indigo-500/20 text-indigo-400"
                      : "border-slate-700 text-slate-600",
                  )}
                >
                  {step > s
                    ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    : s}
                </motion.div>
                {s < 2 && (
                  <div className={clsx(
                    "h-px w-8 transition-colors duration-500",
                    step > s ? "bg-indigo-500" : "bg-slate-800",
                  )} />
                )}
              </div>
            ))}
            <span className="ml-2 font-mono text-[10px] text-slate-600 uppercase tracking-widest">
              {step === 1 ? "Connect Google" : "Set password"}
            </span>
          </div>

          {/* Card */}
          <HoloCard>
            <div className="glass-card glow-border rounded-2xl p-7 sm:p-8">
              <AnimatePresence mode="wait">

                {/* ─ STEP 1 ─ */}
                {step === 1 && (
                  <motion.div key="step1"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                  >
                    <h1 className="font-display text-[1.65rem] font-bold text-white mb-1 leading-tight">
                      Create your account
                    </h1>
                    <p className="font-body text-slate-500 text-sm mb-8">
                      Connect Google to verify your email instantly
                    </p>

                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-2.5 p-3.5 bg-red-500/10
                                     border border-red-500/25 rounded-xl text-red-400
                                     font-body text-sm mb-5"
                        >
                          <AlertCircle className="w-4 h-4 flex-shrink-0" />
                          {error}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Google button */}
                    <motion.button
                      onClick={() => {
                        if (!hasGoogleClientId) {
                          setError("Google OAuth is not configured. Add VITE_GOOGLE_CLIENT_ID.");
                          return;
                        }
                        googleLogin();
                      }}
                      disabled={googleLoading || !hasGoogleClientId}
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.985 }}
                      className="btn-google w-full flex items-center justify-center
                                 gap-3 rounded-xl py-3.5 px-5 font-medium text-sm
                                 shadow-lg shadow-black/20"
                    >
                      {googleLoading
                        ? <div className="w-4 h-4 border-2 border-slate-400
                                          border-t-transparent rounded-full animate-spin" />
                        : GOOGLE_ICON}
                      {hasGoogleClientId ? "Continue with Google" : "Google Sign-in Unavailable"}
                    </motion.button>

                    {/* Divider */}
                    <div className="flex items-center gap-3 my-6">
                      <div className="flex-1 h-px bg-white/[0.05]" />
                      <span className="font-mono text-[10px] text-slate-700 uppercase tracking-widest">
                        secured by
                      </span>
                      <div className="flex-1 h-px bg-white/[0.05]" />
                    </div>

                    {/* Security badges */}
                    <div className="flex gap-2 justify-center mb-6">
                      {["OAuth 2.0", "256-bit AES", "SOC 2"].map(badge => (
                        <span key={badge}
                          className="font-mono text-[9px] text-slate-600 border border-slate-800
                                     rounded-full px-2.5 py-1 uppercase tracking-wider">
                          {badge}
                        </span>
                      ))}
                    </div>

                    <div className="rounded-xl bg-indigo-500/5 border border-indigo-500/10 p-4">
                      <p className="font-body text-xs text-slate-600 text-center leading-relaxed">
                        Google is required to verify your email. We never post to your Google account or share your data.
                      </p>
                    </div>

                    <p className="font-body text-center text-sm text-slate-600 mt-6">
                      Already have an account?{" "}
                      <Link to="/login" className="text-indigo-400 hover:text-indigo-300
                                                   transition-colors font-medium">
                        Sign in
                      </Link>
                    </p>
                  </motion.div>
                )}

                {/* ─ STEP 2 ─ */}
                {step === 2 && googleData && (
                  <motion.div key="step2"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                  >
                    <h1 className="font-display text-[1.65rem] font-bold text-white mb-1 leading-tight">
                      Welcome, {googleData.full_name.split(" ")[0]}!
                    </h1>
                    <p className="font-body text-slate-500 text-sm mb-6">
                      Set a strong master password
                    </p>

                    {/* User identity card */}
                    <div className="flex items-center gap-3 p-4 rounded-xl mb-6
                                    bg-emerald-500/5 border border-emerald-500/15">
                      <div className="relative flex-shrink-0">
                        <SafeAvatar
                          src={googleData.avatar_url}
                          alt={googleData.full_name}
                          name={googleData.full_name}
                          sizeClassName="w-10 h-10"
                          imgClassName="ring-2 ring-emerald-500/30"
                          fallbackClassName="font-display font-bold text-indigo-400"
                        />
                        <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5
                                        bg-emerald-500 rounded-full border-2 border-[#09090f]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-sm font-medium text-white truncate">
                          {googleData.full_name}
                        </p>
                        <p className="font-body text-xs text-slate-500 truncate">
                          {googleData.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-emerald-400 flex-shrink-0">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span className="font-mono text-[10px] uppercase tracking-wide">Verified</span>
                      </div>
                    </div>

                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-2.5 p-3.5 bg-red-500/10
                                     border border-red-500/25 rounded-xl text-red-400
                                     font-body text-sm mb-4"
                        >
                          <AlertCircle className="w-4 h-4 flex-shrink-0" />
                          {error}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <form onSubmit={handleCompleteSignup} className="space-y-4">
                      {/* Password */}
                      <div>
                        <label className="block font-mono text-[10px] text-slate-500
                                          uppercase tracking-widest mb-2">
                          Master password
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                          <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="Create a strong password"
                            className="input-field w-full rounded-xl pl-10 pr-11 py-3.5 text-sm"
                          />
                          <button type="button" onClick={() => setShowPassword(v => !v)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2
                                       text-slate-600 hover:text-slate-400 transition-colors">
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Strength meter */}
                        <AnimatePresence>
                          {password && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-2.5"
                            >
                              <div className="flex gap-1 mb-1.5">
                                {[1, 2, 3, 4, 5].map(i => (
                                  <div key={i}
                                    className="flex-1 h-1 rounded-full transition-all duration-300"
                                    style={{
                                      background: i <= strength.score
                                        ? strength.color
                                        : "rgba(255,255,255,0.06)",
                                    }}
                                  />
                                ))}
                              </div>
                              <p className="font-mono text-[11px]" style={{ color: strength.color }}>
                                {strength.label}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Confirm password */}
                      <div>
                        <label className="block font-mono text-[10px] text-slate-500
                                          uppercase tracking-widest mb-2">
                          Confirm password
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                          <input
                            type={showConfirm ? "text" : "password"}
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            placeholder="Repeat your password"
                            className={clsx(
                              "input-field w-full rounded-xl pl-10 pr-11 py-3.5 text-sm",
                              confirmPassword.length > 0
                                ? passwordsMatch
                                  ? "!border-emerald-500/40 focus:!border-emerald-500 focus:!shadow-[0_0_0_3px_rgba(52,211,153,0.1)]"
                                  : "!border-red-500/40 focus:!border-red-500 focus:!shadow-[0_0_0_3px_rgba(248,113,113,0.1)]"
                                : "",
                            )}
                          />
                          <button type="button" onClick={() => setShowConfirm(v => !v)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2
                                       text-slate-600 hover:text-slate-400 transition-colors">
                            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <AnimatePresence>
                          {confirmPassword.length > 0 && (
                            <motion.p
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className={clsx(
                                "font-body text-xs mt-1.5 flex items-center gap-1.5",
                                passwordsMatch ? "text-emerald-400" : "text-red-400",
                              )}
                            >
                              {passwordsMatch
                                ? <><CheckCircle className="w-3 h-3" /> Passwords match</>
                                : <><XCircle className="w-3 h-3" /> Passwords do not match</>}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Submit */}
                      <motion.button
                        type="submit"
                        disabled={!passwordsMatch || strength.score < 2 || loading}
                        whileHover={!loading && passwordsMatch && strength.score >= 2
                          ? { scale: 1.01 } : {}}
                        whileTap={!loading && passwordsMatch && strength.score >= 2
                          ? { scale: 0.99 } : {}}
                        className={clsx(
                          "w-full py-3.5 px-5 rounded-xl font-body font-semibold text-sm",
                          "flex items-center justify-center gap-2 transition-all duration-300 mt-2",
                          !passwordsMatch || strength.score < 2
                            ? "bg-slate-800 text-slate-600 cursor-not-allowed"
                            : "bg-indigo-600 hover:bg-indigo-500 text-white",
                          "shadow-lg shadow-indigo-500/20",
                        )}
                      >
                        {loading ? (
                          <div className="w-4 h-4 border-2 border-white/30
                                          border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <Shield className="w-4 h-4" />
                            Complete Setup
                          </>
                        )}
                      </motion.button>
                    </form>

                    <p className="font-body text-center text-[11px] text-slate-700 mt-5 leading-relaxed">
                      By creating an account you agree to our{" "}
                      <span className="text-slate-500 hover:text-slate-400 cursor-pointer transition-colors">
                        Terms of Service
                      </span>{" "}
                      and{" "}
                      <span className="text-slate-500 hover:text-slate-400 cursor-pointer transition-colors">
                        Privacy Policy
                      </span>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </HoloCard>

          {/* Bottom decoration */}
          <div className="mt-6 flex items-center justify-center gap-4">
            {["SSL Secured", "GDPR Compliant", "No spam ever"].map(t => (
              <span key={t} className="font-mono text-[9px] text-slate-800 uppercase tracking-wider">
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}