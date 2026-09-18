"use client";

import { useRef, useEffect, useCallback } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Bug, Code2, Lock, FileSearch, Terminal, BarChart3, Zap, Shield, Globe, Cpu, Eye, Database } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Feature {
  icon: React.ElementType;
  title: string;
  desc: string;
  accent: string;
  tag: string;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const features: Feature[] = [
  {
    icon: Bug,
    title: "Vulnerability Engine",
    desc: "Autonomous scanners simulate SQLi, XSS, and RCE attacks with high-fidelity payloads.",
    accent: "var(--accent)",
    tag: "ENGINE",
  },
  {
    icon: Code2,
    title: "Neural Remediation",
    desc: "One-click AI fixes tailored to your code style, verified against live execution.",
    accent: "var(--accent)",
    tag: "AI",
  },
  {
    icon: Lock,
    title: "WAF Automation",
    desc: "Instant policy generation for Cloudflare and AWS, neutralizing threats at the edge.",
    accent: "var(--accent)",
    tag: "WAF",
  },
  {
    icon: FileSearch,
    title: "Audit Compliance",
    desc: "Real-time compliance mapping for ISO27001, SOC2, and PCI-DSS frameworks.",
    accent: "var(--accent)",
    tag: "AUDIT",
  },
  {
    icon: Terminal,
    title: "Cloud Sandbox",
    desc: "Isolated IDE environments to safely test exploits without touching production.",
    accent: "var(--accent)",
    tag: "SANDBOX",
  },
  {
    icon: BarChart3,
    title: "Threat Surface Map",
    desc: "Visualize your entire attack surface and interconnected risk pathways.",
    accent: "var(--accent)",
    tag: "MAP",
  },
];


// ---------------------------------------------------------------------------
// Tilt card wrapper (framer-motion magnetic tilt)
// ---------------------------------------------------------------------------
function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, { stiffness: 150, damping: 20 });
  const springY = useSpring(rotateY, { stiffness: 150, damping: 20 });

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = (e.clientX - left) / width - 0.5;
    const y = (e.clientY - top) / height - 0.5;
    rotateY.set(x * 14);
    rotateX.set(-y * 14);
  }, [rotateX, rotateY]);

  const handleMouseLeave = useCallback(() => {
    rotateX.set(0);
    rotateY.set(0);
  }, [rotateX, rotateY]);

  return (
    <motion.div
      ref={ref}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        rotateX: springX,
        rotateY: springY,
        transformStyle: "preserve-3d",
        willChange: "transform",
      }}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Single feature card
// ---------------------------------------------------------------------------
function FeatureCard({ feat, index }: { feat: Feature; index: number }) {
  const Icon = feat.icon;

  return (
    <TiltCard className="feature-card h-full">
      <motion.div
        className="relative h-full rounded-[2rem] p-10 border border-border cursor-pointer overflow-hidden shadow-sm"
        style={{
          background: "var(--card)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          transformStyle: "preserve-3d",
        }}
        whileHover={{ scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        {/* Glowing corner accent */}
        <div
          className="absolute -top-12 -right-12 w-36 h-36 rounded-full opacity-25 blur-2xl pointer-events-none"
          style={{ background: feat.accent }}
        />
        {/* Bottom shine */}
        <div
          className="absolute inset-x-0 bottom-0 h-px opacity-60"
          style={{ background: `linear-gradient(90deg, transparent, ${feat.accent}, transparent)` }}
        />

        {/* Tag */}
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black tracking-widest mb-8 border"
          style={{
            color: feat.accent,
            borderColor: `${feat.accent}40`,
            background: `${feat.accent}12`,
          }}
        >
          <span className="w-1 h-1 rounded-full" style={{ background: feat.accent }} />
          {feat.tag}
        </div>

        {/* Icon */}
        <motion.div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-8 border"
          style={{
            background: `${feat.accent}18`,
            borderColor: `${feat.accent}35`,
          }}
          whileHover={{ rotate: 12, scale: 1.1 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
        >
          <Icon className="w-7 h-7" style={{ color: feat.accent }} />
        </motion.div>

        {/* Text */}
        <h3
          className="text-2xl font-black tracking-tighter text-[var(--text)] mb-4 leading-tight"
          style={{ fontFamily: "'Syne', sans-serif" }}
        >
          {feat.title}
        </h3>
        <p className="text-[var(--muted)] text-sm leading-relaxed font-medium">{feat.desc}</p>
      </motion.div>
    </TiltCard>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export function FeaturesGrid() {
  const containerRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Lenis-style smooth scroll is often a separate setup; here we focus on
    // GSAP ScrollTrigger animations which work well with or without Lenis.

    const ctx = gsap.context(() => {
      // ── Title line reveal ──────────────────────────────────────────────
      if (titleRef.current) {
        const lines = titleRef.current.querySelectorAll<HTMLElement>(".title-line");
        gsap.fromTo(
          lines,
          { y: 50, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.15,
            duration: 0.8,
            ease: "power4.out",
            scrollTrigger: {
              trigger: titleRef.current,
              start: "top 85%",
              toggleActions: "play none none reverse",
            },
          }
        );
      }

      // ── Subtitle line reveal ───────────────────────────────────────────
      const subtitle = containerRef.current?.querySelector<HTMLElement>(".subtitle-line");
      if (subtitle) {
        gsap.fromTo(
          subtitle,
          { y: 30, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: subtitle,
              start: "top 88%",
              toggleActions: "play none none reverse",
            },
          }
        );
      }

      // ── Card corner push-in animation ─────────────────────────────────
      // Each card starts off-screen bottom-right (translateX +150, translateY +150)
      // with rotation and sub-scale, then animates to its natural position.
      const cards = gridRef.current?.querySelectorAll<HTMLElement>(".feature-card");
      if (cards && cards.length > 0) {
        // Set initial state for ALL cards immediately (no flicker)
        gsap.set(cards, {
          x: 150,
          y: 150,
          rotation: (i) => 5 + (i % 3) * 2,   // 5°, 7°, 9° cycling
          scale: 0.88,
          opacity: 0,
          transformOrigin: "bottom right",
        });

        // Create a single timeline per scroll trigger so they sequence nicely
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 78%",
            toggleActions: "play none none reverse",
          },
        });

        cards.forEach((card, i) => {
          tl.to(
            card,
            {
              x: 0,
              y: 0,
              rotation: 0,
              scale: 1,
              opacity: 1,
              duration: 0.8,
              ease: "expo.out",
            },
            i * 0.1
          );
        });
      }

      // ── Horizontal rule decorations ────────────────────────────────────
      const dividers = containerRef.current?.querySelectorAll<HTMLElement>(".animated-divider");
      dividers?.forEach((d) => {
        gsap.fromTo(
          d,
          { scaleX: 0, transformOrigin: "left center" },
          {
            scaleX: 1,
            duration: 1.2,
            ease: "power3.inOut",
            scrollTrigger: {
              trigger: d,
              start: "top 90%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <>
      {/* Google Fonts – Syne for display, JetBrains Mono for code feel */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap');

        .feature-card {
          --shadow-opacity: 0;
          filter: drop-shadow(0 20px 40px rgba(var(--accent-rgb), calc(var(--shadow-opacity, 0) * 0.15)));
        }

        .feature-card:hover {
          z-index: 10;
        }

        /* Perspective wrapper for the whole grid */
        .grid-perspective {
          perspective: 1200px;
        }

        /* Floating particle dots */
        @keyframes floatDot {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.6; }
          50%       { transform: translateY(-12px) scale(1.2); opacity: 1; }
        }
        .dot-float { animation: floatDot var(--dur, 3s) ease-in-out infinite; }

        /* Animated moving gradient text (Safari & WebKit compatible) */
        @keyframes shimmerModern {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        @keyframes shimmerWarfare {
          0%   { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .shimmer-modern {
          display: inline-block;
          padding-right: 0.04em;
          background: linear-gradient(
            90deg,
            var(--text) 0%,
            var(--accent) 25%,
            #ff4444 45%,
            var(--text) 65%,
            var(--accent) 85%,
            var(--text) 100%
          );
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmerModern 6s linear infinite;
        }
        .shimmer-warfare {
          display: inline-block;
          padding-right: 0.04em;
          background: linear-gradient(
            90deg,
            var(--accent) 0%,
            #ff6060 25%,
            #ff1a1a 50%,
            #ff8080 75%,
            var(--accent) 100%
          );
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmerWarfare 5s linear infinite;
        }
      `}</style>

      <section
        id="features"
        ref={containerRef}
        className="relative pb-40 pt-10 overflow-hidden bg-bg"
      >
        {/* Ambient background blobs */}
        <div
          className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full opacity-[0.08] blur-[120px] pointer-events-none"
          style={{ background: "radial-gradient(circle, var(--accent), transparent)" }}
        />
        <div
          className="absolute bottom-1/3 right-1/4 w-[500px] h-[500px] rounded-full opacity-[0.08] blur-[100px] pointer-events-none"
          style={{ background: "radial-gradient(circle, var(--accent), transparent)" }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10">
          {/* ── Section header ─────────────────────────────────────────── */}
          <div className="text-center mb-24 flex flex-col items-center justify-center">
            {/* Eyebrow */}
        

            <h2
              ref={titleRef}
              className="text-4xl sm:text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter uppercase mb-6 text-center w-full"
              style={{
                fontFamily: "'Syne', sans-serif",
                lineHeight: 0.92,
              }}
            >
              <span className="title-line shimmer-modern block mx-auto">Modern</span>
              <span className="title-line shimmer-warfare block mx-auto">Warfare.</span>
            </h2>

            <div className="animated-divider h-px max-w-xs mx-auto mb-8 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />

            <p
              className="subtitle-line text-muted text-xl max-w-2xl mx-auto leading-relaxed font-medium"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              We've automated the offensive security playbook to keep you ahead of
              sophisticated threats in real-time.
            </p>
          </div>

          {/* ── Feature grid ───────────────────────────────────────────── */}
          <div ref={gridRef} className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 grid-perspective">
            {features.map((feat, i) => (
              <FeatureCard key={i} feat={feat} index={i} />
            ))}
          </div>

          {/* ── Bottom CTA strip ───────────────────────────────────────── */}
          <div className="mt-20 flex flex-col sm:flex-row items-center justify-center gap-4">
            <motion.button
              className="px-8 py-4 rounded-full text-sm font-bold tracking-wider uppercase text-accent border border-accent/20 hover:border-accent/40 transition-colors"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                background: "rgba(var(--accent-rgb), 0.05)",
                backdropFilter: "blur(10px)",
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              View All Features
            </motion.button>
            <motion.button
              className="px-8 py-4 rounded-full text-sm font-bold tracking-wider uppercase text-bg hover:shadow-accent transition-shadow"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                background: "linear-gradient(135deg, var(--accent), #ff4d4d)",
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              Start Free Scan →
            </motion.button>
          </div>
        </div>
      </section>
    </>
  );
}