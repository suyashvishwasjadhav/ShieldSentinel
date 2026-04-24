import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function FinalCTA({ isLoggedIn }: { isLoggedIn: boolean }) {
  const navigate = useNavigate();

  return (
    <section className="relative py-60 bg-white">
      <div className="max-w-5xl mx-auto px-8 text-center">
        <div className="relative bg-slate-900 rounded-[5rem] p-24 md:p-32 overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-red-600/5" />
          <div className="relative z-10">
            <div className="w-24 h-24 bg-red-600/10 border border-red-600/40 rounded-[2.5rem] flex items-center justify-center mx-auto mb-12">
              <Shield className="w-12 h-12 text-red-600" />
            </div>
            <h2 className="text-5xl md:text-8xl font-head font-900 text-white leading-[0.9] mb-12 tracking-tighter">
              Secure your<br />
              <span className="text-red-600 italic">legacy.</span>
            </h2>
            <p className="text-slate-400 text-2xl max-w-xl mx-auto mb-16 font-medium leading-relaxed">
              Start with 5 free scans today. Join the new standard of offensive security.
            </p>
            <motion.button
              onClick={() => navigate(isLoggedIn ? "/dashboard" : "/signup")}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              className="px-16 py-6 bg-red-600 rounded-3xl text-white font-black text-2xl shadow-xl shadow-red-500/30"
            >
              {isLoggedIn ? "Go to Dashboard" : "Start Free Scan"}
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
