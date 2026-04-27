import { useRef, useEffect } from "react";
import { gsap } from "gsap";

/* ─── Animated counter ─── */
export function AnimatedCounter({ target, suffix = "" }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { innerText: 0 }, {
        innerText: target,
        duration: 2,
        ease: "power2.out",
        snap: { innerText: 1 },
        scrollTrigger: { trigger: el, start: "top 95%" },
        onUpdate() {
          if (el) el.textContent = Math.round(parseFloat(el.innerText || "0")) + suffix;
        },
      });
    });
    return () => ctx.revert();
  }, [target, suffix]);
  return <span ref={ref} className="tabular-nums font-bold">0{suffix}</span>;
}

/* ─── Floating orbs (Clean theme version) ─── */
export function FloatingOrbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[
        { w: 400, h: 400, x: "15%", y: "-5%", color: "var(--accent-rgb)", dur: "20s" },
        { w: 300, h: 300, x: "70%", y: "15%", color: "var(--accent-rgb)", dur: "25s" },
        { w: 350, h: 350, x: "40%", y: "55%", color: "var(--accent-rgb)", dur: "22s" },
      ].map((orb, i) => (
        <div
          key={i}
          className="absolute rounded-full animate-float-slow"
          style={{
            width: orb.w, height: orb.h, left: orb.x, top: orb.y,
            background: `radial-gradient(circle, rgba(${orb.color},var(--orb-opacity)) 0%, transparent 70%)`,
            transform: "translateZ(0)",
            animationDuration: orb.dur,
            animationDelay: `${i * 2}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ─── Split text helper ─── */
export const splitText = (text: string) =>
  text.split("").map((c, i) => (
    <span key={i} className="char inline-block" style={{ display: c === " " ? "inline" : "inline-block" }}>
      {c === " " ? "\u00A0" : c}
    </span>
  ));
