/**
 * Sentinel Security Fixer — Animated Landing Page
 * deps: gsap @studio-freight/lenis
 * fonts: Bebas Neue · Share Tech Mono · Syne  (add to index.html)
 */

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextPlugin }    from "gsap/TextPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import Lenis from "@studio-freight/lenis";
import { LandingFooter } from "../../components/pre_login/LandingFooter";

gsap.registerPlugin(ScrollTrigger, TextPlugin, MotionPathPlugin);

/* ─── helpers ─────────────────────────────────────── */

/** Wrap every character of text in a span for per-char animations */
function splitChars(el: HTMLElement) {
  const text = el.innerText;
  const words = text.split(/(\s+)/);
  el.innerHTML = words
    .map((part) => {
      if (part.trim() === "") {
        return `<span style="display:inline-block;width:.28em">&nbsp;</span>`;
      }
      const chars = part
        .split("")
        .map((ch) => `<span class="char" style="display:inline-block;will-change:transform,opacity">${ch}</span>`)
        .join("");
      return `<span style="display:inline-block;white-space:nowrap">${chars}</span>`;
    })
    .join("");
  return el.querySelectorAll<HTMLElement>(".char");
}

/** Wrap every word in overflow:hidden + inner span for masked reveals */
function splitWords(el: HTMLElement) {
  const text = el.innerText;
  el.innerHTML = text
    .split(" ")
    .map(
      (w) =>
        `<span style="overflow:hidden;display:inline-block;"><span class="word" style="display:inline-block;will-change:transform,opacity">${w}&nbsp;</span></span>`
    )
    .join("");
  return el.querySelectorAll<HTMLElement>(".word");
}

/* ─── data ────────────────────────────────────────── */
const FEATURES = [
  { icon: "⬡", title: "Real-Time Scanning",    body: "Sentinel continuously analyzes your code as you type or save, catching security vulnerabilities early in the development lifecycle.", accent: "var(--accent)" },
  { icon: "◈", title: "AI-Powered Fixes",       body: "Whenever a vulnerability is detected, Sentinel provides an automated, AI-generated code fix. Apply it instantly via Quick Fix actions.", accent: "#6366f1" },
  { icon: "◉", title: "Security Dashboard",     body: "Comprehensive view of your file's security posture — score, severity levels (Critical → Low), and actionable metrics at a glance.", accent: "#ef4444" },
  { icon: "◆", title: "Multi-Language Support", body: "First-class analysis for JavaScript, TypeScript, Python, Java, and PHP — with more languages shipping soon.", accent: "#f59e0b" },
];

const STEPS = [
  { num: "01", cmd: "open_file",        label: "Open a supported file", detail: ".js  .ts  .py  .java  .php"    },
  { num: "02", cmd: "scan --watch",     label: "Sentinel auto-scans",   detail: "Squiggly lines mark every vuln" },
  { num: "03", cmd: "hover --inspect",  label: "Inspect the finding",   detail: "Severity · CWE · description"  },
  { num: "04", cmd: "fix --apply",      label: "Apply AI fix",          detail: "Ctrl+.  →  Apply Sentinel Fix"  },
  { num: "05", cmd: "dashboard --open", label: "Review dashboard",      detail: "Score · trends · full report"  },
];

const LANGS      = ["JavaScript", "TypeScript", "Python", "Java", "PHP"];
const SEVERITIES = [
  { label: "CRITICAL", color: "#ef4444", w: 65 },
  { label: "HIGH",     color: "#f97316", w: 48 },
  { label: "MEDIUM",   color: "#f59e0b", w: 32 },
  { label: "LOW",      color: "#3b82f6", w: 18 },
];

/* ═══════════════════════════════════════════════════
   COMPONENT
═══════════════════════════════════════════════════ */
export default function Extension() {
  const [isMobile, setIsMobile] = React.useState(typeof window !== "undefined" ? window.innerWidth < 768 : false);
  const wrapRef      = useRef<HTMLDivElement>(null);
  const heroRef      = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const heroSubRef   = useRef<HTMLParagraphElement>(null);
  const glitchRef    = useRef<HTMLSpanElement>(null);
  const noiseRef     = useRef<HTMLCanvasElement>(null);

  /* ── film-grain noise ── */
  useEffect(() => {
    const canvas = noiseRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let raf: number;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const draw = () => {
      const d = ctx.createImageData(canvas.width, canvas.height);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random() * 255 * 0.045;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
        d.data[i + 3] = 255;
      }
      ctx.putImageData(d, 0, 0);
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);



  /* ── Lenis ── */
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.075, smoothWheel: true });
    const tick  = (t: number) => { lenis.raf(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);
    return () => lenis.destroy();
  }, []);

  /* ── Responsive check ── */
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* ══════════════════════════════════════════════
     ALL GSAP ANIMATIONS
  ══════════════════════════════════════════════ */
  useEffect(() => {
    const ctx = gsap.context(() => {

      /* ── 1. HERO char-split entrance ── */
      const titleChars = splitChars(heroTitleRef.current!);
      const subWords   = splitWords(heroSubRef.current!);

      gsap.timeline({ defaults: { ease: "expo.out" } })
        .from(".sentinel-badge", { opacity: 0, y: -24, duration: 0.7 })
        .from(titleChars, {
          opacity: 0, y: 100, rotateX: -90,
          transformOrigin: "50% 50% -30px",
          stagger: { each: 0.022, from: "random" },
          duration: 1, ease: "expo.out",
        }, "-=0.2")
        .from(subWords, {
          opacity: 0, y: 40, stagger: 0.04, duration: 0.6, ease: "power3.out",
        }, "-=0.5")
        .from(".hero-cta", {
          opacity: 0, y: 28, scale: 0.88,
          stagger: 0.1, duration: 0.7, ease: "back.out(1.8)",
        }, "-=0.35")
        .fromTo(".scan-bar-inner",
          { width: "0%", opacity: 0 },
          { width: "78%", opacity: 1, duration: 1.6, ease: "power3.out" },
        "-=0.4");

      /* ── 2. Glitch loop ── */
      gsap.timeline({ repeat: -1, repeatDelay: gsap.utils.random(3, 7) })
        .to(glitchRef.current, { skewX: 16, x: 7,  duration: 0.06, ease: "none" })
        .to(glitchRef.current, { skewX: -9, x: -5, duration: 0.06 })
        .to(glitchRef.current, { skewX: 0,  x: 0,  duration: 0.09 })
        .to(glitchRef.current, { opacity: 0, duration: 0.04 })
        .to(glitchRef.current, { opacity: 1, duration: 0.04 });

      /* ── 3. Scan line ── */
      gsap.to(".scan-line", { y: "100vh", duration: 3, ease: "none", repeat: -1, delay: 0.5 });

      /* ── 4. Hero parallax BG word ── */
      gsap.to(".parallax-bg-text", {
        scrollTrigger: { trigger: heroRef.current, scrub: 2 },
        y: -220, ease: "none",
      });

      /* ── 5. Hero content fades + shrinks as it scrolls out ── */
      gsap.to(".hero-inner-wrap", {
        scrollTrigger: { trigger: heroRef.current, start: "top top", end: "bottom top", scrub: 1.2 },
        scale: 0.86, opacity: 0, y: -80, ease: "none",
      });

      /* ── 6. Marquee scrub behind steps ── */
      gsap.to(".marquee-track", {
        scrollTrigger: { trigger: ".steps-section", start: "top bottom", end: "bottom top", scrub: 1 },
        x: "-30%", ease: "none",
      });

      /* ── 7. SVG divider line draws left→right on scroll ── */
      document.querySelectorAll<SVGPathElement>(".divider-path").forEach((path) => {
        const len = path.getTotalLength?.() || 1100;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          scrollTrigger: { trigger: path.closest("section") as Element, start: "top 88%" },
          strokeDashoffset: 0, duration: 1.4, ease: "power2.out",
        });
      });

      /* ── 8. FEATURES clip-path eyebrow + word-split title ── */
      gsap.from(".features-eyebrow", {
        scrollTrigger: { trigger: ".features-section", start: "top 82%" },
        clipPath: "inset(0 100% 0 0)", opacity: 0, duration: 0.9, ease: "expo.out",
      });
      const featTitleEl = document.querySelector<HTMLElement>(".features-title");
      if (featTitleEl) {
        gsap.from(splitWords(featTitleEl), {
          scrollTrigger: { trigger: ".features-section", start: "top 78%" },
          y: "110%", stagger: 0.07, duration: 0.75, ease: "expo.out",
        });
      }

      /* 3-D rotateX card entrance */
      gsap.from(".feat-card", {
        scrollTrigger: { trigger: ".features-section", start: "top 72%", toggleActions: "play none none reverse" },
        opacity: 0, y: 90, rotateX: 22,
        transformPerspective: 900, transformOrigin: "top center",
        stagger: 0.13, duration: 1, ease: "expo.out",
      });

      /* accent bar width sweeps in */
      gsap.from(".feat-accent-bar", {
        scrollTrigger: { trigger: ".features-section", start: "top 68%" },
        scaleX: 0, transformOrigin: "left",
        stagger: 0.14, duration: 1, ease: "power3.out", delay: 0.3,
      });

      /* 3-D tilt on mouse-move */
      document.querySelectorAll<HTMLElement>(".feat-card").forEach((card) => {
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          const xP = ((e.clientX - r.left) / r.width  - 0.5) * 20;
          const yP = ((e.clientY - r.top)  / r.height - 0.5) * -20;
          gsap.to(card, { rotateY: xP, rotateX: yP, scale: 1.04, duration: 0.3, ease: "power2.out", transformPerspective: 600 });
        });
        card.addEventListener("mouseleave", () => {
          gsap.to(card, { rotateY: 0, rotateX: 0, scale: 1, duration: 0.55, ease: "expo.out" });
        });
      });

      /* ── 9. STEPS word-split title ── */
      const stepTitleEl = document.querySelector<HTMLElement>(".steps-title");
      if (stepTitleEl) {
        gsap.from(splitWords(stepTitleEl), {
          scrollTrigger: { trigger: ".steps-section", start: "top 80%" },
          y: "110%", stagger: 0.07, duration: 0.75, ease: "expo.out",
        });
      }

      /* step rows slide from left */
      gsap.from(".step-row", {
        scrollTrigger: { trigger: ".steps-section", start: "top 74%", toggleActions: "play none none reverse" },
        opacity: 0, x: -100, skewX: -4,
        stagger: 0.16, duration: 0.9, ease: "expo.out",
      });

      /* connector lines grow downward */
      gsap.from(".step-connector", {
        scrollTrigger: { trigger: ".steps-section", start: "top 70%" },
        scaleY: 0, transformOrigin: "top",
        stagger: 0.18, duration: 0.9, ease: "power3.out", delay: 0.5,
      });

      /* number circles spin-in */
      gsap.from(".step-num-circle", {
        scrollTrigger: { trigger: ".steps-section", start: "top 74%" },
        scale: 0, rotation: -180,
        stagger: 0.16, duration: 0.65, ease: "back.out(2)", delay: 0.1,
      });

      /* terminal cmd blocks wipe in */
      gsap.from(".step-cmd-block", {
        scrollTrigger: { trigger: ".steps-section", start: "top 74%" },
        clipPath: "inset(0 100% 0 0)",
        stagger: 0.18, duration: 0.8, ease: "power2.out", delay: 0.35,
      });

      /* ── 10. DASHBOARD ── */
      const dashTitleEl = document.querySelector<HTMLElement>(".dash-title");
      if (dashTitleEl) {
        gsap.from(splitWords(dashTitleEl), {
          scrollTrigger: { trigger: ".dashboard-section", start: "top 80%" },
          y: "110%", stagger: 0.07, duration: 0.75, ease: "expo.out",
        });
      }

      gsap.from(".dash-card", {
        scrollTrigger: { trigger: ".dashboard-section", start: "top 72%" },
        opacity: 0, y: 70, scale: 0.94, duration: 1, ease: "expo.out",
      });

      ScrollTrigger.create({
        trigger: ".dashboard-section",
        start: "top 65%", once: true,
        onEnter: () => {
          /* SVG arc draws itself */
          gsap.from(".score-arc", { strokeDashoffset: 414.69, duration: 2.6, ease: "power3.out" });
          /* count up */
          gsap.to(".score-num", { innerText: 94, snap: { innerText: 1 }, duration: 2.2, ease: "power2.out" });
          /* severity bar fills scale in */
          gsap.from(".sev-bar-fill", { scaleX: 0, transformOrigin: "left", stagger: 0.15, duration: 1, ease: "expo.out", delay: 0.3 });
          /* rows slide in from right */
          gsap.from(".sev-row", { opacity: 0, x: 50, stagger: 0.1, duration: 0.7, ease: "expo.out" });
        },
      });

      /* ── 11. LANGUAGES bounce pills ── */
      const langTitleEl = document.querySelector<HTMLElement>(".langs-title");
      if (langTitleEl) {
        gsap.from(splitWords(langTitleEl), {
          scrollTrigger: { trigger: ".langs-section", start: "top 82%" },
          y: "110%", stagger: 0.07, duration: 0.75, ease: "expo.out",
        });
      }

      gsap.from(".lang-pill", {
        scrollTrigger: { trigger: ".langs-section", start: "top 76%", toggleActions: "play none none reverse" },
        opacity: 0, scale: 0.35, y: 30, rotation: () => gsap.utils.random(-15, 15),
        stagger: { each: 0.08, from: "random" },
        duration: 0.7, ease: "back.out(2.5)",
      });

      /* ── 12. INSTALL clip-path slide-up ── */
      const installTitleEl = document.querySelector<HTMLElement>(".install-title-h2");
      if (installTitleEl) {
        gsap.from(splitWords(installTitleEl), {
          scrollTrigger: { trigger: ".install-section", start: "top 80%" },
          y: "110%", stagger: 0.07, duration: 0.75, ease: "expo.out",
        });
      }

      gsap.from(".install-card", {
        scrollTrigger: { trigger: ".install-section", start: "top 72%", toggleActions: "play none none reverse" },
        clipPath: "inset(100% 0 0 0)",
        opacity: 0, y: 40, stagger: 0.15, duration: 1.1, ease: "expo.out",
      });

      gsap.from(".install-li", {
        scrollTrigger: { trigger: ".install-section", start: "top 68%" },
        opacity: 0, x: -20, stagger: 0.055, duration: 0.5, ease: "power2.out", delay: 0.45,
      });

      /* ── 13. REQUIREMENTS flip in (rotateY) ── */
      const reqTitleEl = document.querySelector<HTMLElement>(".req-title");
      if (reqTitleEl) {
        gsap.from(splitWords(reqTitleEl), {
          scrollTrigger: { trigger: ".req-section", start: "top 82%" },
          y: "110%", stagger: 0.07, duration: 0.75, ease: "expo.out",
        });
      }

      gsap.from(".req-card", {
        scrollTrigger: { trigger: ".req-section", start: "top 76%", toggleActions: "play none none reverse" },
        opacity: 0, rotateY: 90, transformPerspective: 700, transformOrigin: "left center",
        stagger: 0.13, duration: 0.9, ease: "expo.out",
      });

      /* ── 14. Closing tagline char-by-char ── */
      const closingEl = document.querySelector<HTMLElement>(".closing-tagline");
      if (closingEl) {
        gsap.from(splitChars(closingEl), {
          scrollTrigger: { trigger: closingEl, start: "top 88%" },
          opacity: 0, y: 20,
          stagger: { each: 0.028, from: "start" },
          duration: 0.45, ease: "power2.out",
        });
      }

      /* ── 15. Magnetic hero buttons ── */
      document.querySelectorAll<HTMLElement>(".hero-cta").forEach((btn) => {
        btn.addEventListener("mousemove", (e) => {
          const r  = btn.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width  / 2);
          const dy = e.clientY - (r.top  + r.height / 2);
          gsap.to(btn, { x: dx * 0.3, y: dy * 0.3, duration: 0.35, ease: "power2.out" });
        });
        btn.addEventListener("mouseleave", () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.65, ease: "elastic.out(1, 0.5)" });
        });
      });

    }, wrapRef);

    return () => ctx.revert();
  }, []);

  /* ═══════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════ */
  return (
    <div ref={wrapRef} style={S.root} className="bg-bg text-text pt-20 extension-page">
      <style>{`
        @media (max-width: 768px) {
          .extension-page { font-size: 14px !important; }
          .extension-page section { padding: 60px 20px !important; }
          .extension-page .hero-section { min-height: auto !important; padding: 120px 20px 80px !important; }
          .extension-page .hero-title { fontSize: 56px !important; }
          .extension-page .hero-cta-row { flex-direction: column !important; }
          .extension-page .hero-cta-row button { width: 100% !important; }
          .extension-page .hero-scan-bar { flex-direction: column !important; align-items: flex-start !important; gap: 8px !important; }
          .extension-page .hero-scan-bar > div { width: 100% !important; }
          .extension-page .feat-grid { grid-template-columns: 1fr !important; }
          .extension-page .dash-card { padding: 32px 24px !important; gap: 32px !important; }
          .extension-page .dash-left svg { width: 120px !important; height: 120px !important; }
          .extension-page .score-num { fontSize: 42px !important; }
          .extension-page .req-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 12px !important; }
          .extension-page .marquee-track { font-size: 60px !important; }
        }
      `}</style>




      {/* Noise */}
      <canvas ref={noiseRef} style={S.noise} />

      {/* Scan line */}
      <div className="scan-line" style={S.scanLine} />

      {/* ──────────────────── HERO ──────────────────── */}
      <section ref={heroRef} style={S.hero} className="hero-section">
        <div className="parallax-bg-text" style={S.parallaxBg}>SENTINEL</div>

        <div className="hero-inner-wrap" style={S.heroInner}>
          <div className="sentinel-badge" style={S.badge}>
            <span style={{ color: "var(--accent)" }}>◉</span>
            &nbsp;AI-POWERED SECURITY&nbsp;
            <span style={{ color: "var(--accent)" }}>◉</span>
          </div>

          <h1 ref={heroTitleRef} style={S.heroTitle} className="hero-title">
            SECURE. DETECT.&nbsp;
            <span ref={glitchRef} style={{ color: "var(--accent)" }}>FIX.</span>
          </h1>

          <p ref={heroSubRef} style={S.heroSub}>
            Real-time vulnerability detection and AI-generated remediations wired directly into your VS Code workflow.
          </p>

          <div style={S.heroCTARow} className="hero-cta-row">
            <button className="hero-cta" style={{ ...S.ctaBtn, ...S.ctaPrimary }}>Install Extension →</button>
            <button className="hero-cta" style={{ ...S.ctaBtn, ...S.ctaGhost }}>View on GitHub</button>
          </div>

          <div className="hero-scan-bar" style={S.scanBar}>
            <span style={S.scanBarLabel}>Scanning: app.js</span>
            <div style={S.scanBarTrack}>
              <div className="scan-bar-inner" style={S.scanBarFill} />
            </div>
            <span style={{ ...S.scanBarLabel, color: "var(--accent)" }}>0 vulns</span>
          </div>
        </div>
      </section>

      {/* ──────────────────── FEATURES ──────────────────── */}
      <section className="features-section" style={S.section}>
        <DividerLine />
        <p className="features-eyebrow" style={S.eyebrow}>CAPABILITIES</p>
        <h2 className="features-title" style={S.sectionTitle}>What Sentinel does</h2>
        <div style={S.featGrid} className="feat-grid">
          {FEATURES.map((f, i) => (
            <div key={i} className="feat-card" style={{ ...S.card, borderColor: f.accent + "30" }}>
              <div className="feat-accent-bar" style={{ ...S.featAccentBar, background: f.accent }} />
              <span style={{ ...S.featIcon, color: f.accent }}>{f.icon}</span>
              <h3 style={S.cardTitle}>{f.title}</h3>
              <p style={S.cardBody}>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ──────────────────── STEPS ──────────────────── */}
      <section className="steps-section" style={{ ...S.section, position: "relative", overflow: "hidden" }}>
        {/* scrubbing bg marquee */}
        <div className="marquee-track" style={S.marqueeTrack}>
          {"SCAN · FIX · SECURE · DETECT · REPEAT · ".repeat(6)}
        </div>
        <DividerLine />
        <p style={S.eyebrow}>HOW IT WORKS</p>
        <h2 className="steps-title" style={S.sectionTitle}>Five steps to secure code</h2>
        <div style={S.stepsWrap}>
          {STEPS.map((s, i) => (
            <div key={i} style={{ display: "flex" }}>
              <div className="step-row" style={S.stepRow}>
                <div style={S.stepNumCol}>
                  <div className="step-num-circle" style={S.stepCircle}>{s.num}</div>
                  {i < STEPS.length - 1 && <div className="step-connector" style={S.stepConnector} />}
                </div>
                <div style={S.stepContent}>
                  <div className="step-cmd-block" style={S.stepCmd}>
                    <span style={{ color: "rgba(255,255,255,0.25)" }}>$</span>
                    &nbsp;sentinel&nbsp;
                    <span style={{ color: "var(--accent)" }}>{s.cmd}</span>
                  </div>
                  <div style={S.stepLabel}>{s.label}</div>
                  <div style={S.stepDetail}>{s.detail}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ──────────────────── DASHBOARD ──────────────────── */}
      <section className="dashboard-section" style={S.section}>
        <DividerLine />
        <p style={S.eyebrow}>SECURITY DASHBOARD</p>
        <h2 className="dash-title" style={S.sectionTitle}>Your posture at a glance</h2>
        <div className="dash-card" style={S.dashCard}>
          <div style={S.dashLeft} className="dash-left">
            <div style={{ position: "relative", width: 160, height: 160 }}>
              <svg width="160" height="160" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="66" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="12" />
                <circle
                  className="score-arc"
                  cx="80" cy="80" r="66"
                  fill="none" stroke="var(--accent)" strokeWidth="12"
                  strokeDasharray="414.69" strokeDashoffset="414.69"
                  strokeLinecap="round"
                  transform="rotate(-90 80 80)"
                />
              </svg>
              <div style={S.scoreCenter}>
                <div className="score-num" style={S.scoreNum}>0</div>
                <div style={S.scoreLabel}>SCORE</div>
              </div>
            </div>
            <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "var(--muted)", marginTop: 8 }}>Security Health Index</div>
          </div>
          <div style={S.dashRight}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: "var(--muted)", marginBottom: 24, letterSpacing: "0.1em", textTransform: "uppercase" as const }}>
              Finding Severity
            </div>
            {SEVERITIES.map((sv, i) => (
              <div key={i} className="sev-row" style={S.sevRow}>
                <span style={{ fontSize: 11, letterSpacing: "0.1em", color: sv.color, width: 64, flexShrink: 0 }}>{sv.label}</span>
                <div style={S.sevTrack}>
                  <div className="sev-bar-fill" style={{ height: "100%", borderRadius: 2, width: `${sv.w}%`, background: sv.color }} />
                </div>
                <span style={{ fontSize: 12, color: "var(--muted)", width: 24, textAlign: "right" as const }}>{sv.w}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────── LANGUAGES ──────────────────── */}
      <section className="langs-section" style={S.section}>
        <DividerLine />
        <p style={S.eyebrow}>LANGUAGE SUPPORT</p>
        <h2 className="langs-title" style={S.sectionTitle}>Multi-language analysis</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          {LANGS.map((l, i) => (
            <div key={i} className="lang-pill" style={S.langPill}>
              <span style={S.langDot} />{l}
            </div>
          ))}
          <div className="lang-pill" style={{ ...S.langPill, color: "var(--muted)", borderStyle: "dashed" }}>
            + more soon
          </div>
        </div>
      </section>

      {/* ──────────────────── INSTALL ──────────────────── */}
      <section className="install-section" style={S.section}>
        <DividerLine />
        <p className="install-heading" style={S.eyebrow}>INSTALLATION</p>
        <h2 className="install-title-h2" style={S.sectionTitle}>Three ways to get started</h2>
        <div style={S.installGrid}>
          {[
            { tag: "RECOMMENDED", title: "VS Code Marketplace", tagColor: "var(--accent)", steps: ["Open VS Code Extensions  Ctrl+Shift+X", 'Search "Sentinel Security Fixer"', "Click Install"] },
            { tag: "MANUAL",      title: "Install from VSIX",   tagColor: "#6366f1",       steps: ["Download the .vsix from Releases", "Extensions → ⋯ → Install from VSIX", "Restart VS Code if prompted"] },
            { tag: "DEV",         title: "Local Development",   tagColor: "#f59e0b",       steps: ["Clone repo  →  open sentinel-vscode", "npm install", "Press F5 to launch debug window"] },
          ].map((c, i) => (
            <div key={i} className="install-card" style={S.card}>
              <span style={{ ...S.installTag, color: c.tagColor, borderColor: c.tagColor + "44" }}>{c.tag}</span>
              <h3 style={{ ...S.cardTitle, marginBottom: 20 }}>{c.title}</h3>
              <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {c.steps.map((step, j) => (
                  <li key={j} className="install-li" style={S.installLi}>
                    <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 22, lineHeight: 1, flexShrink: 0, color: c.tagColor }}>{j + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* ──────────────────── REQUIREMENTS ──────────────────── */}
      <section className="req-section" style={{ ...S.section, paddingBottom: 120 }}>
        <DividerLine />
        <p style={S.eyebrow}>SYSTEM REQUIREMENTS</p>
        <h2 className="req-title" style={S.sectionTitle}>What you need</h2>
        <div style={S.reqGrid} className="req-grid">
          {[
            { label: "OS",      value: "Windows · macOS · Linux", icon: "▣" },
            { label: "Python",  value: "3.8 or higher in PATH",   icon: "⬡" },
            { label: "Node.js", value: "14.x or higher",          icon: "◈" },
            { label: "VS Code", value: "v1.70.0 or higher",       icon: "◉" },
          ].map((r, i) => (
            <div key={i} className="req-card" style={{ ...S.card, textAlign: "center" as const, padding: "28px 24px" }}>
              <span style={{ display: "block", fontSize: 26, color: "var(--accent)", marginBottom: 10 }}>{r.icon}</span>
              <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 11, color: "var(--muted)", letterSpacing: "0.15em", marginBottom: 6 }}>{r.label}</div>
              <div style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.5 }}>{r.value}</div>
            </div>
          ))}
        </div>
        <div className="closing-tagline" style={S.closing}>
          <span style={{ color: "var(--accent)" }}>◉</span>
          &nbsp;Secure your code at the speed of thought&nbsp;
          <span style={{ color: "var(--accent)" }}>◉</span>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}

/* ── small reusable divider ── */
function DividerLine() {
  return (
    <svg style={{ position: "absolute", top: 0, left: 40, right: 40, width: "calc(100% - 80px)", height: 2, overflow: "visible", display: "block" }} viewBox="0 0 1100 2" preserveAspectRatio="none">
      <path className="divider-path" d="M0 1 L1100 1" stroke="rgba(255,255,255,0.08)" strokeWidth="1" fill="none" />
    </svg>
  );
}

/* ═══════════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════════ */
const S: Record<string, React.CSSProperties> = {
  root: { fontFamily: "'Share Tech Mono',monospace", overflowX: "hidden", position: "relative" },



  noise:    { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999, opacity: 0.2, mixBlendMode: "overlay" },
  scanLine: { position: "fixed", top: 0, left: 0, width: "100%", height: 2, background: "linear-gradient(90deg,transparent,rgba(var(--accent-rgb),0.35),transparent)", zIndex: 9998, pointerEvents: "none" },

  hero:        { position: "relative", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", borderBottom: "1px solid rgba(255,255,255,0.05)" },
  parallaxBg:  { position: "absolute", fontFamily: "'Bebas Neue',sans-serif", fontSize: "clamp(120px,22vw,340px)", color: "rgba(255,255,255,0.02)", letterSpacing: "0.04em", userSelect: "none", pointerEvents: "none", top: "50%", left: "50%", transform: "translate(-50%,-50%)", whiteSpace: "nowrap", zIndex: 0 },
  heroInner:   { position: "relative", zIndex: 2, maxWidth: 860, padding: "0 40px", textAlign: "center", willChange: "transform,opacity" },
  badge:       { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, letterSpacing: "0.2em", color: "var(--muted)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 2, padding: "6px 16px", marginBottom: 32, background: "rgba(255,255,255,0.03)" },
  heroTitle:   { fontFamily: "'Bebas Neue',sans-serif", fontSize: "clamp(64px,12vw,160px)", lineHeight: 0.92, letterSpacing: "0.02em", margin: "0 0 28px", color: "var(--text)" },
  heroSub:     { fontSize: 16, lineHeight: 1.75, color: "var(--muted)", marginBottom: 40 },
  heroCTARow:  { display: "flex", gap: 16, justifyContent: "center", marginBottom: 56, flexWrap: "wrap" },
  ctaBtn:      { fontFamily: "'Share Tech Mono',monospace", fontSize: 13, letterSpacing: "0.12em", padding: "14px 32px", border: "1px solid", borderRadius: 2, cursor: "pointer", willChange: "transform" },
  ctaPrimary:  { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)", boxShadow: "0 0 32px rgba(var(--accent-rgb),0.3)" },
  ctaGhost:    { background: "transparent", color: "var(--text)", borderColor: "rgba(255,255,255,0.2)" },
  scanBar:     { display: "flex", alignItems: "center", gap: 14, background: "var(--surface)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 4, padding: "10px 18px", fontSize: 11, letterSpacing: "0.1em", color: "var(--muted)" },
  scanBarLabel:{ whiteSpace: "nowrap", fontSize: 11 },
  scanBarTrack:{ flex: 1, height: 3, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" },
  scanBarFill: { height: "100%", width: "0%", background: "linear-gradient(90deg,var(--accent),#00cfff)", borderRadius: 2 },

  section:     { padding: "100px 40px", maxWidth: 1100, margin: "0 auto", position: "relative" },
  eyebrow:     { fontFamily: "'Share Tech Mono',monospace", fontSize: 11, letterSpacing: "0.25em", color: "var(--accent)", marginBottom: 12 },
  sectionTitle:{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "clamp(42px,6vw,80px)", letterSpacing: "0.03em", color: "var(--text)", margin: "0 0 60px", lineHeight: 1 },

  marqueeTrack:{ position: "absolute", top: "50%", left: 0, fontFamily: "'Bebas Neue',sans-serif", fontSize: 120, color: "rgba(255,255,255,0.015)", whiteSpace: "nowrap", letterSpacing: "0.06em", pointerEvents: "none", zIndex: 0, transform: "translateY(-50%)", willChange: "transform" },

  card:        { background: "var(--card)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 4, padding: "32px 28px", position: "relative", overflow: "hidden", willChange: "transform" },
  featGrid:    { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 24 },
  featAccentBar:{ position: "absolute", top: 0, left: 0, width: "100%", height: 2, willChange: "transform" },
  featIcon:    { display: "block", fontSize: 28, marginBottom: 16 },
  cardTitle:   { fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, color: "var(--text)", marginBottom: 10 },
  cardBody:    { fontSize: 13, lineHeight: 1.7, color: "var(--muted)" },

  stepsWrap:   { maxWidth: 680, marginLeft: "auto", marginRight: "auto", position: "relative", zIndex: 1 },
  stepRow:     { display: "flex", gap: 28, width: "100%", willChange: "transform,opacity" },
  stepNumCol:  { display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 },
  stepCircle:  { width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.12)", background: "var(--surface)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Share Tech Mono',monospace", fontSize: 12, color: "var(--accent)", letterSpacing: "0.05em", flexShrink: 0, willChange: "transform" },
  stepConnector:{ width: 1, flex: 1, minHeight: 32, background: "linear-gradient(to bottom,rgba(255,255,255,0.1),rgba(255,255,255,0.02))", margin: "4px 0", willChange: "transform" },
  stepContent: { paddingBottom: 40, paddingTop: 8 },
  stepCmd:     { fontFamily: "'Share Tech Mono',monospace", fontSize: 13, color: "var(--muted)", marginBottom: 6, background: "var(--surface)", padding: "4px 12px", borderRadius: 2, display: "inline-block", willChange: "clip-path" },
  stepLabel:   { fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 18, color: "var(--text)", marginBottom: 4, marginTop: 10 },
  stepDetail:  { fontSize: 12, color: "var(--muted)", letterSpacing: "0.08em" },

  dashCard:    { background: "var(--card)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, padding: "48px", display: "flex", gap: 64, alignItems: "center", flexWrap: "wrap", willChange: "transform,opacity" },
  dashLeft:    { display: "flex", flexDirection: "column", alignItems: "center", gap: 12 },
  scoreCenter: { position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" },
  scoreNum:    { fontFamily: "'Bebas Neue',sans-serif", fontSize: 56, color: "var(--accent)", lineHeight: 1 },
  scoreLabel:  { fontSize: 10, letterSpacing: "0.2em", color: "var(--muted)" },
  dashRight:   { flex: 1, minWidth: 260 },
  sevRow:      { display: "flex", alignItems: "center", gap: 12, marginBottom: 16, willChange: "transform,opacity" },
  sevTrack:    { flex: 1, height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" },

  langPill:    { display: "flex", alignItems: "center", gap: 10, border: "1px solid rgba(255,255,255,0.1)", borderRadius: 2, padding: "12px 24px", fontSize: 14, color: "var(--text)", letterSpacing: "0.08em", background: "var(--surface)", willChange: "transform,opacity" },
  langDot:     { width: 6, height: 6, borderRadius: "50%", background: "var(--accent)", boxShadow: "0 0 6px var(--accent)" },

  installGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 24 },
  installTag:  { display: "inline-block", fontSize: 10, letterSpacing: "0.2em", border: "1px solid", borderRadius: 2, padding: "3px 10px", marginBottom: 16 },
  installLi:   { display: "flex", gap: 12, fontSize: 13, color: "var(--muted)", lineHeight: 1.6, marginBottom: 10, alignItems: "flex-start", willChange: "transform,opacity" },

  reqGrid:     { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 20, marginBottom: 80 },

  closing:     { textAlign: "center", fontFamily: "'Share Tech Mono',monospace", fontSize: 13, letterSpacing: "0.18em", color: "var(--muted)", paddingTop: 40, borderTop: "1px solid rgba(255,255,255,0.06)" },
};