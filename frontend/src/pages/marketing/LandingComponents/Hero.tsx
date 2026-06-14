import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { FloatingOrbs } from "./Common";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";

// ─── Word-clip reveal: each word snaps up from hidden overflow ────────────────
// Wraps every word in an overflow:hidden box so the word slides up into view
function WordReveal({
  text,
  className = "",
  delayStart = 0,
  staggerDelay = 0.08,
}: {
  text: string;
  className?: string;
  delayStart?: number;
  staggerDelay?: number;
}) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text} style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.25em", justifyContent: "center" }}>
      {words.map((word, i) => (
        <span
          key={i}
          style={{ display: "inline-block", overflow: "hidden", lineHeight: 1 }}
        >
          <motion.span
            style={{ display: "inline-block" }}
            initial={{ y: "110%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{
              delay: delayStart + i * staggerDelay,
              duration: 0.75,
              ease: [0.16, 1, 0.3, 1], // expo.out
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

// ─── Cycling word with blur-morph transition ──────────────────────────────────
const CYCLE_WORDS = ["Instantly.", "Accurately.", "Automatically."];

function CyclingWord({ className = "" }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const cycleCount = useRef(0);

  useEffect(() => {
    // Wait for "Find & Fix" to finish, then start cycling
    const startDelay = setTimeout(() => {
      const id = setInterval(() => {
        cycleCount.current += 1;
        if (cycleCount.current >= CYCLE_WORDS.length - 1) {
          // Reached "Automatically." — stop and lock
          setIndex(CYCLE_WORDS.length - 1);
          setDone(true);
          clearInterval(id);
        } else {
          setIndex((prev) => prev + 1);
        }
      }, 820);
      return () => clearInterval(id);
    }, 900); // starts after "Find & Fix" has mostly landed

    return () => clearTimeout(startDelay);
  }, []);

  return (
    <span
      className={className}
      style={{ display: "inline-block", position: "relative" }}
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        <motion.span
          key={index}
          style={{ display: "inline-block" }}
          initial={{ y: 60, opacity: 0, filter: "blur(12px)", scale: 0.92 }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)", scale: 1 }}
          exit={{ y: -48, opacity: 0, filter: "blur(8px)", scale: 1.04 }}
          transition={{
            duration: 0.52,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {/* Accent underline only on the final settled word */}
          {done ? (
            <span style={{ position: "relative", display: "inline-block" }}>
              {CYCLE_WORDS[index]}
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.3, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  position: "absolute",
                  bottom: "-6px",
                  left: 0,
                  right: 0,
                  height: "4px",
                  background: "var(--accent)",
                  transformOrigin: "left",
                  borderRadius: "2px",
                  opacity: 0.6,
                }}
              />
            </span>
          ) : (
            CYCLE_WORDS[index]
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// ─── Paragraph word-stagger ───────────────────────────────────────────────────
function ParagraphReveal({
  text,
  className = "",
  delayStart = 0,
}: {
  text: string;
  className?: string;
  delayStart?: number;
}) {
  const words = text.split(" ");
  return (
    <p className={className} aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          style={{ display: "inline-block", marginRight: "0.28em" }}
          initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{
            delay: delayStart + i * 0.028,
            duration: 0.5,
            ease: "easeOut",
          }}
        >
          {word}
        </motion.span>
      ))}
    </p>
  );
}

// ─── Badge scan-line sweep ────────────────────────────────────────────────────
function BadgeSweep({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      style={{ borderColor: "var(--accent)", backgroundColor: "rgba(var(--accent-rgb), 0.1)", position: "relative", overflow: "hidden" }}
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="hero-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-4"
    >
      {children}
      {/* scan line sweeps across once */}
      <motion.span
        initial={{ x: "-100%", opacity: 0.6 }}
        animate={{ x: "200%", opacity: 0 }}
        transition={{ delay: 0.8, duration: 0.9, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)",
          opacity: 0.25,
          pointerEvents: "none",
        }}
      />
    </motion.div>
  );
}

// ─── Main Hero ────────────────────────────────────────────────────────────────
export function Hero({ isLoggedIn }: { isLoggedIn: boolean }) {
  const navigate = useNavigate();

  return (
    <motion.section
      className="relative min-h-screen flex items-center justify-center pt-12 pb-16 sm:pt-24 overflow-hidden bg-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.05]" />

      <div className="relative z-10 text-center px-4 max-w-7xl mx-auto -mt-20 sm:mt-0">

        {/* Badge with scan sweep */}
        <BadgeSweep>
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span className="text-xs font-bold text-accent tracking-[0.1em] uppercase">
            Security for Modern Devs
          </span>
        </BadgeSweep>

        {/* ── "Find & Fix" — word clip-up reveal ── */}
        <div className="mb-2">
          <h1 className="text-[clamp(3.5rem,15vw,10rem)] font-head font-900 text-text leading-[0.95] tracking-tighter px-4 py-2">
            <WordReveal
              text="Find & Fix"
              delayStart={0.3}
              staggerDelay={0.11}
            />
          </h1>
        </div>

        {/* ── "Automatically." — cycling blur-morph ── */}
        <div className="mb-6" style={{ overflow: "hidden" }}>
          <h1 className="text-[clamp(2.75rem,12.5vw,10rem)] font-head font-900 text-accent leading-[0.95] tracking-tighter px-4 py-2">
            <CyclingWord />
          </h1>
        </div>

        {/* ── Paragraph — word stagger ── */}
        <ParagraphReveal
          text="ShieldSentinel blends offensive security research with AI analysis to provide real-time vulnerability detection and production-ready remediation."
          className="text-base sm:text-xl lg:text-2xl text-muted max-w-2xl mx-auto mb-8 leading-relaxed font-medium px-4"
          delayStart={1.6}
        />

        {/* ── CTA ── */}
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 2.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="hero-cta flex items-center justify-center pt-4"
        >
          <button 
            onClick={() => navigate(isLoggedIn ? "/dashboard" : "/signup")}
            className="relative flex items-center gap-1 bg-accent pl-8 pr-12 py-4 sm:px-12 sm:py-5 border-4 border-accent text-lg sm:text-xl rounded-2xl font-bold text-white cursor-pointer overflow-hidden transition-all duration-500 ease-custom hover:text-accent hover:rounded-[2rem] group"
          >
            {/* Left arrow that slides in */}
            <svg viewBox="0 0 24 24" className="absolute w-7 fill-white z-[9] transition-all duration-500 ease-custom -left-1/4 group-hover:left-5 group-hover:fill-accent" xmlns="http://www.w3.org/2000/svg">
              <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
            </svg>
            
            <span className="relative z-[1] transition-all duration-500 ease-custom group-hover:translate-x-5">
              {isLoggedIn ? "Go to Dashboard" : "Get Started Free"}
            </span>

            {/* Expanding circle background */}
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-white rounded-full opacity-0 transition-all duration-700 ease-custom group-hover:w-[350px] group-hover:h-[350px] group-hover:opacity-100" />
            
            {/* Right arrow that slides out */}
            <svg viewBox="0 0 24 24" className="absolute w-7 fill-white z-[9] transition-all duration-500 ease-custom right-5 group-hover:-right-1/4 group-hover:fill-accent" xmlns="http://www.w3.org/2000/svg">
              <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
            </svg>
          </button>
        </motion.div>
      </div>
    </motion.section>
  );
}