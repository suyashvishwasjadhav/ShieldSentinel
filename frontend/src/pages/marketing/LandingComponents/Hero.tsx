import { motion } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { FloatingOrbs } from "./Common";
import { useNavigate } from "react-router-dom";

export function Hero({ isLoggedIn }: { isLoggedIn: boolean }) {
  const navigate = useNavigate();

  return (
    <motion.section
      className="relative min-h-screen flex items-center justify-center pt-24 pb-32 overflow-hidden bg-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
    >
      <FloatingOrbs />
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.05]" />

      <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
        <motion.div
            style={{ borderColor: 'var(--accent)', backgroundColor: 'rgba(var(--accent-rgb), 0.1)' }}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="hero-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-8"
        >
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span className="text-xs font-bold text-accent tracking-[0.1em] uppercase">Security for Modern Devs</span>
        </motion.div>

        <div className="overflow-hidden mb-2">
          <motion.h1
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-5xl sm:text-7xl lg:text-9xl font-head font-900 text-text leading-[0.9] tracking-tighter"
          >
            Find & Fix
          </motion.h1>
        </div>
        <div className="overflow-hidden mb-12">
          <motion.h1
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.8, ease: "easeOut" }}
            className="text-5xl sm:text-7xl lg:text-9xl font-head font-900 text-accent leading-[0.9] tracking-tighter"
          >
            Automatically.
          </motion.h1>
        </div>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="text-xl text-muted max-w-2xl mx-auto mb-12 leading-relaxed font-medium"
        >
          ShieldSentinel blends offensive security research with AI analysis to provide real-time
          vulnerability detection and production-ready remediation.
        </motion.p>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="hero-cta flex flex-col sm:flex-row items-center justify-center gap-6"
        >
          <motion.button
            onClick={() => navigate(isLoggedIn ? "/dashboard" : "/signup")}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="group relative px-12 py-5 bg-accent rounded-2xl text-white font-bold text-xl overflow-hidden shadow-lg shadow-accent/20"
          >
            <span className="relative z-10 flex items-center gap-3">
              {isLoggedIn ? "Go to Dashboard" : "Get Started Free"}
              <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
            </span>
          </motion.button>
          <button
            onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
            className="px-8 py-5 rounded-2xl border border-border text-text hover:bg-card transition-all duration-300 text-xl font-bold"
          >
            How it works
          </button>
        </motion.div>
      </div>
    </motion.section>
  );
}
