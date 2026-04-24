import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Zap, Star, Building2, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { splitText } from "./Common";
import { gsap } from "gsap";

const plans = [
  {
    name: "Free",
    icon: Zap,
    price: { monthly: 0, yearly: 0 },
    desc: "Perfect for individual developers exploring security scanning.",
    color: "#64748b",
    cta: "Get Started",
    features: ["5 URL scans / month", "Basic vulnerability detection", "OWASP Top 10 coverage", "Community support"],
  },
  {
    name: "Pro",
    icon: Star,
    price: { monthly: 29, yearly: 24 },
    desc: "For developers and small teams who need comprehensive scanning.",
    badge: "Most Popular",
    color: "#ef4444",
    popular: true,
    cta: "Start Pro Trial",
    features: ["100 URL scans / month", "200+ attack vectors", "AI-powered code fixes", "GitHub repo scanning"],
  },
  {
    name: "Enterprise",
    icon: Building2,
    price: { monthly: 99, yearly: 79 },
    desc: "For teams needing unlimited scanning and premium support.",
    badge: "Best Value",
    color: "#f59e0b",
    cta: "Contact Sales",
    features: ["Unlimited scans", "Full compliance coverage", "Priority support (1h)", "Full API access"],
  },
];

export function PricingSection({ isLoggedIn }: { isLoggedIn: boolean }) {
  const navigate = useNavigate();
  const [isYearly, setIsYearly] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".pricing-card").forEach((card, i) => {
        gsap.fromTo(card,
          { y: 60, opacity: 0 },
          {
            y: 0, opacity: 1,
            duration: 0.7, delay: i * 0.1, ease: "power3.out",
            scrollTrigger: { trigger: card, start: "top 92%", toggleActions: "play none none reverse" },
          }
        );
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section id="pricing" ref={containerRef} className="relative py-60 overflow-hidden bg-bg">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.03]" />
      <div className="max-w-7xl mx-auto px-8">
        <div className="text-center mb-24">
          <h2 className="section-title text-5xl md:text-8xl font-head font-900 text-text mb-10 tracking-tighter italic uppercase">
            {splitText("Scale Securely.")}
          </h2>

          <div className="flex items-center justify-center gap-6 mt-12">
            <span className={`text-sm font-bold uppercase tracking-widest ${!isYearly ? "text-text" : "text-muted"}`}>Monthly</span>
            <button
              onClick={() => setIsYearly(!isYearly)}
              className="relative w-16 h-8 rounded-full bg-border p-1"
            >
              <motion.div
                className="w-6 h-6 bg-accent rounded-full shadow-lg shadow-accent/30"
                animate={{ x: isYearly ? 32 : 0 }}
              />
            </button>
            <span className={`text-sm font-bold uppercase tracking-widest ${isYearly ? "text-text" : "text-muted"}`}>
              Yearly <span className="ml-2 text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full border border-accent/20">Save 17%</span>
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {plans.map((plan, i) => (
            <div key={i} className={`pricing-card relative bg-card border rounded-[3rem] p-12 transition-colors duration-500 ${plan.popular ? "border-accent shadow-xl shadow-accent/10 scale-105 z-10" : "border-border hover:border-accent/30"}`}>
              {plan.badge && <span className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-white text-[10px] font-black px-6 py-2 rounded-full uppercase tracking-[0.2em] shadow-lg shadow-accent/40">{plan.badge}</span>}
              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-accent/5 flex items-center justify-center border border-accent/10">
                  <plan.icon className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-2xl font-head font-800 text-text">{plan.name}</h3>
              </div>
              <div className="mb-8">
                <span className="text-5xl font-head font-900 text-text">
                  ${isYearly ? plan.price.yearly : plan.price.monthly}
                </span>
                <span className="text-muted font-bold ml-2">/ month</span>
              </div>
              <p className="text-muted font-medium mb-10 leading-relaxed">{plan.desc}</p>
              <div className="space-y-4 mb-12">
                {plan.features.map((f, j) => (
                  <div key={j} className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-accent" />
                    <span className="text-sm font-bold text-dim">{f}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => navigate(isLoggedIn ? "/dashboard" : "/signup")}
                className={`w-full py-5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${plan.popular ? "bg-accent text-white shadow-lg shadow-accent/20" : "bg-surface text-text hover:bg-border border border-border"}`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
