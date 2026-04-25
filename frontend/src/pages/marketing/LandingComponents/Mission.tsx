import React, { useRef, useLayoutEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const STATS = [
  { value: "200+", label: "Attack Patterns" },
  { value: "99.9%", label: "Detection Rate" },
  { value: "12ms", label: "Avg Response" },
  { value: "247K", label: "Threats Blocked" },
];

function CharSpans({
  text,
  className,
  dataGroup,
  style,
}: {
  text: string;
  className?: string;
  dataGroup: string;
  style?: React.CSSProperties;
}) {
  return (
    <>
      {text.split("").map((char, i) => (
        <span
          key={i}
          data-group={dataGroup}
          className={className}
          style={{ display: "inline-block", willChange: "transform, opacity", ...style }}
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </>
  );
}

export function Mission() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const line1Chars = wrapperRef.current?.querySelectorAll('[data-group="line1"]') ?? [];
      const line2Chars = wrapperRef.current?.querySelectorAll('[data-group="line2"]') ?? [];
      const line3Chars = wrapperRef.current?.querySelectorAll('[data-group="line3"]') ?? [];
      const statItems = statsRef.current?.children ?? [];

      // ── Initial states ─────────────────────────────────────────────
      gsap.set([...line1Chars, ...line2Chars, ...line3Chars], {
        opacity: 0,
        y: 70,
        rotateX: -50,
        transformOrigin: "left center",
      });
      gsap.set(subRef.current, { opacity: 0, y: 30 });
      gsap.set([...statItems], { opacity: 0, y: 24 });
      gsap.set(eyebrowRef.current, { opacity: 0, scale: 0.85 });

      // ── Main scroll timeline ────────────────────────────────────────
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapperRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 1.5,
          invalidateOnRefresh: true,
        },
      });

      tl
        .to(eyebrowRef.current, { opacity: 1, scale: 1, duration: 1, ease: "back.out(1.5)" }, 0)

        .to([...line1Chars], {
          opacity: 1, y: 0, rotateX: 0,
          duration: 3, stagger: 0.04, ease: "power3.out",
        }, 0.5)

        .to([...line2Chars], {
          opacity: 1, y: 0, rotateX: 0,
          duration: 3, stagger: 0.04, ease: "power3.out",
        }, 1)

        .to([...line3Chars], {
          opacity: 1, y: 0, rotateX: 0,
          duration: 3, stagger: 0.05, ease: "power3.out",
        }, 1.5)

        .to(subRef.current, {
          opacity: 1, y: 0, duration: 2, ease: "power2.out",
        }, 2.5)

        .to([...statItems], {
          opacity: 1, y: 0, stagger: 0.2, duration: 1.5, ease: "power2.out",
        }, 3.5)

        // hold
        .to({}, { duration: 2 }, 5.5)

        // fade out
        .to(
          [eyebrowRef.current, ...line1Chars, ...line2Chars, ...line3Chars, subRef.current, ...statItems],
          { opacity: 0, y: -30, stagger: 0.01, duration: 2, ease: "power2.in" },
          7.5
        );
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={wrapperRef} style={{ height: "450vh" }}>
      <div
        className="sticky top-0 min-h-screen flex flex-col items-center justify-center overflow-visible"
        style={{ background: "transparent" }}
      >
        {/* ── Content ── */}
        <div className="relative z-10 text-center px-6 max-w-7xl mx-auto w-full">

          {/* Eyebrow badge */}
          <div
            ref={eyebrowRef}
            className="inline-flex items-center gap-2.5 mb-10 px-5 py-2 rounded-full border text-xs font-bold uppercase tracking-[0.2em]"
            style={{
              borderColor: "rgba(var(--accent-rgb),0.3)",
              background: "rgba(var(--accent-rgb),0.06)",
              color: "var(--accent)",
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full bg-accent"
              style={{ animation: "missionPulse 1.5s infinite" }}
            />
            Shield Sentinel — Active Defense System
          </div>

          {/* Headline */}
          <div
            ref={headingRef}
            className="mb-8 leading-[0.88] tracking-tighter font-black"
            style={{ fontSize: "clamp(2.5rem, 9vw, 10rem)", perspective: "1000px" }}
          >
            <div style={{ display: "block", color: "var(--text)" }}>
              <CharSpans text="Security" dataGroup="line1" />
            </div>
            <div style={{ display: "block", color: "var(--text)" }}>
              <CharSpans text="that " dataGroup="line2" />
              <CharSpans
                text="thinks"
                dataGroup="line2"
                style={{ color: "var(--accent)" }}
              />
            </div>
            <div style={{ display: "block", color: "var(--text)" }}>
              <CharSpans text="for you." dataGroup="line3" />
            </div>
          </div>

          {/* Subtitle */}
          <p
            ref={subRef}
            className="text-lg sm:text-2xl max-w-2xl mx-auto font-medium leading-relaxed mb-12 sm:mb-16 px-4"
            style={{ color: "var(--muted)", willChange: "transform, opacity" }}
          >
            Our mission is to democratize offensive security — blending human-level
            intelligence with machine-level scale to keep your stack bulletproof.
          </p>

          {/* Stats */}
          <div
            ref={statsRef}
            className="grid grid-cols-2 sm:grid-cols-4 gap-px max-w-3xl mx-auto"
            style={{ background: "var(--border)", borderRadius: 16, overflow: "hidden" }}
          >
            {STATS.map((s, i) => (
              <div
                key={i}
                className="flex flex-col items-center justify-center py-8 px-4"
                style={{ background: "var(--card)", willChange: "transform, opacity" }}
              >
                <span
                  className="text-3xl sm:text-5xl font-black mb-1"
                  style={{ color: i === 0 ? "var(--accent)" : "var(--text)" }}
                >
                  {s.value}
                </span>
                <span
                  className="text-[10px] font-bold uppercase tracking-[0.18em]"
                  style={{ color: "var(--dim)" }}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom accent line */}
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{
            height: 2,
            background: "linear-gradient(90deg, transparent, var(--accent) 50%, transparent)",
            opacity: 0.2,
          }}
        />

        <style>{`
          @keyframes missionPulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
          }
        `}</style>
      </div>
    </div>
  );
}