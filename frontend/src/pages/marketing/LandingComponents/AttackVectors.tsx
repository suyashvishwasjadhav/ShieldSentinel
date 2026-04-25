import { useRef, useLayoutEffect } from "react";
import { Bug, Code2, Lock, Layers, Terminal, Activity } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const hFeatures = [
  {
    icon: Bug,
    title: "SQL Injection",
    tag: "DATABASE",
    desc: "Detects blind, error-based, and time-based SQL injection across all database backends with live proof-of-concept payloads.",
    severity: 98,
  },
  {
    icon: Code2,
    title: "XSS Scanner",
    tag: "BROWSER",
    desc: "Finds reflected, stored, and DOM-based cross-site scripting with full payload chains and remediation guidance.",
    severity: 95,
  },
  {
    icon: Lock,
    title: "CSRF Detection",
    tag: "SESSION",
    desc: "Identifies missing CSRF tokens, SameSite cookie issues, and origin validation bypasses across all form endpoints.",
    severity: 88,
  },
  {
    icon: Layers,
    title: "SSRF Engine",
    tag: "NETWORK",
    desc: "Catches server-side request forgery including cloud metadata exfiltration, internal port scans, and DNS rebinding.",
    severity: 97,
  },
  {
    icon: Terminal,
    title: "RCE Finder",
    tag: "CRITICAL",
    desc: "Detects remote code execution through deserialization, template injection, and OS command injection vectors.",
    severity: 100,
  },
  {
    icon: Activity,
    title: "API Fuzzer",
    tag: "REST / GRAPHQL",
    desc: "Tests broken object-level auth, mass assignment, and injection in REST and GraphQL endpoints at scale.",
    severity: 91,
  },
];

export function AttackVectors() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const wrapper = wrapperRef.current;
      const track = trackRef.current;
      if (!wrapper || !track) return;

      const getScrollAmount = () => track.scrollWidth - window.innerWidth;

      const setHeight = () => {
        wrapper.style.height = `${getScrollAmount() + window.innerHeight}px`;
      };
      setHeight();
      window.addEventListener("resize", setHeight);

      ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: () => "+=" + getScrollAmount(),
        scrub: 1.2,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          gsap.set(track, { x: -self.progress * getScrollAmount() });
        },
      });

      const cards = track.querySelectorAll(".attack-card");
      cards.forEach((card, i) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 40, scale: 0.94 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.8,
            delay: i * 0.06,
            ease: "power3.out",
            scrollTrigger: {
              trigger: wrapper,
              start: `top+=${i * 80} top`,
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      return () => window.removeEventListener("resize", setHeight);
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={wrapperRef}>
      <div
        className="sticky top-0 overflow-hidden"
        style={{ height: "100vh", background: "transparent" }}
      >


        <div
          ref={trackRef}
          className="flex items-center h-full"
          style={{ width: "max-content", paddingLeft: "8vw", paddingRight: "8vw", gap: "2rem" }}
        >

          <div className="flex-shrink-0 w-[85vw] sm:w-[42vw] max-w-lg mr-8 sm:mr-16">
            <div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-[10px] font-bold uppercase tracking-[0.2em] mb-8"
              style={{ borderColor: "rgba(var(--accent-rgb),0.3)", background: "rgba(var(--accent-rgb),0.08)", color: "var(--accent)" }}
            >
              <Activity className="w-3.5 h-3.5" />
              Attack Vectors
            </div>

            <h2
              className="font-black leading-[0.92] tracking-tighter mb-8"
              style={{ fontSize: "clamp(3rem,7vw,6rem)", color: "var(--text)" }}
            >
              We test for
              <br />
              <span style={{ color: "var(--accent)", fontStyle: "italic" }}>everything.</span>
            </h2>

            <p className="text-lg font-medium leading-relaxed mb-10" style={{ color: "var(--muted)" }}>
              ShieldSentinel simulates 200+ attack patterns including zero-day
              research, ensuring every layer of your stack is hardened.
            </p>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div className="h-full w-full rounded-full" style={{ background: "linear-gradient(90deg, var(--accent), transparent)" }} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                Scroll →
              </span>
            </div>
          </div>

          {hFeatures.map((feat, i) => {
            const Icon = feat.icon;
            const isCritical = feat.tag === "CRITICAL";
            return (
              <div
                key={i}
                className="attack-card flex-shrink-0 group"
                style={{
                  width: "min(85vw, 420px)",
                  opacity: 0,
                }}
              >
                <div
                  className="relative h-[500px] rounded-[2.5rem] p-10 flex flex-col justify-between overflow-hidden cursor-default bg-surface"
                  style={{
                    background: isCritical
                      ? "linear-gradient(135deg, rgba(239,68,68,0.05) 0%, var(--surface) 60%)"
                      : "var(--surface)",
                    border: isCritical ? "1px solid rgba(239,68,68,0.25)" : "1px solid var(--border)",
                    transition: "border-color 0.4s, box-shadow 0.4s",
                    boxShadow: "0 10px 40px -10px rgba(0,0,0,0.05)"
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(239,68,68,0.4)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "0 10px 40px -10px rgba(239,68,68,0.15)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = isCritical ? "rgba(239,68,68,0.25)" : "var(--border)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "0 10px 40px -10px rgba(0,0,0,0.05)";
                  }}
                >
                  <div className="absolute -top-4 -right-4 opacity-[0.04] pointer-events-none" style={{ transition: "opacity 0.4s" }}>
                    <Icon style={{ width: 160, height: 160, color: "var(--accent)" }} />
                  </div>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-8">
                      <span
                        className="text-[9px] font-black uppercase tracking-[0.25em] px-3 py-1 rounded-full border border-border"
                        style={{
                          background: isCritical ? "rgba(239,68,68,0.1)" : "rgba(0,0,0,0.03)",
                          color: isCritical ? "#dc2626" : "var(--muted)",
                          borderColor: isCritical ? "rgba(239,68,68,0.3)" : "var(--border)",
                        }}
                      >
                        {feat.tag}
                      </span>
                      <span
                        className="text-[9px] font-black uppercase tracking-[0.15em]"
                        style={{ color: "rgba(0,0,0,0.2)" }}
                      >
                        #{String(i + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
                      style={{
                        background: "rgba(var(--accent-rgb),0.08)",
                        border: "1px solid rgba(var(--accent-rgb),0.15)",
                      }}
                    >
                      <Icon style={{ width: 24, height: 24, color: "var(--accent)" }} />
                    </div>

                    <h3
                      className="font-black leading-tight tracking-tighter mb-4"
                      style={{ fontSize: "clamp(1.6rem,3vw,2rem)", color: "var(--text)" }}
                    >
                      {feat.title}
                    </h3>

                    <p className="text-sm leading-relaxed font-medium" style={{ color: "var(--muted)" }}>
                      {feat.desc}
                    </p>
                  </div>

                  <div className="relative z-10">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted">
                        Detection Strength
                      </span>
                      <span className="text-[11px] font-black" style={{ color: feat.severity === 100 ? "var(--accent)" : "var(--text)" }}>
                        {feat.severity}%
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ background: "rgba(0,0,0,0.06)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${feat.severity}%`,
                          background: feat.severity === 100
                            ? "linear-gradient(90deg, var(--accent), var(--accent-hover, #2dd4bf))"
                            : "linear-gradient(90deg, rgba(var(--accent-rgb),0.6), var(--accent))",
                          boxShadow: feat.severity >= 97 ? "0 0 12px rgba(var(--accent-rgb),0.4)" : "none",
                          transition: "box-shadow 0.4s",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex-shrink-0 w-[85vw] sm:w-[38vw] max-w-md ml-4 sm:ml-8 flex flex-col justify-center">
            <div
              className="rounded-[2.5rem] p-12 flex flex-col gap-6"
              style={{ border: "1px solid rgba(var(--accent-rgb),0.2)", background: "rgba(var(--accent-rgb),0.03)", boxShadow: "0 10px 40px -10px rgba(var(--accent-rgb),0.1)" }}
            >
              <div className="text-5xl font-black leading-none tracking-tighter" style={{ color: "var(--text)" }}>
                200+<br />
                <span className="text-2xl font-medium" style={{ color: "var(--muted)" }}>
                  attack patterns tested
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                Every scan runs the full suite — no configuration, no cherry-picking.
                Just comprehensive coverage by default.
              </p>
              <button
                className="w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-widest transition-all duration-300 shadow-md shadow-accent/20 hover:shadow-lg hover:shadow-accent/40"
                style={{ background: "var(--accent)", color: "var(--bg)" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.filter = "brightness(1.1)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.filter = "brightness(1)"; }}
              >
                Start Free Scan →
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}