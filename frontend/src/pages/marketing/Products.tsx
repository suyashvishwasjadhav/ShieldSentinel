"use client";
// ─────────────────────────────────────────────────────────────────────────────
//  SentinelPage.tsx  –  Optimised + Enhanced
//  npm i gsap lenis lucide-react
// ─────────────────────────────────────────────────────────────────────────────
import React, {
  useEffect,
  useRef,
  useState,
  useLayoutEffect,
  useCallback,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TextPlugin }    from "gsap/TextPlugin";
import Lenis              from "lenis";

gsap.registerPlugin(ScrollTrigger, TextPlugin);
gsap.defaults({ force3D: true, overwrite: "auto" });

// ─── constants ───────────────────────────────────────────────────────────────
const STEPS = [
  { num: "01", title: "Install via npm",  cmd: "npm install -g sentinel-security",         desc: "Downloads the CLI and auto-creates a Python venv at ~/.sentinel/venv with all deps." },
  { num: "02", title: "Set API Key",      cmd: 'export OPENROUTER_API_KEY="sk-or-your-key"', desc: "Sentinel uses OpenRouter for AI analysis, patch generation, and chat features." },
  { num: "03", title: "Verify Install",   cmd: "sentinel",                                   desc: 'Opens the Sentinel shell. You should see the ASCII banner + "v0.2.0 — Production Ready".' },
];

const COMMANDS = [
  { cmd: "sentinel scan --url https://example.com", label: "Run First Scan" },
  { cmd: "sentinel patches",                         label: "AI Patch Generation" },
  { cmd: "sentinel chat",                            label: "Chat with AI" },
  { cmd: "sentinel compare <id1> <id2>",             label: "Compare Scans" },
  { cmd: "sentinel history",                         label: "View History" },
  { cmd: "sentinel doctor",                          label: "Health Check" },
];

const MODES = [
  { mode: "fast", speed: "~60–90 sec", desc: "Native engine only. Lightweight. Recommended default.",              color: "#39ff14" },
  { mode: "deep", speed: "~10 min",   desc: "Native + OWASP ZAP + Nikto. Full attack surface coverage.", color: "#00e5ff" },
];

const DOCKER_STACK = [
  { name: "Ubuntu",       ver: "22.04 LTS"  },
  { name: "Python",       ver: "3.10"        },
  { name: "Java (ZAP)",   ver: "OpenJDK 11"  },
  { name: "OWASP ZAP",    ver: "2.15.0"      },
  { name: "Nuclei",       ver: "3.3.0"       },
  { name: "Subfinder",    ver: "2.6.6"       },
  { name: "Node.js",      ver: "20.x"        },
  { name: "Sentinel CLI", ver: "0.2.0"       },
];

const PREREQS = [
  { req: "Node.js", ver: "v16+",   cmd: "node --version"   },
  { req: "npm",     ver: "v8+",    cmd: "npm --version"     },
  { req: "Python",  ver: "3.9+",   cmd: "python --version"  },
  { req: "pip",     ver: "Latest", cmd: "pip --version"     },
];

const MORPH_WORDS = ["SCANNER", "PATCHER", "ANALYST", "GUARDIAN", "SENTINEL"];

const TICKER_ITEMS = [
  "AI-Powered Patch Engine",
  "OWASP ZAP Integration",
  "CLI-First Workflow",
  "OpenRouter AI Chat",
  "Deep Scan Mode",
  "Scan History & Compare",
  "Docker Ready",
  "Zero Config",
  "Auto-Generates Fixes",
];

const DEMO_LINES: { type: "cmd" | "out" | "blank"; text: string; delay?: number }[] = [
  { type: "cmd",   text: "sentinel scan --url https://target.com --mode fast", delay: 900 },
  { type: "out",   text: "  ✦ Initialising scan engine …",   delay: 320 },
  { type: "out",   text: "  ✦ Scanning target.com …",        delay: 400 },
  { type: "out",   text: "  ✦ 3 vulnerabilities found",      delay: 340 },
  { type: "out",   text: "  ✦ Severity: 2 HIGH · 1 MEDIUM",  delay: 280 },
  { type: "blank", text: "",                                  delay: 500 },
  { type: "cmd",   text: "sentinel patches",                  delay: 800 },
  { type: "out",   text: "  ✦ Generating AI patches …",       delay: 360 },
  { type: "out",   text: "  ✦ Patch 1/3 — XSS in /search  [DONE]", delay: 320 },
  { type: "out",   text: "  ✦ Patch 2/3 — SQLi in /api     [DONE]", delay: 320 },
];

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%";

// ─── Canvas matrix rain ───────────────────────────────────────────────────────
function MatrixCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let W = 0, H = 0;
    let drops: number[] = [];
    const FS = 13;

    function resize() {
      W = canvas.width  = window.innerWidth;
      H = canvas.height = window.innerHeight;
      drops = Array(Math.floor(W / FS)).fill(1);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    let raf = 0, last = 0;
    // Cache the accent color to avoid layout thrashing in the draw loop
    const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || "#39ff14";

    function draw(ts: number) {
      raf = requestAnimationFrame(draw);
      if (ts - last < 85) return;
      last = ts;
      ctx.fillStyle = "rgba(0,0,0,0.055)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `${accentColor}22`;
      ctx.font = `${FS}px monospace`;
      for (let i = 0; i < drops.length; i++) {
        ctx.fillText(Math.random() > 0.5 ? "1" : "0", i * FS, drops[i] * FS);
        if (drops[i] * FS > H && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    }
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={ref} style={{ position:"fixed",inset:0,zIndex:0,opacity:.5,pointerEvents:"none" }} />;
}

function NoiseTexture() {
  return (
    <svg aria-hidden style={{ position:"fixed",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:900,opacity:.028,mixBlendMode:"overlay" }}>
      <filter id="sn"><feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch"/></filter>
      <rect width="100%" height="100%" filter="url(#sn)"/>
    </svg>
  );
}

function SplitChars({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={className} aria-label={text}>
      {text.split("").map((c, i) => (
        <span key={i} className="char" style={{ display: c === " " ? "inline" : "inline-block", willChange:"transform,opacity" }}>
          {c === " " ? "\u00a0" : c}
        </span>
      ))}
    </span>
  );
}

function ScrambleWord({ words, interval = 2600 }: { words: string[]; interval?: number }) {
  const [display, setDisplay] = useState(words[0]);
  const idx = useRef(0);
  const timer = useRef(0);

  const scrambleTo = useCallback((target: string) => {
    let iter = 0;
    clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      setDisplay(target.split("").map((c, i) =>
        i < iter ? c : CHARS[Math.floor(Math.random() * CHARS.length)]
      ).join(""));
      iter += 0.45;
      if (iter >= target.length) clearInterval(timer.current);
    }, 38);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      idx.current = (idx.current + 1) % words.length;
      scrambleTo(words[idx.current]);
    }, interval);
    return () => { clearInterval(id); clearInterval(timer.current); };
  }, [words, interval, scrambleTo]);

  return <span style={{ color:"var(--cyan)", fontVariantNumeric:"tabular-nums", letterSpacing:".04em" }}>{display}</span>;
}

function Ticker() {
  const items = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="ticker-wrap">
      <div className="ticker-track">
        {items.map((t, i) => (
          <span key={i} className="ticker-item">
            <span className="ticker-dot">◆</span>{t}
          </span>
        ))}
      </div>
    </div>
  );
}

function HeroCLI() {
  const [lines, setLines] = useState<typeof DEMO_LINES[0][]>([]);
  const [cursorOn, setCursorOn] = useState(true);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let li = 0;
    let tid: ReturnType<typeof setTimeout>;

    function addLine() {
      if (li >= DEMO_LINES.length) {
        setTimeout(() => { setLines([]); li = 0; tid = setTimeout(addLine, 600); }, 1800);
        return;
      }
      const line = DEMO_LINES[li++];
      setLines(prev => [...prev, line]);
      if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
      tid = setTimeout(addLine, line.delay ?? 350);
    }

    const start = setTimeout(addLine, 900);
    const blink = setInterval(() => setCursorOn(c => !c), 520);
    return () => { clearTimeout(start); clearTimeout(tid); clearInterval(blink); };
  }, []);

  return (
    <div className="hero-cli">
      <div className="cli-titlebar">
        <span className="cli-dot" style={{ background:"#ff5f57" }} />
        <span className="cli-dot" style={{ background:"#febc2e" }} />
        <span className="cli-dot" style={{ background:"#28c840" }} />
        <span className="cli-title">sentinel — zsh · ethical use only</span>
      </div>
      <div className="cli-body" ref={bodyRef}>
        {lines.map((l, i) => (
          <div key={i} className="cli-line" style={{ color: l.type === "cmd" ? "var(--green)" : l.type === "out" ? "var(--muted)" : "transparent" }}>
            {l.type === "cmd" && <span className="cli-prompt">›</span>}
            {l.text || "\u00a0"}
          </div>
        ))}
        <div className="cli-line" style={{ color:"var(--green)" }}>
          <span className="cli-prompt">›</span>
          <span style={{ opacity: cursorOn ? 1 : 0 }}>█</span>
        </div>
      </div>
    </div>
  );
}

function TerminalLine({ cmd, run }: { cmd: string; run: boolean }) {
  const [typed, setTyped] = useState("");
  const started = useRef(false);

  useEffect(() => {
    if (!run || started.current) return;
    started.current = true;
    let i = 0;
    const id = setInterval(() => { setTyped(cmd.slice(0, ++i)); if (i >= cmd.length) clearInterval(id); }, 24);
    return () => clearInterval(id);
  }, [run, cmd]);

  return (
    <code className="terminal-line">
      <span className="prompt">$ </span>{typed}<span className="blink">█</span>
    </code>
  );
}

// ─── StepCard — now receives an animRef for GSAP targeting ───────────────────
function StepCard({ s, index }: { s: typeof STEPS[0]; index: number }) {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { threshold: 0.15 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  // Accent lines per card
  const accentColors = ["var(--accent)", "var(--cyan)", "#ff6b35"];

  return (
    <div
      ref={ref}
      className="step-card"
      data-step-index={index}
      style={{ "--card-accent": accentColors[index] } as React.CSSProperties}
    >
      {/* Progress bar top */}
      <div className="step-progress-bar" />
      {/* Glow corner */}
      <div className="step-glow-corner" />

      <div className="step-num">{s.num}</div>
      <div className="step-title" style={{ color: accentColors[index] }}>{s.title}</div>
      <div className="step-terminal"><TerminalLine cmd={s.cmd} run={inView} /></div>
      <p className="step-desc">{s.desc}</p>

      {/* Index indicator line */}
      <div className="step-index-line">
        {[0,1,2].map(i => (
          <span key={i} className="step-index-dot" style={{ background: i === index ? accentColors[index] : "var(--border)" }} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function Products() {
  const wrapRef   = useRef<HTMLDivElement>(null);
  const asciiRef  = useRef<HTMLDivElement>(null);
  const tagRef    = useRef<HTMLParagraphElement>(null);
  const prereqRef = useRef<HTMLElement>(null);
  const stepsRef  = useRef<HTMLElement>(null);
  const cmdsRef   = useRef<HTMLElement>(null);
  const modesRef  = useRef<HTMLElement>(null);
  const dockerRef = useRef<HTMLElement>(null);
  const ctaRef    = useRef<HTMLElement>(null);

  // ── Lenis ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    ScrollTrigger.normalizeScroll(true);
    return () => {
      lenis.destroy();
      gsap.ticker.remove(lenis.raf);
    };
  }, []);

  // ── GSAP ─────────────────────────────────────────────────────────────────
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {

      // ── HERO title burst ─────────────────────────────────────────────────
      const chars = asciiRef.current?.querySelectorAll(".char") ?? [];
      gsap.set(chars, {
        opacity: 0,
        y: () => gsap.utils.random(-90, 90),
        x: () => gsap.utils.random(-50, 50),
        scale: () => gsap.utils.random(0.1, 2.8),
        rotation: () => gsap.utils.random(-180, 180),
        filter: "blur(6px)",
      });
      gsap.to(chars, {
        opacity: 1, y: 0, x: 0, scale: 1, rotation: 0, filter: "blur(0px)",
        duration: 1.05, stagger: { each: 0.022, from: "random" }, ease: "expo.out", delay: 0.5,
      });

      gsap.from(tagRef.current, { opacity: 0, y: 24, duration: 0.85, ease: "power3.out", delay: 1.65, force3D: true });
      gsap.from(".hero-btn",   { opacity: 0, y: 28, stagger: 0.11, duration: 0.65, ease: "back.out(1.4)", delay: 2.0, force3D: true });
      gsap.from(".hero-badge", { opacity: 0, scale: 0.65, stagger: 0.06, duration: 0.45, ease: "back.out(2)", delay: 1.45, force3D: true });
      gsap.from(".hero-cli",   { opacity: 0, x: 55, duration: 0.95, ease: "expo.out", delay: 1.85, force3D: true });
      gsap.from(".scroll-arrow", { opacity: 0, delay: 2.9, duration: 0.55, force3D: true });

      // ── PREREQS ───────────────────────────────────────────────────────────
      ScrollTrigger.create({
        trigger: prereqRef.current, start: "top 82%", once: true,
        onEnter: () => {
          gsap.from(".prereq-row",          { opacity: 0, x: -55, stagger: 0.1,  duration: 0.6, ease: "power3.out" });
          gsap.from(".prereq-section-title",{ opacity: 0, y: 28,                  duration: 0.6, ease: "power3.out" });
        },
      });

      // ── STEPS — CINEMATIC SCRUBBED SCROLL SEQUENCE ────────────────────────
      // Strategy:
      //  1. Pin the section for 3× its own height of scroll distance
      //  2. Each card enters sequentially: card 0 at progress 0–0.33,
      //     card 1 at 0.33–0.66, card 2 at 0.66–1.0
      //  3. Cards slide from bottom with 3D rotation + scale + blur,
      //     then the previous card subtly recedes to the back
      //  4. A progress counter at the top tracks which step is active

      const stepCards = stepsRef.current?.querySelectorAll<HTMLElement>(".step-card");
      const stepCounter = stepsRef.current?.querySelector<HTMLElement>(".steps-counter");
      const stepCounterNums = stepsRef.current?.querySelectorAll<HTMLElement>(".counter-num");

      if (stepCards && stepCards.length === 3 && stepCounter) {
        // Set initial state — all cards hidden below with 3D tilt
        gsap.set(stepCards, {
          opacity: 0,
          y: 140,
          scale: 0.82,
          rotateX: 22,
          rotateY: (i) => (i === 0 ? -8 : i === 1 ? 0 : 8),
          z: -80,
          force3D: true,
          transformOrigin: "50% 110%",
        });

        // Build the scrubbed timeline
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stepsRef.current,
            start: "top top",
            end: "+=280%",        // 2.8× section height of scroll
            pin: true,
            scrub: 1.2,
            anticipatePin: 1,
            fastScrollEnd: true,
            preventOverlaps: true,
            onUpdate: (self) => {
              // Update active counter dot
              const prog = self.progress;
              const activeIdx = prog < 0.36 ? 0 : prog < 0.68 ? 1 : 2;
              stepCounterNums?.forEach((el, i) => {
                el.classList.toggle("counter-active", i === activeIdx);
              });
            },
          },
        });

        // ── Card 0 enters ──
        tl.to(stepCards[0], {
          opacity: 1, y: 0, scale: 1, rotateX: 0, rotateY: 0, z: 0,
          duration: 0.28, ease: "expo.out",
        }, 0)
        // progress bar for card 0
        .from(stepCards[0].querySelector(".step-progress-bar"), {
          scaleX: 0, duration: 0.18, ease: "expo.out",
        }, 0.02)

        // Card 0 recedes (pushes back, dims) as card 1 enters
        .to(stepCards[0], {
          y: -28, scale: 0.92, opacity: 0.38, z: -55, rotateX: -6,
          duration: 0.22, ease: "power2.inOut",
        }, 0.32)

        // ── Card 1 enters ──
        .to(stepCards[1], {
          opacity: 1, y: 0, scale: 1, rotateX: 0, rotateY: 0, z: 0,
          duration: 0.28, ease: "expo.out",
        }, 0.34)
        .from(stepCards[1].querySelector(".step-progress-bar"), {
          scaleX: 0, duration: 0.18, ease: "expo.out",
        }, 0.36)

        // Card 1 recedes, card 0 recedes further
        .to(stepCards[0], {
          y: -45, scale: 0.84, opacity: 0.15, z: -110,
          duration: 0.22, ease: "power2.inOut",
        }, 0.64)
        .to(stepCards[1], {
          y: -28, scale: 0.92, opacity: 0.38, z: -55, rotateX: -6,
          duration: 0.22, ease: "power2.inOut",
        }, 0.64)

        // ── Card 2 enters ──
        .to(stepCards[2], {
          opacity: 1, y: 0, scale: 1, rotateX: 0, rotateY: 0, z: 0,
          duration: 0.28, ease: "expo.out",
        }, 0.66)
        .from(stepCards[2].querySelector(".step-progress-bar"), {
          scaleX: 0, duration: 0.18, ease: "expo.out",
        }, 0.68)

        // Final state: all 3 cards fully visible and settled
        .to(stepCards[0], {
          y: 0, scale: 1, opacity: 1, z: 0, rotateX: 0,
          duration: 0.22, ease: "expo.out",
        }, 0.88)
        .to(stepCards[1], {
          y: 0, scale: 1, opacity: 1, z: 0, rotateX: 0,
          duration: 0.22, ease: "expo.out",
        }, 0.90)

        // Counter bar slides in
        .from(stepCounter, {
          opacity: 0, y: -18, duration: 0.2, ease: "power2.out",
        }, 0);
      }

      const track = cmdsRef.current?.querySelector<HTMLElement>(".cmd-track");
      if (track) {
        gsap.to(track, {
          x: () => -(track.scrollWidth - window.innerWidth + 100),
          ease: "none",
          force3D: true,
          scrollTrigger: {
            trigger: cmdsRef.current,
            start: "top top",
            end: () => `+=${track.scrollWidth}`,
            scrub: 0.8,
            pin: true,
            anticipatePin: 1,
            fastScrollEnd: true,
            preventOverlaps: true,
          },
        });
      }

      // ── MODES ─────────────────────────────────────────────────────────────
      gsap.from(".mode-card", {
        scrollTrigger: { trigger: modesRef.current, start: "top 80%", once: true, fastScrollEnd: true },
        opacity: 0, scale: 0.82, y: 45, stagger: 0.17, duration: 0.85, ease: "expo.out",
      });

      modesRef.current?.querySelectorAll<HTMLElement>(".mode-name").forEach((el) => {
        const orig = el.textContent ?? "";
        ScrollTrigger.create({
          trigger: el, start: "top 87%", once: true,
          onEnter: () => {
            let iter = 0;
            const id = setInterval(() => {
              el.textContent = orig.split("").map((c, i) =>
                i < iter ? c : CHARS[Math.floor(Math.random() * CHARS.length)]
              ).join("");
              iter += 0.55;
              if (iter >= orig.length) { el.textContent = orig; clearInterval(id); }
            }, 34);
          },
        });
      });

      // ── DOCKER ────────────────────────────────────────────────────────────
      gsap.from(".docker-card", {
        scrollTrigger: { trigger: dockerRef.current, start: "top 80%", once: true, fastScrollEnd: true },
        opacity: 0, y: 36, stagger: 0.055, duration: 0.5, ease: "back.out(1.4)",
      });
      gsap.from(".docker-title .char", {
        scrollTrigger: { trigger: dockerRef.current, start: "top 84%", once: true },
        opacity: 0, scale: 2.2, rotation: () => gsap.utils.random(-28, 28),
        stagger: 0.04, duration: 0.65, ease: "expo.out",
      });

      // ── CTA ───────────────────────────────────────────────────────────────
      gsap.from(".cta-title .char", {
        scrollTrigger: { trigger: ctaRef.current, start: "top 84%", once: true },
        opacity: 0, y: 55, scale: 0.55, stagger: 0.045, duration: 0.75, ease: "back.out(1.7)",
      });
      gsap.from(".cta-btn", {
        scrollTrigger: { trigger: ctaRef.current, start: "top 80%", once: true },
        opacity: 0, scale: 0, rotation: -8, duration: 0.65, ease: "back.out(2)", delay: 0.3,
      });

      // ── PARALLAX labels ───────────────────────────────────────────────────
      gsap.utils.toArray<HTMLElement>(".par-label").forEach((el) => {
        gsap.to(el, {
          yPercent: -22, ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

    }, wrapRef);
    return () => ctx.revert();
  }, []);

  // ─── RENDER ──────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        *,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
        :root{
          --font:'JetBrains Mono','Courier New',monospace;
        }
        html{scroll-behavior:auto;-webkit-font-smoothing:antialiased}
        body{background:var(--bg);color:var(--text);font-family:var(--font);overflow-x:hidden}
        ::selection{background:var(--accent);color:#fff}
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:var(--accent)}

        @keyframes blink    {0%,100%{opacity:1}50%{opacity:0}}
        @keyframes float    {0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
        @keyframes orbit    {to{transform:rotate(360deg)}}
        @keyframes orbit-r  {to{transform:rotate(-360deg)}}
        @keyframes marquee  {0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes pdot     {0%,100%{box-shadow:0 0 0 0 var(--accent)}50%{box-shadow:0 0 0 5px rgba(var(--accent-rgb),0)}}
        @keyframes pulse-ring {0%{transform:scale(1);opacity:.7}100%{transform:scale(1.5);opacity:0}}

        .grid-bg{position:fixed;inset:0;z-index:0;pointer-events:none;background:var(--bg)}



        /* HERO */
        .hero{min-height:100vh;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:3.5rem;padding:6rem 5vw 5rem;position:relative;z-index:1;overflow:hidden}
        @media(max-width:860px){.hero{grid-template-columns:1fr;padding:4rem 1.4rem 4rem;text-align:center}}
        .hero-left{display:flex;flex-direction:column;gap:1.35rem}
        .hero-eyebrow{font-size:.65rem;letter-spacing:.3em;text-transform:uppercase;color:var(--muted);display:flex;align-items:center;gap:.65rem;flex-wrap:wrap}
        @media(max-width:860px){.hero-eyebrow{justify-content:center}}
        .ey-line{width:28px;height:1px;background:var(--border);flex-shrink:0}
        .hero-title{font-size:clamp(3.5rem,7.5vw,7rem);font-weight:900;line-height:.95;letter-spacing:-.03em;color:var(--accent);}
        .hero-subtitle{font-size:clamp(.95rem,1.9vw,1.3rem);color:var(--accent);letter-spacing:.06em;}
        .morph-line{font-size:clamp(.88rem,1.7vw,1.1rem);color:var(--text);line-height:1.3;display:flex;align-items:center;gap:.35rem;flex-wrap:wrap}
        @media(max-width:860px){.morph-line{justify-content:center}}
        .morph-label{color:var(--muted);font-size:.7rem;letter-spacing:.1em;text-transform:uppercase}
        .morph-suffix{color:var(--muted);font-size:.78rem}
        .hero-tagline{font-size:clamp(.78rem,1.35vw,.92rem);color:var(--muted);line-height:1.85;max-width:450px;will-change:opacity,transform}
        @media(max-width:860px){.hero-tagline{max-width:100%}}
        .hero-badges{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.2rem}
        @media(max-width:860px){.hero-badges{justify-content:center}}
        .hero-badge{font-size:.6rem;letter-spacing:.11em;text-transform:uppercase;padding:.25rem .7rem;border:1px solid var(--border);color:var(--muted);transition:all .18s;will-change:transform,opacity;cursor:default}
        .hero-badge:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-glow)}
        .hero-actions{display:flex;gap:.9rem;flex-wrap:wrap;margin-top:.4rem}
        @media(max-width:860px){.hero-actions{justify-content:center}}
        .hero-btn{padding:.75rem 1.9rem;font-family:var(--font);font-size:.72rem;letter-spacing:.11em;text-transform:uppercase;cursor:pointer;text-decoration:none;display:inline-block;transition:all .2s;will-change:transform,opacity}
        .hero-btn-primary{background:var(--accent);color:#fff;border:none;font-weight:700}
        .hero-btn-primary:hover{background:var(--text);color:var(--bg);box-shadow:0 0 26px var(--accent-glow);transform:scale(1.04)}
        .hero-btn-secondary{background:transparent;color:var(--accent);border:1px solid var(--border)}
        .hero-btn-secondary:hover{border-color:var(--accent);background:var(--accent-glow);transform:scale(1.04)}
        .v-line{position:absolute;top:0;bottom:0;width:1px;background:linear-gradient(to bottom,transparent,var(--border) 30%,var(--border) 70%,transparent);pointer-events:none}
        .v-l{left:clamp(10px,2.5vw,50px)}.v-r{right:clamp(10px,2.5vw,50px)}
        .scroll-arrow{position:absolute;bottom:1.8rem;left:50%;transform:translateX(-50%);color:var(--muted);font-size:1.25rem}

        /* CLI PANEL */
        .hero-cli{background:var(--surface);border:1px solid var(--border);border-radius:3px;overflow:hidden;box-shadow:0 0 55px var(--accent-glow);will-change:transform,opacity}
        .cli-titlebar{display:flex;align-items:center;gap:.4rem;padding:.55rem .95rem;background:var(--card);border-bottom:1px solid var(--border)}
        .cli-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
        .cli-title{color:var(--muted);font-size:.64rem;letter-spacing:.09em;margin:0 auto}
        .cli-body{padding:1.1rem;min-height:210px;max-height:280px;overflow:hidden;display:flex;flex-direction:column;gap:.28rem}
        .cli-line{line-height:1.6;display:flex;gap:.45rem;align-items:flex-start;font-size:.72rem}
        .cli-prompt{color:var(--accent);flex-shrink:0;font-weight:700}

        /* TICKER */
        .ticker-wrap{overflow:hidden;border-top:1px solid var(--border);border-bottom:1px solid var(--border);background:var(--accent-glow);padding:.55rem 0;position:relative;z-index:1}
        .ticker-track{display:flex;white-space:nowrap;animation:marquee 26s linear infinite;will-change:transform}
        .ticker-item{font-size:.65rem;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);padding:0 2.2rem;flex-shrink:0}
        .ticker-dot{color:var(--accent);margin-right:.45rem;font-size:.48rem}

        /* SECTIONS */
        section{position:relative;z-index:1;padding:7rem clamp(1.4rem,6vw,6rem)}
        .eyebrow{font-size:.63rem;letter-spacing:.34em;text-transform:uppercase;color:var(--accent);opacity:.65;margin-bottom:.75rem}
        .sec-title{font-size:clamp(1.9rem,4.5vw,3.7rem);font-weight:900;line-height:1.05;color:var(--text);margin-bottom:3rem;}
        .sec-title span{color:var(--accent)}
        .divider{width:100%;height:1px;background:linear-gradient(90deg,transparent,var(--border) 20%,var(--border) 80%,transparent)}

        /* PREREQS */
        .prereq-grid{display:flex;flex-direction:column;gap:.45rem;max-width:640px}
        .prereq-row{display:grid;grid-template-columns:1fr 105px 1fr;align-items:center;gap:1.4rem;border:1px solid var(--border);padding:.85rem 1.3rem;background:var(--surface);transition:background .16s,border-color .16s;will-change:transform,opacity}
        .prereq-row:hover{background:var(--card-hover);border-color:var(--accent)}
        .prereq-ver{text-align:center;font-size:.7rem;padding:.18rem .5rem;border:1px solid var(--border);color:var(--accent);letter-spacing:.07em}
        .prereq-cmd{color:var(--muted);font-size:.76rem}
        .prereq-name{color:var(--text);font-weight:700;letter-spacing:.04em}

        /* ═══════════════════════════════════════════════════════
           STEPS SECTION — Cinematic Scroll Sequence
        ═══════════════════════════════════════════════════════ */
        .steps-section{
          perspective: 1400px;   /* 3D depth for child transforms */
        }

        /* Header stays above the card stage */
        .steps-header{
          margin-bottom: 2.6rem;
          position: relative;
          z-index: 2;
        }

        /* Counter bar — shows which step is "live" */
        .steps-counter{
          display: flex;
          align-items: center;
          gap: .55rem;
          margin-bottom: 2.2rem;
          will-change: opacity, transform;
        }
        .counter-label{
          font-size: .6rem;
          letter-spacing: .22em;
          text-transform: uppercase;
          color: var(--muted);
          margin-right: .35rem;
        }
        .counter-num{
          font-size: .68rem;
          padding: .22rem .7rem;
          border: 1px solid var(--border);
          color: var(--muted);
          letter-spacing: .1em;
          transition: all .3s ease;
          cursor: default;
        }
        .counter-num.counter-active{
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-glow);
          box-shadow: 0 0 12px var(--accent-glow);
        }

        /* Card stage — stacking context, centered */
        .steps-stage{
          position: relative;
          perspective: 1200px;
          perspective-origin: 50% 30%;
          min-height: 340px;   /* reserve space so layout doesn't collapse */
        }

        /* Grid still, but cards overlap in 3D during animation */
        .steps-grid{
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 1.3rem;
          transform-style: preserve-3d;
        }

        /* Individual cards */
        .step-card{
          border: 1px solid var(--border);
          padding: 2.1rem 1.7rem 2.1rem;
          background: var(--card);
          position: relative;
          overflow: hidden;
          transition: border-color .22s, box-shadow .22s;
          will-change: transform, opacity, filter;
          transform-style: preserve-3d;
          transform-origin: 50% 110%;
        }
        .step-card:hover{
          border-color: var(--card-accent, var(--accent));
          box-shadow: 0 16px 46px var(--accent-glow);
        }

        /* Animated top progress bar */
        .step-progress-bar{
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--card-accent, var(--accent)), transparent);
          transform-origin: left center;
        }

        /* Glow corner */
        .step-glow-corner{
          position: absolute;
          top: -30px; right: -30px;
          width: 100px; height: 100px;
          border-radius: 50%;
          background: radial-gradient(circle, var(--card-accent, var(--accent)), transparent 70%);
          opacity: .07;
          pointer-events: none;
          transition: opacity .3s;
        }
        .step-card:hover .step-glow-corner{ opacity: .18; }

        .step-num{font-size:4.2rem;font-weight:900;color:var(--accent-glow);position:absolute;top:.7rem;right:1.1rem;line-height:1;pointer-events:none;user-select:none}
        .step-title{font-size:1rem;font-weight:700;margin-bottom:1rem;letter-spacing:.04em}
        .step-terminal{background:var(--surface);border:1px solid var(--border);padding:.7rem 1rem;margin-bottom:.9rem;font-size:.73rem;overflow-x:auto}
        .terminal-line{display:block}
        .prompt{color:var(--accent);margin-right:.3rem}
        .blink{color:var(--accent);animation:blink 1s step-end infinite}
        .step-desc{font-size:.78rem;color:var(--muted);line-height:1.8}

        /* Step progress dots */
        .step-index-line{
          display: flex;
          gap: .38rem;
          margin-top: 1.2rem;
          padding-top: .9rem;
          border-top: 1px solid var(--border);
        }
        .step-index-dot{
          width: 6px; height: 6px;
          border-radius: 50%;
          transition: background .3s;
        }

        /* CMD HORIZ SCROLL */
        .cmd-section{overflow:hidden;padding:0!important;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
        .cmd-header{padding:4.5rem clamp(1.4rem,6vw,6rem) 2.2rem}
        .cmd-track{display:flex;gap:1.3rem;padding:2.2rem clamp(1.4rem,6vw,6rem);padding-right:38vw;width:max-content;will-change:transform}
        .cmd-card{flex-shrink:0;width:290px;border:1px solid var(--border);padding:1.7rem;background:var(--surface);position:relative;overflow:hidden;transition:border-color .22s,background .22s;will-change:transform}
        .cmd-card:hover{border-color:var(--accent);background:var(--card-hover)}
        .cmd-card-label{font-size:.62rem;letter-spacing:.2em;text-transform:uppercase;color:var(--muted);margin-bottom:1rem;display:flex;align-items:center;gap:.45rem}
        .cmd-card-label::before{content:'';width:14px;height:1px;background:var(--border)}
        .cmd-card-code{font-size:.76rem;color:var(--accent);line-height:1.65;word-break:break-all}
        .cmd-card-code::before{content:'$ ';color:var(--muted)}
        .cmd-idx{position:absolute;bottom:1.1rem;right:1.1rem;font-size:2.6rem;font-weight:900;color:var(--accent-glow);line-height:1;pointer-events:none}
        .scroll-hint{padding:1.4rem clamp(1.4rem,6vw,6rem) 3.5rem;font-size:.65rem;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);display:flex;align-items:center;gap:.7rem}
        .hint-arrow{animation:float 2s ease-in-out infinite}

        /* MODES */
        .modes-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:1.3rem}
        .mode-card{padding:2.6rem 2.1rem;border:1px solid var(--border);position:relative;overflow:hidden;background:var(--card);transition:transform .22s,box-shadow .22s;will-change:transform,opacity}
        .mode-card:hover{transform:scale(1.022);box-shadow:0 0 36px var(--accent-glow)}
        .mode-tag{display:inline-block;padding:.22rem .85rem;font-size:.65rem;letter-spacing:.13em;text-transform:uppercase;font-weight:700;margin-bottom:1.2rem;border:1px solid currentColor}
        .mode-name{font-size:2.2rem;font-weight:900;margin-bottom:.45rem;letter-spacing:.04em}
        .mode-speed{font-size:.8rem;color:var(--muted);margin-bottom:1.2rem}
        .mode-desc{font-size:.82rem;color:var(--text);line-height:1.8;opacity:.85}
        .mode-bg-circle{position:absolute;right:-2.2rem;bottom:-2.2rem;width:10rem;height:10rem;border-radius:50%;opacity:.06;pointer-events:none}

        /* DOCKER */
        .docker-inner{display:grid;grid-template-columns:1fr 1fr;gap:4.5rem;align-items:center}
        @media(max-width:768px){.docker-inner{grid-template-columns:1fr}}
        .docker-stack-grid{display:grid;grid-template-columns:1fr 1fr;gap:.65rem}
        .docker-card{border:1px solid var(--border);padding:1rem;background:var(--surface);transition:background .16s,border-color .16s,transform .16s;will-change:transform,opacity}
        .docker-card:hover{background:var(--card-hover);border-color:var(--accent);transform:translateX(3px)}
        .docker-card-name{font-size:.72rem;font-weight:700;color:var(--accent);letter-spacing:.06em;text-transform:uppercase}
        .docker-card-ver{font-size:.65rem;color:var(--muted);margin-top:.22rem}
        .orbit-wrap{position:relative;width:min(320px,100%);aspect-ratio:1;margin:0 auto;display:flex;align-items:center;justify-content:center}
        .o-ring{position:absolute;inset:0;border-radius:50%;border:1px dashed var(--border);animation:orbit 18s linear infinite;transform-origin:50% 50%}
        .o-ring-2{position:absolute;inset:18%;border-radius:50%;border:1px dashed var(--border);animation:orbit-r 12s linear infinite;transform-origin:50% 50%}
        .o-dot{position:absolute;width:8px;height:8px;border-radius:50%;box-shadow:0 0 6px currentColor}
        .o-center{width:68px;height:68px;border-radius:50%;background:radial-gradient(circle, var(--accent-glow), transparent);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:1.6rem;animation:float 3s ease-in-out infinite}
        .docker-cmd{background:var(--surface);border:1px solid var(--border);padding:1.2rem;margin-top:1.6rem;font-size:.73rem}
        .docker-cmd-label{color:var(--muted);font-size:.62rem;letter-spacing:.13em;text-transform:uppercase;margin-bottom:.6rem}
        .docker-cmd-code{color:var(--accent);line-height:1.75}
        .docker-blurb{color:var(--muted);font-size:.85rem;line-height:1.85;margin-bottom:1.8rem}

        /* CTA */
        .cta-inner{display:flex;flex-direction:column;align-items:center;text-align:center;padding:8rem 2rem;position:relative}
        .cta-title{font-size:clamp(2.4rem,7vw,5.4rem);font-weight:900;line-height:1;color:var(--text);margin-bottom:1.6rem;position:relative;z-index:1;will-change:transform,opacity}
        .cta-sub{color:var(--muted);font-size:.86rem;margin-bottom:2.6rem;line-height:1.85;max-width:440px;position:relative;z-index:1}
        .cta-btn{display:inline-block;padding:1.05rem 2.8rem;background:var(--accent);color:#fff;font-family:var(--font);font-size:.82rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;border:none;cursor:pointer;text-decoration:none;transition:all .26s;position:relative;z-index:1;will-change:transform,opacity}
        .cta-btn:hover{background:var(--text);color:var(--bg);box-shadow:0 0 38px var(--accent-glow);transform:scale(1.05)}
        .warn{margin-top:2rem;font-size:.65rem;color:var(--warning);letter-spacing:.1em;position:relative;z-index:1}

        /* FOOTER */
        footer{position:relative;z-index:1;padding:1.6rem clamp(1.4rem,6vw,6rem);border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.9rem;font-size:.65rem;color:var(--muted);letter-spacing:.07em}
        footer a{color:var(--muted);text-decoration:none;transition:color .18s}
        footer a:hover{color:var(--accent)}
        .foot-r{display:flex;gap:1.4rem}
      `}</style>

      {/* Fixed layers */}
      <MatrixCanvas />
      <div className="grid-bg" />
      <NoiseTexture />



      <div ref={wrapRef}>

        {/* ── HERO ──────────────────────────────────────────────────────────── */}
        <section className="hero" id="hero">
          <div className="v-line v-l" />
          <div className="v-line v-r" />

          <div className="hero-left">
            <div className="hero-eyebrow">
              <span className="ey-line" />
              CLI Security Tool · NPM + Docker
              <span className="ey-line" />
            </div>

            <div ref={asciiRef} style={{ lineHeight:1 }}>
              <div className="hero-title" aria-label="SENTINEL">
                <SplitChars text="SENTINEL" />
              </div>
            </div>

            <div className="hero-subtitle">AI-Powered Ethical Hacking</div>

            <div className="morph-line">
              <span className="morph-label">Mode ›</span>
              <ScrambleWord words={MORPH_WORDS} interval={2400} />
              <span className="morph-suffix">— run from your terminal</span>
            </div>

            <p ref={tagRef} className="hero-tagline">
              A single CLI command scans any target you own, finds vulnerabilities, and invokes an AI model to generate ready-to-apply patches — no GUI, no bloat, no setup beyond <code style={{ color:"var(--green)", fontSize:".82em" }}>npm install -g</code>.
            </p>

            <div className="hero-badges">
              {["npm install -g","Docker ready","6 commands","2 scan modes","AI chat","Auto-patches"].map(b => (
                <span key={b} className="hero-badge">{b}</span>
              ))}
            </div>

            <div className="hero-actions">
              <a href="#install" className="hero-btn hero-btn-primary">Install Now →</a>
              <a href="#commands" className="hero-btn hero-btn-secondary">View CLI Commands</a>
            </div>
          </div>

          <HeroCLI />
          <div className="scroll-arrow">↓</div>
        </section>

        {/* ── TICKER ────────────────────────────────────────────────────────── */}
        <Ticker />

        <div className="divider" />

        {/* ── PREREQUISITES ─────────────────────────────────────────────────── */}
        <section ref={prereqRef} id="prereqs">
          <div className="eyebrow par-label">Step 0 / Before You Begin</div>
          <h2 className="sec-title prereq-section-title">Prerequisites</h2>
          <div className="prereq-grid">
            {PREREQS.map(p => (
              <div className="prereq-row" key={p.req}>
                <span className="prereq-name">{p.req}</span>
                <span className="prereq-ver">{p.ver}</span>
                <span className="prereq-cmd">{p.cmd}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="divider" />

        {/* ── INSTALL STEPS — Cinematic Scroll Sequence ─────────────────────── */}
        <section ref={stepsRef} id="install" className="steps-section">

          {/* Fixed header */}
          <div className="steps-header">
            <div className="eyebrow par-label">Installation / Three Steps</div>
            <h2 className="sec-title">Get <span>Running</span></h2>

            {/* Live step counter */}
            <div className="steps-counter">
              <span className="counter-label">Step</span>
              {STEPS.map((s, i) => (
                <span key={s.num} className={`counter-num${i === 0 ? " counter-active" : ""}`}>
                  {s.num}
                </span>
              ))}
            </div>
          </div>

          {/* 3D card stage */}
          <div className="steps-stage">
            <div className="steps-grid">
              {STEPS.map((s, i) => <StepCard key={s.num} s={s} index={i} />)}
            </div>
          </div>

        </section>

        <div className="divider" />

        {/* ── COMMANDS (pinned horiz scroll) ────────────────────────────────── */}
        <section ref={cmdsRef} className="cmd-section" id="commands">
          <div className="cmd-header">
            <div className="eyebrow par-label">Quick Start / All Commands</div>
            <h2 className="sec-title">Command <span>Arsenal</span></h2>
          </div>
          <div className="cmd-track">
            {COMMANDS.map((c, i) => (
              <div className="cmd-card" key={c.cmd}>
                <div className="cmd-card-label">{c.label}</div>
                <div className="cmd-card-code">{c.cmd}</div>
                <div className="cmd-idx">{String(i + 1).padStart(2, "0")}</div>
              </div>
            ))}
          </div>
          <div className="scroll-hint"><span className="hint-arrow">→</span>Scroll to explore all commands</div>
        </section>

        <div className="divider" />

        {/* ── SCAN MODES ────────────────────────────────────────────────────── */}
        <section ref={modesRef} id="modes">
          <div className="eyebrow par-label">Scanning / Two Modes</div>
          <h2 className="sec-title">Scan <span>Modes</span></h2>
          <div className="modes-grid">
            {MODES.map(m => (
              <div className="mode-card" key={m.mode} style={{ borderColor:`${m.color}25` }}>
                <div className="mode-bg-circle" style={{ background:m.color }} />
                <div className="mode-tag" style={{ color:m.color, borderColor:`${m.color}50` }}>--mode {m.mode}</div>
                <div className="mode-name" style={{ color:m.color }}>{m.mode.toUpperCase()}</div>
                <div className="mode-speed">⏱ {m.speed}</div>
                <p className="mode-desc">{m.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="divider" />

        {/* ── DOCKER ────────────────────────────────────────────────────────── */}
        <section ref={dockerRef} id="docker">
          <div className="eyebrow par-label">Deployment / Zero Setup</div>
          <h2 className="sec-title docker-title">
            <SplitChars text="Docker" />{" — "}<span><SplitChars text="Batteries Included" /></span>
          </h2>
          <div className="docker-inner">
            <div>
              <div className="orbit-wrap">
                <div className="o-ring">
                  {DOCKER_STACK.slice(0, 4).map((item, i) => (
                    <div key={i} className="o-dot" title={item.name} style={{ color:"#39ff14", background:"#39ff14", top:`${50 - 47*Math.cos((i/4)*2*Math.PI)}%`, left:`${50+47*Math.sin((i/4)*2*Math.PI)}%`, transform:"translate(-50%,-50%)" }} />
                  ))}
                </div>
                <div className="o-ring-2">
                  {DOCKER_STACK.slice(4).map((item, i) => (
                    <div key={i} className="o-dot" title={item.name} style={{ color:"#00e5ff", background:"#00e5ff", top:`${50-47*Math.cos((i/4)*2*Math.PI)}%`, left:`${50+47*Math.sin((i/4)*2*Math.PI)}%`, transform:"translate(-50%,-50%)" }} />
                  ))}
                </div>
                <div className="o-center">🐳</div>
              </div>
              <div className="docker-cmd">
                <div className="docker-cmd-label">Pull &amp; Run</div>
                <div className="docker-cmd-code">
                  docker run -it \<br />
                  {"  "}-e <span>OPENROUTER_API_KEY</span>=sk-or-your-key \<br />
                  {"  "}sentinel-security
                </div>
              </div>
            </div>
            <div>
              <p className="docker-blurb">
                The Docker image bundles every dependency — Python, Java, OWASP ZAP, Nuclei and more — into a single portable container. Zero configuration required.
              </p>
              <div className="docker-stack-grid">
                {DOCKER_STACK.map(item => (
                  <div className="docker-card" key={item.name}>
                    <div className="docker-card-name">{item.name}</div>
                    <div className="docker-card-ver">{item.ver}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="divider" />

        {/* ── CTA ───────────────────────────────────────────────────────────── */}
        <section ref={ctaRef} id="cta">
          <div className="cta-inner">
            <h2 className="sec-title cta-title"><SplitChars text="Start Scanning" /></h2>
            <p className="cta-sub">Install in 60 seconds. Scan any target you own. Let AI write the patches.</p>
            <a className="cta-btn" href="https://www.npmjs.com/package/sentinel-security" target="_blank" rel="noreferrer">
              npm install -g sentinel-security
            </a>
            <p className="warn">⚠ Only scan targets you own or have explicit written permission to test.</p>
          </div>
        </section>

        {/* ── FOOTER ────────────────────────────────────────────────────────── */}
        <footer>
          <div><span style={{ color:"var(--green)" }}>Sentinel_Security</span> — v0.2.0 © 2026</div>
          <div className="foot-r">
            <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">OpenRouter Keys</a>
            <a href="https://github.com/your-repo/sentinel-cli/issues" target="_blank" rel="noreferrer">GitHub Issues</a>
            <a href="#hero">↑ Top</a>
          </div>
        </footer>

      </div>
    </>
  );
}