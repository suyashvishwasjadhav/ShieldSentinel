import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextPlugin } from "gsap/TextPlugin";
import Lenis from "@studio-freight/lenis";
import { LandingFooter } from "../../components/pre_login/LandingFooter";

gsap.registerPlugin(ScrollTrigger, TextPlugin);

/* ─────────────────────────────────────────────
   DATA
───────────────────────────────────────────── */
const FEATURES = [
  {
    icon: "⬡",
    title: "Real-Time Scanning",
    body: "Sentinel continuously analyzes your code as you type or save, catching security vulnerabilities early in the development lifecycle.",
    accent: "var(--accent)", // matched main accent
  },
  {
    icon: "◈",
    title: "AI-Powered Fixes",
    body: "Whenever a vulnerability is detected, Sentinel provides an automated, AI-generated code fix. Apply it instantly via Quick Fix actions.",
    accent: "#6366f1", // indigo accent to match some app parts
  },
  {
    icon: "◉",
    title: "Security Dashboard",
    body: "Comprehensive view of your file's security posture — score, severity levels (Critical → Low), and actionable metrics at a glance.",
    accent: "#ef4444", // red/danger
  },
  {
    icon: "◆",
    title: "Multi-Language Support",
    body: "First-class analysis for JavaScript, TypeScript, Python, Java, and PHP — with more languages shipping soon.",
    accent: "#f59e0b", // yellow/warning
  },
];

const STEPS = [
  { num: "01", cmd: "open_file", label: "Open a supported file", detail: ".js  .ts  .py  .java  .php" },
  { num: "02", cmd: "scan --watch", label: "Sentinel auto-scans", detail: "Squiggly lines mark every vuln" },
  { num: "03", cmd: "hover --inspect", label: "Inspect the finding", detail: "Severity · CWE · description" },
  { num: "04", cmd: "fix --apply", label: "Apply AI fix", detail: "Ctrl+.  →  Apply Sentinel Fix" },
  { num: "05", cmd: "dashboard --open", label: "Review dashboard", detail: "Score · trends · full report" },
];

const LANGS = ["JavaScript", "TypeScript", "Python", "Java", "PHP"];
const SEVERITIES = [
  { label: "CRITICAL", color: "#ef4444", w: 65 },
  { label: "HIGH",     color: "#f97316", w: 48 },
  { label: "MEDIUM",   color: "#f59e0b", w: 32 },
  { label: "LOW",      color: "#3b82f6", w: 18 },
];

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
export default function Extension() {
  const wrapRef    = useRef<HTMLDivElement>(null);
  const heroRef    = useRef<HTMLDivElement>(null);
  const titleRef   = useRef<HTMLHeadingElement>(null);
  const subtitleRef= useRef<HTMLParagraphElement>(null);
  const scanBarRef = useRef<HTMLDivElement>(null);
  const glitchRef  = useRef<HTMLSpanElement>(null);
  const noiseRef   = useRef<HTMLCanvasElement>(null);

  /* ── Noise canvas ── */
  useEffect(() => {
    const canvas = noiseRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    let frame = 0;
    let raf: number;
    const draw = () => {
      const imgData = ctx.createImageData(canvas.width, canvas.height);
      const buf = imgData.data;
      for (let i = 0; i < buf.length; i += 4) {
        const v = Math.random() * 255 * 0.05;
        buf[i]   = v; buf[i+1] = v; buf[i+2] = v;
        buf[i+3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      frame++;
      if (frame % 2 === 0) raf = requestAnimationFrame(draw);
      else raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ── Lenis smooth scroll ── */
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    const onRaf = (time: number) => { lenis.raf(time); requestAnimationFrame(onRaf); };
    requestAnimationFrame(onRaf);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);
    return () => lenis.destroy();
  }, []);

  /* ── GSAP animations ── */
  useEffect(() => {
    const ctx = gsap.context(() => {

      /* --- hero entrance --- */
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

      tl.from(".sentinel-badge", { opacity: 0, y: -20, duration: 0.6 })
        .from(titleRef.current, {
          opacity: 0, y: 80, skewY: 4, duration: 1, ease: "expo.out",
        }, "-=0.2")
        .from(".hero-line-2", {
          opacity: 0, y: 60, skewY: 3, duration: 0.9, ease: "expo.out",
        }, "-=0.65")
        .from(subtitleRef.current, { opacity: 0, y: 30, duration: 0.7 }, "-=0.4")
        .from(".hero-cta", { opacity: 0, y: 20, stagger: 0.12, duration: 0.6 }, "-=0.3")
        .from(".hero-scan-bar", { scaleX: 0, transformOrigin: "left", duration: 1.2, ease: "power3.out" }, "-=0.5");

      /* --- glitch loop --- */
      gsap.to(glitchRef.current, {
        skewX: () => gsap.utils.random(-4, 4),
        x:     () => gsap.utils.random(-4, 4),
        duration: 0.1,
        repeat: -1,
        repeatRefresh: true,
        yoyo: true,
        repeatDelay: gsap.utils.random(2, 5),
      });

      /* --- floating scan line --- */
      gsap.to(".scan-line", {
        y: "100vh",
        duration: 2.5,
        ease: "none",
        repeat: -1,
        delay: 1,
      });

      /* --- features cards --- */
      gsap.from(".feat-card", {
        scrollTrigger: { trigger: ".features-section", start: "top 75%", toggleActions: "play none none reverse" },
        opacity: 0, y: 70, rotateX: 12, stagger: 0.15, duration: 0.9, ease: "expo.out",
      });

      /* --- feature accent bars --- */
      gsap.from(".feat-accent", {
        scrollTrigger: { trigger: ".features-section", start: "top 70%" },
        scaleX: 0, transformOrigin: "left", stagger: 0.15, duration: 0.8, ease: "power3.out",
        delay: 0.3,
      });

      /* --- steps stagger --- */
      gsap.from(".step-row", {
        scrollTrigger: { trigger: ".steps-section", start: "top 75%", toggleActions: "play none none reverse" },
        opacity: 0, x: -80, stagger: 0.15, duration: 0.85, ease: "expo.out",
      });

      /* --- step connector lines grow --- */
      gsap.from(".step-connector", {
        scrollTrigger: { trigger: ".steps-section", start: "top 70%" },
        scaleY: 0, transformOrigin: "top", stagger: 0.18, duration: 0.7, ease: "power2.out",
        delay: 0.4,
      });

      /* --- dashboard score counter --- */
      ScrollTrigger.create({
        trigger: ".dashboard-section",
        start: "top 70%",
        once: true,
        onEnter: () => {
          gsap.to(".score-num", {
            innerText: 94,
            snap: { innerText: 1 },
            duration: 2.2,
            ease: "power2.out",
          });
          gsap.from(".sev-bar-fill", {
            scaleX: 0, transformOrigin: "left", stagger: 0.18, duration: 0.9, ease: "expo.out", delay: 0.3,
          });
          gsap.from(".sev-row", {
            opacity: 0, x: 40, stagger: 0.12, duration: 0.7, ease: "expo.out",
          });
        },
      });

      /* --- lang pills --- */
      gsap.from(".lang-pill", {
        scrollTrigger: { trigger: ".langs-section", start: "top 80%", toggleActions: "play none none reverse" },
        opacity: 0, scale: 0.7, stagger: 0.1, duration: 0.6, ease: "back.out(2)",
      });

      /* --- install tabs section heading --- */
      gsap.from(".install-heading", {
        scrollTrigger: { trigger: ".install-section", start: "top 75%", toggleActions: "play none none reverse" },
        opacity: 0, y: 50, duration: 0.8, ease: "expo.out",
      });
      gsap.from(".install-card", {
        scrollTrigger: { trigger: ".install-section", start: "top 68%", toggleActions: "play none none reverse" },
        opacity: 0, y: 60, stagger: 0.15, duration: 0.85, ease: "expo.out",
      });

      /* --- parallax hero bg text --- */
      gsap.to(".parallax-bg-text", {
        scrollTrigger: { trigger: heroRef.current, scrub: 1.5 },
        y: -180,
        ease: "none",
      });

      /* --- section titles reveal --- */
      gsap.utils.toArray<HTMLElement>(".reveal-title").forEach((el) => {
        gsap.from(el, {
          scrollTrigger: { trigger: el, start: "top 82%", toggleActions: "play none none reverse" },
          opacity: 0, y: 50, skewY: 2, duration: 0.9, ease: "expo.out",
        });
      });

    }, wrapRef);

    return () => ctx.revert();
  }, []);

  /* ─────────────────────────────────────────────
     RENDER
  ───────────────────────────────────────────── */
  return (
    <div ref={wrapRef} style={styles.root} className="bg-bg text-text pt-20">
      {/* Noise overlay */}
      <canvas ref={noiseRef} style={styles.noise} />

      {/* Scan line */}
      <div className="scan-line" style={styles.scanLine} />

      {/* ═══════════════════════ HERO ═══════════════════════ */}
      <section ref={heroRef} style={styles.hero}>
        {/* Huge bg text */}
        <div className="parallax-bg-text" style={styles.parallaxBg}>SENTINEL</div>

        <div style={styles.heroInner}>
          <div className="sentinel-badge" style={styles.badge}>
            <span style={{ color: "var(--accent)" }}>◉</span>&nbsp; AI-POWERED SECURITY &nbsp;<span style={{ color: "var(--accent)" }}>◉</span>
          </div>

          <h1 style={styles.heroTitle}>
            <span ref={titleRef} style={styles.heroLine1}>SECURE.</span>
            <span className="hero-line-2" style={styles.heroLine2}>
              DETECT.&nbsp;<span ref={glitchRef} style={{ color: "var(--accent)" }}>FIX.</span>
            </span>
          </h1>

          <p ref={subtitleRef} style={styles.heroSub}>
            Real-time vulnerability detection & AI-generated remediations,<br />
            wired directly into your VS&nbsp;Code workflow.
          </p>

          <div style={styles.heroCTARow}>
            <button className="hero-cta" style={{ ...styles.ctaBtn, ...styles.ctaBtnPrimary }}>
              Install Extension →
            </button>
            <button className="hero-cta" style={{ ...styles.ctaBtn, ...styles.ctaBtnGhost }}>
              View on GitHub
            </button>
          </div>

          {/* animated scan bar */}
          <div className="hero-scan-bar" style={styles.scanBar}>
            <span style={styles.scanBarLabel}>Scanning: app.js</span>
            <div style={styles.scanBarTrack}>
              <div ref={scanBarRef} style={styles.scanBarFill} />
            </div>
            <span style={{ ...styles.scanBarLabel, color: "var(--accent)" }}>0 vulns</span>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ FEATURES ═══════════════════════ */}
      <section className="features-section" style={styles.section}>
        <p className="reveal-title" style={styles.sectionEyebrow}>CAPABILITIES</p>
        <h2 className="reveal-title" style={styles.sectionTitle}>What Sentinel does</h2>

        <div style={styles.featGrid}>
          {FEATURES.map((f, i) => (
            <div key={i} className="feat-card" style={{ ...styles.featCard, borderColor: f.accent + "44" }}>
              <div className="feat-accent" style={{ ...styles.featAccent, background: f.accent }} />
              <span style={{ ...styles.featIcon, color: f.accent }}>{f.icon}</span>
              <h3 style={styles.featTitle}>{f.title}</h3>
              <p style={styles.featBody}>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════ STEPS ═══════════════════════ */}
      <section className="steps-section" style={{ ...styles.section, background: "rgba(0,0,0,0.2)" }}>
        <p className="reveal-title" style={styles.sectionEyebrow}>HOW IT WORKS</p>
        <h2 className="reveal-title" style={styles.sectionTitle}>Five steps to secure code</h2>

        <div style={styles.stepsWrap}>
          {STEPS.map((s, i) => (
            <div key={i} style={styles.stepOuter}>
              <div className="step-row" style={styles.stepRow}>
                {/* number col */}
                <div style={styles.stepNumCol}>
                  <div style={styles.stepNumCircle}>{s.num}</div>
                  {i < STEPS.length - 1 && (
                    <div className="step-connector" style={styles.stepConnector} />
                  )}
                </div>
                {/* content */}
                <div style={styles.stepContent}>
                  <div style={styles.stepCmd}>
                    <span style={styles.stepPrompt}>$</span>&nbsp;sentinel&nbsp;
                    <span style={{ color: "var(--accent)" }}>{s.cmd}</span>
                  </div>
                  <div style={styles.stepLabel}>{s.label}</div>
                  <div style={styles.stepDetail}>{s.detail}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════ DASHBOARD PREVIEW ═══════════════════════ */}
      <section className="dashboard-section" style={styles.section}>
        <p className="reveal-title" style={styles.sectionEyebrow}>SECURITY DASHBOARD</p>
        <h2 className="reveal-title" style={styles.sectionTitle}>Your posture at a glance</h2>

        <div style={styles.dashCard}>
          {/* Score ring */}
          <div style={styles.dashLeft}>
            <div style={styles.scoreRing}>
              <svg width="160" height="160" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r="66" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
                <circle
                  cx="80" cy="80" r="66"
                  fill="none" stroke="var(--accent)" strokeWidth="12"
                  strokeDasharray="414.69"
                  strokeDashoffset="24.88"
                  strokeLinecap="round"
                  transform="rotate(-90 80 80)"
                />
              </svg>
              <div style={styles.scoreCenter}>
                <div className="score-num" style={styles.scoreNum}>0</div>
                <div style={styles.scoreLabel}>SCORE</div>
              </div>
            </div>
            <div style={styles.scoreCaption}>Security Health Index</div>
          </div>

          {/* Severity bars */}
          <div style={styles.dashRight}>
            <div style={styles.dashRightTitle}>Finding Severity</div>
            {SEVERITIES.map((sv, i) => (
              <div key={i} className="sev-row" style={styles.sevRow}>
                <span style={{ ...styles.sevLabel, color: sv.color }}>{sv.label}</span>
                <div style={styles.sevTrack}>
                  <div
                    className="sev-bar-fill"
                    style={{ ...styles.sevFill, width: `${sv.w}%`, background: sv.color }}
                  />
                </div>
                <span style={styles.sevCount}>{sv.w}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════ LANGUAGES ═══════════════════════ */}
      <section className="langs-section" style={{ ...styles.section, background: "rgba(0,0,0,0.2)" }}>
        <p className="reveal-title" style={styles.sectionEyebrow}>LANGUAGE SUPPORT</p>
        <h2 className="reveal-title" style={styles.sectionTitle}>Multi-language analysis</h2>

        <div style={styles.langsRow}>
          {LANGS.map((l, i) => (
            <div key={i} className="lang-pill" style={styles.langPill}>
              <span style={styles.langDot} />
              {l}
            </div>
          ))}
          <div className="lang-pill" style={{ ...styles.langPill, ...styles.langPillMore }}>
            + more soon
          </div>
        </div>
      </section>

      {/* ═══════════════════════ INSTALL ═══════════════════════ */}
      <section className="install-section" style={styles.section}>
        <p className="install-heading reveal-title" style={styles.sectionEyebrow}>INSTALLATION</p>
        <h2 className="install-heading reveal-title" style={styles.sectionTitle}>Three ways to get started</h2>

        <div style={styles.installGrid}>
          {[
            {
              tag: "RECOMMENDED",
              title: "VS Code Marketplace",
              tagColor: "var(--accent)",
              steps: [
                "Open VS Code Extensions  Ctrl+Shift+X",
                'Search "Sentinel Security Fixer"',
                "Click Install",
              ],
            },
            {
              tag: "MANUAL",
              title: "Install from VSIX",
              tagColor: "#6366f1",
              steps: [
                "Download the .vsix from Releases",
                "Extensions → ⋯ → Install from VSIX",
                "Restart VS Code if prompted",
              ],
            },
            {
              tag: "DEV",
              title: "Local Development",
              tagColor: "#f59e0b",
              steps: [
                "Clone repo  →  open sentinel-vscode",
                "npm install",
                "Press F5 to launch debug window",
              ],
            },
          ].map((card, i) => (
            <div key={i} className="install-card" style={styles.installCard}>
              <span style={{ ...styles.installTag, color: card.tagColor, borderColor: card.tagColor + "44" }}>
                {card.tag}
              </span>
              <h3 style={styles.installTitle}>{card.title}</h3>
              <ol style={styles.installOl}>
                {card.steps.map((s, j) => (
                  <li key={j} style={styles.installLi}>
                    <span style={{ ...styles.installNum, color: card.tagColor }}>{j + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════ REQUIREMENTS ═══════════════════════ */}
      <section style={{ ...styles.section, background: "rgba(0,0,0,0.2)", paddingBottom: 120 }}>
        <p className="reveal-title" style={styles.sectionEyebrow}>SYSTEM REQUIREMENTS</p>
        <h2 className="reveal-title" style={styles.sectionTitle}>What you need</h2>

        <div style={styles.reqGrid}>
          {[
            { label: "OS", value: "Windows · macOS · Linux", icon: "▣" },
            { label: "Python", value: "3.8 or higher in PATH", icon: "⬡" },
            { label: "Node.js", value: "14.x or higher", icon: "◈" },
            { label: "VS Code", value: "v1.70.0 or higher", icon: "◉" },
          ].map((r, i) => (
            <div key={i} className="feat-card" style={{ ...styles.reqCard }}>
              <span style={{ ...styles.featIcon, color: "var(--accent)", fontSize: 24 }}>{r.icon}</span>
              <div style={styles.reqLabel}>{r.label}</div>
              <div style={styles.reqValue}>{r.value}</div>
            </div>
          ))}
        </div>

        {/* closing tagline */}
        <div style={styles.closingLine}>
          <span style={{ color: "var(--accent)" }}>◉</span>
          &nbsp;Secure your code at the speed of thought&nbsp;
          <span style={{ color: "var(--accent)" }}>◉</span>
        </div>
      </section>
      
      <LandingFooter />
    </div>
  );
}

/* ─────────────────────────────────────────────
   STYLES
───────────────────────────────────────────── */
const styles: Record<string, React.CSSProperties> = {
  root: {
    fontFamily: "'Share Tech Mono', monospace",
    overflowX: "hidden",
    position: "relative",
  },
  noise: {
    position: "fixed",
    inset: 0,
    pointerEvents: "none",
    zIndex: 9999,
    opacity: 0.2,
    mixBlendMode: "overlay",
  },
  scanLine: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: 2,
    background: "linear-gradient(90deg, transparent, rgba(var(--accent-rgb), 0.3), transparent)",
    zIndex: 9998,
    pointerEvents: "none",
  },

  /* ── HERO ── */
  hero: {
    position: "relative",
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  parallaxBg: {
    position: "absolute",
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: "clamp(120px, 22vw, 340px)",
    color: "rgba(255,255,255,0.02)",
    letterSpacing: "0.04em",
    userSelect: "none",
    pointerEvents: "none",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    whiteSpace: "nowrap",
    zIndex: 0,
  },
  heroInner: {
    position: "relative",
    zIndex: 2,
    maxWidth: 860,
    padding: "0 40px",
    textAlign: "center",
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.2em",
    color: "var(--text)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 2,
    padding: "6px 16px",
    marginBottom: 32,
    background: "rgba(255,255,255,0.03)",
  },
  heroTitle: {
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: "clamp(72px, 13vw, 180px)",
    lineHeight: 0.92,
    letterSpacing: "0.02em",
    margin: "0 0 28px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  heroLine1: { display: "block", color: "var(--text)" },
  heroLine2: { display: "block", color: "var(--text)" },
  heroSub: {
    fontSize: 16,
    lineHeight: 1.75,
    color: "var(--muted)",
    marginBottom: 40,
  },
  heroCTARow: {
    display: "flex",
    gap: 16,
    justifyContent: "center",
    marginBottom: 56,
    flexWrap: "wrap",
  },
  ctaBtn: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 13,
    letterSpacing: "0.12em",
    padding: "14px 32px",
    border: "1px solid",
    borderRadius: 2,
    cursor: "pointer",
    transition: "transform 0.2s, box-shadow 0.2s",
  },
  ctaBtnPrimary: {
    background: "var(--accent)",
    color: "#fff",
    borderColor: "var(--accent)",
    boxShadow: "0 0 32px rgba(var(--accent-rgb), 0.3)",
  },
  ctaBtnGhost: {
    background: "transparent",
    color: "var(--text)",
    borderColor: "rgba(255,255,255,0.2)",
  },
  scanBar: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    background: "var(--surface)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 4,
    padding: "10px 18px",
    fontSize: 11,
    letterSpacing: "0.1em",
    color: "var(--muted)",
  },
  scanBarLabel: { whiteSpace: "nowrap", fontSize: 11 },
  scanBarTrack: {
    flex: 1,
    height: 3,
    background: "rgba(255,255,255,0.1)",
    borderRadius: 2,
    overflow: "hidden",
  },
  scanBarFill: {
    height: "100%",
    width: "78%",
    background: "linear-gradient(90deg, var(--accent), #00cfff)",
    borderRadius: 2,
  },

  /* ── SECTION BASE ── */
  section: {
    padding: "100px 40px",
    maxWidth: 1100,
    margin: "0 auto",
    position: "relative",
  },
  sectionEyebrow: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.25em",
    color: "var(--accent)",
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: "clamp(42px, 6vw, 80px)",
    letterSpacing: "0.03em",
    color: "var(--text)",
    margin: "0 0 60px",
    lineHeight: 1,
  },

  /* ── FEATURES ── */
  featGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: 24,
  },
  featCard: {
    background: "var(--card)",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: 4,
    padding: "32px 28px",
    position: "relative",
    overflow: "hidden",
    transition: "transform 0.3s",
  },
  featAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: 2,
  },
  featIcon: {
    display: "block",
    fontSize: 28,
    marginBottom: 16,
  },
  featTitle: {
    fontFamily: "'Syne', sans-serif",
    fontWeight: 700,
    fontSize: 16,
    color: "var(--text)",
    marginBottom: 10,
  },
  featBody: {
    fontSize: 13,
    lineHeight: 1.7,
    color: "var(--muted)",
  },

  /* ── STEPS ── */
  stepsWrap: { maxWidth: 680, marginLeft: "auto", marginRight: "auto" },
  stepOuter: { display: "flex" },
  stepRow: {
    display: "flex",
    gap: 28,
    width: "100%",
  },
  stepNumCol: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    flexShrink: 0,
  },
  stepNumCircle: {
    width: 44,
    height: 44,
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.1)",
    background: "var(--surface)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 12,
    color: "var(--accent)",
    letterSpacing: "0.05em",
    flexShrink: 0,
  },
  stepConnector: {
    width: 1,
    flex: 1,
    minHeight: 32,
    background: "linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(255,255,255,0.02))",
    margin: "4px 0",
  },
  stepContent: {
    paddingBottom: 40,
    paddingTop: 8,
  },
  stepCmd: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 13,
    color: "var(--muted)",
    marginBottom: 6,
    background: "var(--surface)",
    padding: "4px 12px",
    borderRadius: 2,
    display: "inline-block",
  },
  stepPrompt: { color: "rgba(255,255,255,0.3)" },
  stepLabel: {
    fontFamily: "'Syne', sans-serif",
    fontWeight: 700,
    fontSize: 18,
    color: "var(--text)",
    marginBottom: 4,
    marginTop: 10,
  },
  stepDetail: {
    fontSize: 12,
    color: "var(--muted)",
    letterSpacing: "0.08em",
  },

  /* ── DASHBOARD ── */
  dashCard: {
    background: "var(--card)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 6,
    padding: "48px",
    display: "flex",
    gap: 64,
    alignItems: "center",
    flexWrap: "wrap",
  },
  dashLeft: { display: "flex", flexDirection: "column", alignItems: "center", gap: 12 },
  scoreRing: { position: "relative", width: 160, height: 160 },
  scoreCenter: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreNum: {
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: 56,
    color: "var(--accent)",
    lineHeight: 1,
  },
  scoreLabel: { fontSize: 10, letterSpacing: "0.2em", color: "var(--muted)" },
  scoreCaption: { fontSize: 11, letterSpacing: "0.15em", color: "var(--muted)" },
  dashRight: { flex: 1, minWidth: 260 },
  dashRightTitle: {
    fontFamily: "'Syne', sans-serif",
    fontWeight: 700,
    fontSize: 13,
    color: "var(--muted)",
    marginBottom: 24,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
  },
  sevRow: { display: "flex", alignItems: "center", gap: 12, marginBottom: 16 },
  sevLabel: { fontSize: 11, letterSpacing: "0.1em", width: 64, flexShrink: 0 },
  sevTrack: { flex: 1, height: 4, background: "rgba(255,255,255,0.05)", borderRadius: 2, overflow: "hidden" },
  sevFill: { height: "100%", borderRadius: 2 },
  sevCount: { fontSize: 12, color: "var(--muted)", width: 24, textAlign: "right" },

  /* ── LANGUAGES ── */
  langsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 16,
  },
  langPill: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 2,
    padding: "12px 24px",
    fontSize: 14,
    color: "var(--text)",
    letterSpacing: "0.08em",
    background: "var(--surface)",
  },
  langPillMore: {
    color: "var(--muted)",
    borderStyle: "dashed",
  },
  langDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "var(--accent)",
    boxShadow: "0 0 6px var(--accent)",
  },

  /* ── INSTALL ── */
  installGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 24,
  },
  installCard: {
    background: "var(--card)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 4,
    padding: "32px 28px",
  },
  installTag: {
    display: "inline-block",
    fontSize: 10,
    letterSpacing: "0.2em",
    border: "1px solid",
    borderRadius: 2,
    padding: "3px 10px",
    marginBottom: 16,
  },
  installTitle: {
    fontFamily: "'Syne', sans-serif",
    fontWeight: 800,
    fontSize: 18,
    color: "var(--text)",
    marginBottom: 20,
  },
  installOl: { listStyle: "none", padding: 0, margin: 0 },
  installLi: {
    display: "flex",
    gap: 12,
    fontSize: 13,
    color: "var(--muted)",
    lineHeight: 1.6,
    marginBottom: 10,
    alignItems: "flex-start",
  },
  installNum: {
    fontFamily: "'Bebas Neue', sans-serif",
    fontSize: 22,
    lineHeight: 1,
    flexShrink: 0,
  },

  /* ── REQUIREMENTS ── */
  reqGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: 20,
    marginBottom: 80,
  },
  reqCard: {
    background: "var(--card)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: 4,
    padding: "28px 24px",
    textAlign: "center",
  },
  reqLabel: {
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 11,
    color: "var(--muted)",
    letterSpacing: "0.15em",
    marginBottom: 8,
    marginTop: 10,
  },
  reqValue: { fontSize: 13, color: "var(--text)", lineHeight: 1.5 },

  /* ── CLOSING ── */
  closingLine: {
    textAlign: "center",
    fontFamily: "'Share Tech Mono', monospace",
    fontSize: 13,
    letterSpacing: "0.18em",
    color: "var(--muted)",
    paddingTop: 40,
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
};
