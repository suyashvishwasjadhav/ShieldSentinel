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
    <span className={className} aria-label={text} style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.25em" }}>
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
      className="relative min-h-screen flex items-center justify-center pt-24 pb-16 overflow-hidden bg-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <FloatingOrbs />
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.05]" />

      <div className="relative z-10 text-center px-4 max-w-7xl mx-auto">

        {/* Badge with scan sweep */}
        <BadgeSweep>
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span className="text-xs font-bold text-accent tracking-[0.1em] uppercase">
            Security for Modern Devs
          </span>
        </BadgeSweep>

        {/* ── "Find & Fix" — word clip-up reveal ── */}
        <div className="mb-2">
          <h1 className="text-6xl sm:text-8xl lg:text-[10rem] font-head font-900 text-text leading-[0.85] tracking-tighter">
            <WordReveal
              text="Find & Fix"
              delayStart={0.3}
              staggerDelay={0.11}
            />
          </h1>
        </div>

        {/* ── "Automatically." — cycling blur-morph ── */}
        <div className="mb-6" style={{ overflow: "hidden" }}>
          <h1 className="text-6xl sm:text-8xl lg:text-[10rem] font-head font-900 text-accent leading-[0.85] tracking-tighter">
            <CyclingWord />
          </h1>
        </div>

        {/* ── Paragraph — word stagger ── */}
        <ParagraphReveal
          text="ShieldSentinel blends offensive security research with AI analysis to provide real-time vulnerability detection and production-ready remediation."
          className="text-xl sm:text-2xl lg:text-3xl text-muted max-w-2xl mx-auto mb-8 leading-relaxed font-medium px-4"
          delayStart={1.6}
        />

        {/* ── CTAs ── */}
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 2.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="hero-cta flex flex-col sm:flex-row items-center justify-center gap-6"
        >
          <motion.button
            onClick={() => navigate(isLoggedIn ? "/dashboard" : "/signup")}
            whileHover={{ scale: 1.05, boxShadow: "0 20px 40px -10px rgba(var(--accent-rgb), 0.4)" }}
            whileTap={{ scale: 0.95 }}
            className="group relative px-12 py-5 bg-gradient-to-br from-accent to-accent-secondary rounded-2xl text-white font-bold text-xl 
                       shadow-[0_15px_30px_-10px_rgba(var(--accent-rgb),0.3)] transition-all duration-300"
          >
            <span className="relative z-10 flex items-center gap-3">
              {isLoggedIn ? "Go to Dashboard" : "Get Started Free"}
              <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
            </span>
          </motion.button>

          <button
            onClick={() =>
              document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })
            }
            className="px-8 py-5 rounded-2xl border border-border text-text hover:bg-card transition-all duration-300 text-xl font-bold"
          >
            How it works
          </button>
        </motion.div>
      </div>
    </motion.section>
  );
}