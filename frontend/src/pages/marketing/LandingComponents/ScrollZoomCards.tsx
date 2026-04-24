"use client";

import { useEffect, useRef } from "react";
import { motion, useScroll, useTransform, useSpring, MotionValue } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// ─── Types ────────────────────────────────────────────────────────────────────
interface Card {
    id: number;
    title: string;
    subtitle: string;
    tag: string;
    color: string;
    accent: string;
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const CARDS: Card[] = [
    {
        id: 1,
        title: "Dynamic Scanning",
        subtitle: "Interrogates applications in real time, catching behavioral bugs static analysis misses.",
        tag: "DAST",
        color: "var(--surface)",
        accent: "var(--accent)",
    },
    {
        id: 2,
        title: "Zero-Day Discovery",
        subtitle: "Leverages bleeding-edge vulnerability research to identify undocumented exploitation paths.",
        tag: "RESEARCH",
        color: "var(--bg)",
        accent: "#0d9488",
    },
    {
        id: 3,
        title: "Infrastructure Maps",
        subtitle: "Maps your entire external attack surface, including hidden subdomains and rogue APIs.",
        tag: "RECON",
        color: "var(--surface)",
        accent: "#2dd4bf",
    },
    {
        id: 4,
        title: "AI Triage Engine",
        subtitle: "Deduplicates findings intelligently. Stop wading through endless false positives.",
        tag: "TRIAGE",
        color: "var(--bg)",
        accent: "#0d9488",
    },
];

// ─── Lenis Smooth Scroll Hook ─────────────────────────────────────────────────
function useLenis() {
    useEffect(() => {
        let lenis: any;
        let raf: (time: number) => void;

        const initLenis = async () => {
            try {
                const LenisModule = await import("lenis");
                const Lenis = LenisModule.default;

                lenis = new Lenis({
                    duration: 1.4,
                    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                    smoothWheel: true,
                    wheelMultiplier: 1,
                    touchMultiplier: 2,
                });

                lenis.on("scroll", ScrollTrigger.update);

                raf = (time: number) => {
                    lenis.raf(time * 1000);
                };
                gsap.ticker.add(raf);
                gsap.ticker.lagSmoothing(0);
            } catch {
                console.info("Lenis not found; using native scroll.");
            }
        };

        initLenis();

        return () => {
            if (lenis) lenis.destroy();
            if (raf) gsap.ticker.remove(raf);
        };
    }, []);
}

// ─── Zoom Text Word ───────────────────────────────────────────────────────────
function ZoomWord({
    children,
    scrollYProgress,
    inputRange,
    scaleRange,
    opacityRange,
}: {
    children: string;
    scrollYProgress: MotionValue<number>;
    inputRange: [number, number];
    scaleRange: [number, number];
    opacityRange: [number, number];
}) {
    const scale = useTransform(scrollYProgress, inputRange, scaleRange);
    const opacity = useTransform(scrollYProgress, inputRange, opacityRange);
    const smoothScale = useSpring(scale, { stiffness: 60, damping: 20 });
    const smoothOpacity = useSpring(opacity, { stiffness: 60, damping: 20 });

    return (
        <motion.span
            style={{
                scale: smoothScale,
                opacity: smoothOpacity,
                display: "inline-block",
                transformOrigin: "center center",
                willChange: "transform, opacity",
            }}
        >
            {children}
        </motion.span>
    );
}

// ─── Individual Card ──────────────────────────────────────────────────────────
function StaggerCard({ card, index }: { card: Card; index: number }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        gsap.fromTo(
            el,
            {
                x: 180,
                y: 180,
                opacity: 0,
                scale: 0.72,
                rotate: 8,
            },
            {
                x: 0,
                y: 0,
                opacity: 1,
                scale: 1,
                rotate: 0,
                duration: 1.0,
                ease: "power4.out",
                delay: index * 0.12,
                scrollTrigger: {
                    trigger: el,
                    start: "top 92%",
                    end: "top 55%",
                    scrub: false,
                    toggleActions: "play none none reverse",
                },
            }
        );
    }, [index]);

    return (
        <div
            ref={ref}
            style={{
                background: card.color,
                borderRadius: "20px",
                padding: "36px 32px",
                border: "1px solid var(--border)",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                position: "relative",
                overflow: "hidden",
                cursor: "pointer",
                transition: "transform 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease",
                willChange: "transform",
                boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
            }}
            onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.transform = "translateY(-6px) scale(1.01)";
                (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(var(--accent-rgb), 0.4)";
                (e.currentTarget as HTMLDivElement).style.boxShadow = "0 20px 40px rgba(var(--accent-rgb), 0.15)";
            }}
            onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.transform = "translateY(0) scale(1)";
                (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
                (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 20px rgba(0,0,0,0.03)";
            }}
        >
            <div
                style={{
                    position: "absolute",
                    bottom: "-40px",
                    right: "-40px",
                    width: "140px",
                    height: "140px",
                    borderRadius: "50%",
                    background: card.accent,
                    opacity: 0.1,
                    filter: "blur(50px)",
                    pointerEvents: "none",
                }}
            />

            <span
                style={{
                    fontSize: "10px",
                    fontFamily: "'DM Mono', 'Fira Code', monospace",
                    letterSpacing: "0.2em",
                    color: card.accent,
                    fontWeight: 500,
                    textTransform: "uppercase",
                }}
            >
                {card.tag}
            </span>

            <h3
                style={{
                    fontSize: "clamp(22px, 3vw, 30px)",
                    fontFamily: "'Syne', 'Cabinet Grotesk', sans-serif",
                    fontWeight: 700,
                    color: "var(--text)",
                    margin: 0,
                    lineHeight: 1.1,
                }}
            >
                {card.title}
            </h3>

            <p
                style={{
                    fontSize: "14px",
                    fontFamily: "'DM Sans', sans-serif",
                    color: "var(--muted)",
                    margin: 0,
                    lineHeight: 1.65,
                    maxWidth: "280px",
                }}
            >
                {card.subtitle}
            </p>

            <div
                style={{
                    marginTop: "auto",
                    paddingTop: "20px",
                    display: "flex",
                    justifyContent: "flex-end",
                }}
            >
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                    <circle cx="14" cy="14" r="13.5" stroke={card.accent} strokeOpacity="0.35" />
                    <path
                        d="M10 14h8M14 10l4 4-4 4"
                        stroke={card.accent}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </div>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ScrollZoomCards() {
    useLenis();

    const containerRef = useRef<HTMLDivElement>(null);
    const heroRef = useRef<HTMLDivElement>(null);

    const { scrollYProgress } = useScroll({
        target: heroRef,
        offset: ["start start", "end start"],
    });

    const heroScale = useTransform(scrollYProgress, [0, 1], [1, 6]);
    const heroOpacity = useTransform(scrollYProgress, [0, 0.6, 1], [1, 0.4, 0]);
    const smoothHeroScale = useSpring(heroScale, { stiffness: 50, damping: 18 });
    const smoothHeroOpacity = useSpring(heroOpacity, { stiffness: 50, damping: 18 });

    const subtitleY = useTransform(scrollYProgress, [0, 0.4], [0, -60]);
    const subtitleOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);

    const sectionOpacity = useTransform(scrollYProgress, [0.5, 0.85], [0, 1]);
    const sectionY = useTransform(scrollYProgress, [0.5, 0.85], [80, 0]);

    return (
        <>
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Mono:wght@400;500&family=DM+Sans:wght@300;400;500&display=swap');
      `}</style>

            <div
                ref={containerRef}
                style={{
                    position: "relative",
                    background: "transparent",
                    minHeight: "300vh",
                    fontFamily: "'DM Sans', sans-serif",
                    overflowX: "hidden",
                }}
            >
                <div
                    ref={heroRef}
                    style={{
                        height: "200vh",
                        position: "relative",
                    }}
                >
                    <div
                        style={{
                            position: "sticky",
                            top: 0,
                            height: "100vh",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                        }}
                    >
                        {/* Noise texture overlay */}
                        <div
                            style={{
                                position: "absolute",
                                inset: 0,
                                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.02'/%3E%3C/svg%3E")`,
                                backgroundSize: "256px 256px",
                                opacity: 1,
                                mixBlendMode: "multiply",
                                pointerEvents: "none",
                                zIndex: 0,
                            }}
                        />

                        {/* Radial center red glow */}
                        <div
                            style={{
                                position: "absolute",
                                top: "50%",
                                left: "50%",
                                transform: "translate(-50%, -50%)",
                                width: "600px",
                                height: "600px",
                                borderRadius: "50%",
                                background:
                                    "radial-gradient(circle, rgba(var(--accent-rgb),0.1) 0%, transparent 70%)",
                                pointerEvents: "none",
                            }}
                        />

                        {/* Eyebrow */}
                        <motion.div
                            style={{
                                opacity: subtitleOpacity,
                                y: subtitleY,
                                zIndex: 2,
                                marginBottom: "24px",
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                            }}
                        >
                            <span
                                style={{
                                    width: "32px",
                                    height: "1px",
                                    background: "var(--accent)",
                                    display: "block",
                                }}
                            />
                            <span
                                style={{
                                    fontFamily: "'DM Mono', monospace",
                                    fontSize: "11px",
                                    letterSpacing: "0.25em",
                                    color: "var(--accent)",
                                    textTransform: "uppercase",
                                    fontWeight: "bold",
                                }}
                            >
                                Security Engine — 2026
                            </span>
                            <span
                                style={{
                                    width: "32px",
                                    height: "1px",
                                    background: "var(--accent)",
                                    display: "block",
                                }}
                            />
                        </motion.div>

                        {/* ZOOM HEADLINE */}
                        <motion.div
                            style={{
                                scale: smoothHeroScale,
                                opacity: smoothHeroOpacity,
                                zIndex: 2,
                                transformOrigin: "center center",
                                textAlign: "center",
                                lineHeight: 1,
                                userSelect: "none",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    gap: "0px",
                                }}
                            >
                                <span
                                    style={{
                                        fontFamily: "'Syne', sans-serif",
                                        fontWeight: 800,
                                        fontSize: "clamp(64px, 13vw, 160px)",
                                        color: "var(--text)",
                                        letterSpacing: "-0.03em",
                                        lineHeight: 0.9,
                                    }}
                                >
                                    DETECT
                                </span>
                                <span
                                    style={{
                                        fontFamily: "'Syne', sans-serif",
                                        fontWeight: 800,
                                        fontSize: "clamp(64px, 13vw, 160px)",
                                        color: "transparent",
                                        letterSpacing: "-0.03em",
                                        lineHeight: 0.9,
                                        WebkitTextStroke: "1.5px rgba(0,0,0,0.1)",
                                    }}
                                >
                                    EXPLOIT
                                </span>
                                <span
                                    style={{
                                        fontFamily: "'Syne', sans-serif",
                                        fontWeight: 800,
                                        fontSize: "clamp(64px, 13vw, 160px)",
                                        color: "var(--accent)",
                                        letterSpacing: "-0.03em",
                                        lineHeight: 0.9,
                                    }}
                                >
                                    DEFEND
                                </span>
                            </div>
                        </motion.div>

                        {/* Scroll hint */}
                        <motion.div
                            style={{
                                position: "absolute",
                                bottom: "40px",
                                left: "50%",
                                x: "-50%",
                                opacity: subtitleOpacity,
                                zIndex: 3,
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                gap: "10px",
                            }}
                        >
                            <span
                                style={{
                                    fontFamily: "'DM Mono', monospace",
                                    fontSize: "10px",
                                    letterSpacing: "0.2em",
                                    color: "var(--muted)",
                                    textTransform: "uppercase",
                                    fontWeight: "bold",
                                }}
                            >
                                Scroll
                            </span>
                            <motion.div
                                animate={{ y: [0, 8, 0] }}
                                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                                style={{
                                    width: "1.5px",
                                    height: "36px",
                                    background:
                                        "linear-gradient(to bottom, rgba(0,0,0,0.2), transparent)",
                                }}
                            />
                        </motion.div>
                    </div>
                </div>

                {/* ── CARDS SECTION ─────────────────────────────────────────────── */}
                <motion.div
                    style={{
                        opacity: sectionOpacity,
                        y: sectionY,
                        padding: "80px 40px 120px",
                        maxWidth: "1100px",
                        margin: "0 auto",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-end",
                            marginBottom: "56px",
                            flexWrap: "wrap",
                            gap: "24px",
                        }}
                    >
                        <div>
                            <p
                                style={{
                                    fontFamily: "'DM Mono', monospace",
                                    fontSize: "11px",
                                    letterSpacing: "0.25em",
                                    color: "var(--accent)",
                                    textTransform: "uppercase",
                                    marginBottom: "12px",
                                    fontWeight: "bold",
                                }}
                            >
                                Engineered for Scale
                            </p>
                            <h2
                                style={{
                                    fontFamily: "'Syne', sans-serif",
                                    fontWeight: 700,
                                    fontSize: "clamp(32px, 5vw, 56px)",
                                    color: "var(--text)",
                                    letterSpacing: "-0.02em",
                                    lineHeight: 1.05,
                                }}
                            >
                                Core Capabilities
                            </h2>
                        </div>
                        <p
                            style={{
                                fontFamily: "'DM Sans', sans-serif",
                                fontSize: "14px",
                                color: "var(--muted)",
                                maxWidth: "280px",
                                lineHeight: 1.7,
                                textAlign: "right",
                                fontWeight: "500",
                            }}
                        >
                            Four automated layers that make up the backbone of our offensive security engine.
                        </p>
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                            gap: "20px",
                        }}
                    >
                        {CARDS.map((card, i) => (
                            <StaggerCard key={card.id} card={card} index={i} />
                        ))}
                    </div>
                </motion.div>

                {/* ── FOOTER STRIP ──────────────────────────────────────────────── */}
                {/* 
                  Removed the bottom footer strip as it generally isn't needed 
                  in the middle of a continuous landing page with other components. 
                  (Leaving it empty for a clean seam) 
                */}
            </div>
        </>
    );
}