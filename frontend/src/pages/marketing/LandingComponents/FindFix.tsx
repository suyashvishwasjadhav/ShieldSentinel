import React, { useRef, useLayoutEffect } from "react";
import { gsap } from "gsap";

// ─────────────────────────────────────────────────────────
//  CharSpans
// ─────────────────────────────────────────────────────────
function CharSpans({
  text,
  dataGroup,
  style,
}: {
  text: string;
  dataGroup: string;
  style?: React.CSSProperties;
}) {
  return (
    <>
      {text.split("").map((char, i) => (
        <span
          key={i}
          data-group={dataGroup}
          style={{ display: "inline-block", ...style }}
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </>
  );
}

// ─────────────────────────────────────────────────────────
//  FIND & FIX — Auto-play version
// ─────────────────────────────────────────────────────────
function FindFix({ onComplete }: { onComplete?: () => void }) {
  const wrapperRef  = useRef<HTMLDivElement>(null);
  const badgeRef    = useRef<HTMLDivElement>(null);
  const subRef      = useRef<HTMLParagraphElement>(null);
  const scanWrapRef = useRef<HTMLDivElement>(null);
  const scanBarRef  = useRef<HTMLDivElement>(null);
  const dividerRef  = useRef<HTMLDivElement>(null);
  const bracketLRef = useRef<HTMLSpanElement>(null);
  const bracketRRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const ff1 = Array.from(wrapperRef.current!.querySelectorAll<HTMLElement>('[data-group="ff1"]'));
      const ff2 = Array.from(wrapperRef.current!.querySelectorAll<HTMLElement>('[data-group="ff2"]'));
      const ff3 = Array.from(wrapperRef.current!.querySelectorAll<HTMLElement>('[data-group="ff3"]'));

      // INITIAL STATES
      gsap.set(badgeRef.current, { opacity: 0, y: -20 });
      gsap.set(ff1, { opacity: 0, x: -80 });
      gsap.set(ff2, { opacity: 0, scale: 1.5, y: 40, transformOrigin: "center bottom" });
      gsap.set(ff3, { opacity: 0, x: 60 });
      gsap.set(subRef.current, { opacity: 0, y: 20 });
      gsap.set(dividerRef.current, { scaleX: 0, transformOrigin: "center center" });
      gsap.set(bracketLRef.current, { opacity: 0, x: -28 });
      gsap.set(bracketRRef.current, { opacity: 0, x: 28 });
      gsap.set(scanWrapRef.current, { opacity: 0 });
      gsap.set(scanBarRef.current, { scaleX: 0, transformOrigin: "left center" });

      const tl = gsap.timeline({
        delay: 0.8,
        onComplete: () => {
          if (onComplete) onComplete();
        }
      });

      tl
        .to(badgeRef.current, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" })
        .to(ff1, { opacity: 1, x: 0, duration: 1.2, stagger: 0.04, ease: "power3.out" }, "-=0.4")
        .to(ff2, { opacity: 1, scale: 1, y: 0, duration: 1.2, stagger: 0.1, ease: "back.out(1.4)" }, "-=0.8")
        .to([bracketLRef.current, bracketRRef.current], { opacity: 1, x: 0, duration: 0.6, ease: "power3.out" }, "-=0.6")
        .to(dividerRef.current, { scaleX: 1, duration: 1, ease: "expo.out" }, "-=0.4")
        .to(ff3, { opacity: 1, x: 0, duration: 1.2, stagger: { each: 0.03, from: "end" }, ease: "power3.out" }, "-=0.8")
        .to(scanWrapRef.current, { opacity: 0.75, duration: 0.3 }, "-=0.4")
        .to(scanBarRef.current, { scaleX: 1, duration: 0.8, ease: "power2.inOut" })
        .to(scanWrapRef.current, { opacity: 0, duration: 0.5 })
        .to(subRef.current, { opacity: 1, y: 0, duration: 1.2, ease: "power2.out" }, "-=0.6")
        .to({}, { duration: 1.5 }); // Final pause

    }, wrapperRef);
    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div ref={wrapperRef} className="relative w-full h-screen overflow-hidden flex flex-col items-center justify-center bg-transparent">
        {/* Background radial glow */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: "44%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: 700, height: 500,
            borderRadius: "50%",
            background: "radial-gradient(ellipse, rgba(var(--accent-rgb),0.35) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        {/* ── SCAN LINE ─────────────────────────────── */}
        <div
          ref={scanWrapRef}
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: 0,
            width: "100%",
            height: 2,
            overflow: "hidden",
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          <div
            ref={scanBarRef}
            style={{
              width: "100%",
              height: "100%",
              background: "linear-gradient(90deg, transparent 0%, var(--accent) 35%, #f43f5e 65%, transparent 100%)",
              boxShadow: "0 0 25px 8px rgba(var(--accent-rgb),0.6)",
            }}
          />
        </div>

        {/* ── MAIN CONTENT ─────────────────────────────── */}
        <div
          style={{
            position: "relative",
            zIndex: 10,
            textAlign: "center",
            padding: "0 1.5rem",
            maxWidth: "90rem",
            width: "100%",
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Badge */}
          <div
            ref={badgeRef}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              marginBottom: "2.5rem",
              padding: "0.375rem 1rem",
              borderRadius: "9999px",
              fontSize: "0.625rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.24em",
              border: "1px solid rgba(var(--accent-rgb),0.22)",
              background: "rgba(var(--accent-rgb),0.06)",
              color: "var(--accent)",
            }}
          >
            <span
              style={{
                width: 5, height: 5, borderRadius: "50%",
                background: "var(--accent)", display: "inline-block",
                animation: "ffPulse 1.5s ease-in-out infinite",
              }}
            />
            ShieldSentinel · AI-Powered Threat Intelligence
          </div>

          {/* "Find &" */}
          <div
            style={{
              display: "block",
              fontSize: "clamp(2rem, 5.5vw, 5rem)",
              fontWeight: 900,
              letterSpacing: "-0.01em",
              textTransform: "uppercase",
              lineHeight: 1,
              marginBottom: "0.1em",
            }}
          >
            <CharSpans text="Find &" dataGroup="ff1" style={{ color: "rgba(250,250,250,0.32)" }} />
          </div>

          {/* [ FIX ] */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 0.88,
              gap: "0.06em",
            }}
          >
            <span
              ref={bracketLRef}
              style={{
                display: "inline-block",
                fontSize: "clamp(3rem, 10vw, 11rem)",
                fontWeight: 900,
                color: "rgba(var(--accent-rgb),0.28)",
                fontFamily: "monospace",
                lineHeight: 1,
              }}
            >
              [
            </span>

            <span
              style={{
                display: "inline-block",
                fontSize: "clamp(5.5rem, 18vw, 18rem)",
                fontWeight: 900,
                letterSpacing: "-0.04em",
                lineHeight: 1,
              }}
            >
              <CharSpans text="FIX" dataGroup="ff2" style={{ background: "linear-gradient(to right, var(--accent), #ff4d7e, var(--accent-secondary))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }} />
            </span>

            <span
              ref={bracketRRef}
              style={{
                display: "inline-block",
                fontSize: "clamp(3rem, 10vw, 11rem)",
                fontWeight: 900,
                color: "rgba(var(--accent-rgb),0.28)",
                fontFamily: "monospace",
                lineHeight: 1,
              }}
            >
              ]
            </span>
          </div>

          {/* Divider */}
          <div
            ref={dividerRef}
            style={{
              height: 1,
              background:
                "linear-gradient(90deg, transparent, rgba(var(--accent-rgb),0.45) 30%, rgba(244, 63, 94, 0.45) 70%, transparent)",
              margin: "0.4em auto 0.32em",
              maxWidth: 560,
              width: "100%"
            }}
          />

          {/* "Automatically." */}
          <div
            style={{
              display: "block",
              fontSize: "clamp(1.8rem, 5vw, 4.5rem)",
              fontWeight: 900,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1,
              marginBottom: "2.8rem",
            }}
          >
            <CharSpans text="Automatically." dataGroup="ff3" style={{ color: "var(--text)" }} />
          </div>

          {/* Description */}
          <p
            ref={subRef}
            style={{
              maxWidth: 540,
              margin: "0 auto",
              fontSize: "clamp(0.9rem, 1.55vw, 1.08rem)",
              lineHeight: 1.78,
              color: "var(--muted)",
              fontWeight: 400,
              textAlign: "left",
              paddingLeft: "1.1rem",
              borderLeft: "2px solid rgba(var(--accent-rgb),0.35)",
            }}
          >
            ShieldSentinel blends offensive security research with AI analysis to
            provide real-time vulnerability detection and production-ready remediation.
          </p>
        </div>

        {/* Corner accents */}
        {([
          { top: 20, left: 20, borderTop: "1px solid rgba(var(--accent-rgb),0.2)", borderLeft: "1px solid rgba(var(--accent-rgb),0.2)" },
          { top: 20, right: 20, borderTop: "1px solid rgba(var(--accent-rgb),0.2)", borderRight: "1px solid rgba(var(--accent-rgb),0.2)" },
          { bottom: 20, left: 20, borderBottom: "1px solid rgba(var(--accent-rgb),0.2)", borderLeft: "1px solid rgba(var(--accent-rgb),0.2)" },
          { bottom: 20, right: 20, borderBottom: "1px solid rgba(var(--accent-rgb),0.2)", borderRight: "1px solid rgba(var(--accent-rgb),0.2)" },
        ] as React.CSSProperties[]).map((s, i) => (
          <div key={i} aria-hidden style={{ position: "absolute", width: 36, height: 36, ...s }} />
        ))}

        <style>{`
          @keyframes ffPulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50%       { opacity: 0.35; transform: scale(0.75); }
          }
        `}</style>
    </div>
  );
}

export default function Testing3({ onComplete }: { onComplete?: () => void }) {
  return <FindFix onComplete={onComplete} />;
}