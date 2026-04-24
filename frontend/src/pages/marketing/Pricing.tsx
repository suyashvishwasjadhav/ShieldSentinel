import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Check, X, Zap, Star, ArrowRight,
  Crown, Building2, ChevronDown, Shield,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { LandingFooter } from "../../components/pre_login/LandingFooter";

gsap.registerPlugin(ScrollTrigger);

const splitText = (text: string) =>
  text.split("").map((c, i) => (
    <span key={i} className="char inline-block" style={{ display: c === " " ? "inline" : "inline-block" }}>
      {c === " " ? "\u00A0" : c}
    </span>
  ));

interface PlanFeature {
  text: string;
  included: boolean;
}

interface Plan {
  name: string;
  icon: any;
  price: { monthly: number; yearly: number };
  desc: string;
  badge?: string;
  color: string;
  features: PlanFeature[];
  cta: string;
  popular?: boolean;
}

const plans: Plan[] = [
  {
    name: "Free",
    icon: Zap,
    price: { monthly: 0, yearly: 0 },
    desc: "Perfect for individual developers exploring security scanning.",
    color: "#8b8ba8",
    cta: "Get Started",
    features: [
      { text: "5 URL scans per month", included: true },
      { text: "Basic vulnerability detection", included: true },
      { text: "OWASP Top 10 coverage", included: true },
      { text: "Community support", included: true },
      { text: "AI-powered code fixes", included: false },
      { text: "WAF rule generation", included: false },
      { text: "Compliance reports (PDF)", included: false },
      { text: "GitHub repo scanning", included: false },
      { text: "API access", included: false },
      { text: "Priority support", included: false },
    ],
  },
  {
    name: "Pro",
    icon: Star,
    price: { monthly: 29, yearly: 24 },
    desc: "For developers and small teams who need comprehensive scanning.",
    badge: "Most Popular",
    color: "var(--accent)",
    popular: true,
    cta: "Start Pro Trial",
    features: [
      { text: "100 URL scans per month", included: true },
      { text: "200+ attack vector simulation", included: true },
      { text: "OWASP Top 10 coverage", included: true },
      { text: "Email support (24h response)", included: true },
      { text: "AI-powered code fixes", included: true },
      { text: "WAF rule generation", included: true },
      { text: "Compliance reports (PDF)", included: true },
      { text: "GitHub repo scanning", included: true },
      { text: "API access", included: false },
      { text: "Priority support", included: false },
    ],
  },
  {
    name: "Enterprise",
    icon: Building2,
    price: { monthly: 99, yearly: 79 },
    desc: "For teams needing unlimited scanning, API access, and premium support.",
    badge: "Best Value",
    color: "#f59e0b",
    cta: "Contact Sales",
    features: [
      { text: "Unlimited scans", included: true },
      { text: "200+ attack vector simulation", included: true },
      { text: "Full compliance coverage", included: true },
      { text: "Priority support (1h response)", included: true },
      { text: "AI-powered code fixes", included: true },
      { text: "WAF rule generation", included: true },
      { text: "Compliance reports (PDF)", included: true },
      { text: "GitHub repo scanning", included: true },
      { text: "Full API access", included: true },
      { text: "Dedicated account manager", included: true },
    ],
  },
];

const faqs = [
  { q: "Can I switch plans anytime?", a: "Absolutely. You can upgrade, downgrade, or cancel your plan at any time. Changes take effect immediately and we'll prorate any charges." },
  { q: "What happens when I exceed my scan limit?", a: "You'll receive a notification at 80% usage. Once you hit your limit, you can upgrade your plan or wait until the next billing cycle." },
  { q: "Is there a free trial for paid plans?", a: "Yes! Pro plan comes with a 14-day free trial. No credit card required to start. Enterprise plans include a custom demo and trial period." },
  { q: "How is the yearly pricing calculated?", a: "Yearly pricing gives you 2 months free compared to monthly billing. You're billed once annually and can cancel anytime." },
  { q: "Do you offer discounts for startups or open-source?", a: "Yes! We offer 50% off for startups under 2 years old and free Pro plans for qualifying open-source maintainers. Contact us to apply." },
  { q: "What payment methods do you accept?", a: "We accept all major credit cards (Visa, Mastercard, Amex), PayPal, and wire transfers for Enterprise plans." },
];

export default function Pricing() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [isYearly, setIsYearly] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".pricing-hero-line", {
        y: 80, opacity: 0, rotationX: 50, transformOrigin: "50% 100%",
        stagger: 0.12, duration: 1, ease: "power4.out", delay: 0.2,
      });
      gsap.from(".pricing-hero-sub", { y: 30, opacity: 0, duration: 0.7, delay: 0.5, ease: "power3.out" });
      gsap.from(".pricing-toggle", { y: 20, opacity: 0, duration: 0.5, delay: 0.7, ease: "power3.out" });

      gsap.utils.toArray<HTMLElement>(".pricing-card").forEach((card, i) => {
        gsap.fromTo(card,
          { y: 120, opacity: 0, scale: 0.85, rotateX: 12 },
          {
            y: 0, opacity: 1, scale: 1, rotateX: 0,
            duration: 0.9, delay: 0.3 + i * 0.15, ease: "power3.out",
            scrollTrigger: { trigger: card, start: "top 92%", toggleActions: "play none none reverse" },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".section-title").forEach((el) => {
        const chars = el.querySelectorAll(".char");
        gsap.fromTo(chars,
          { y: 80, opacity: 0, rotationX: 100, transformOrigin: "50% 100%" },
          {
            y: 0, opacity: 1, rotationX: 0,
            stagger: 0.025, duration: 0.6, ease: "back.out(1.7)",
            scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".faq-item").forEach((el, i) => {
        gsap.fromTo(el,
          { y: 50, opacity: 0 },
          {
            y: 0, opacity: 1,
            duration: 0.7, delay: i * 0.08, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", toggleActions: "play none none reverse" },
          }
        );
      });
      ScrollTrigger.refresh();
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="bg-bg min-h-screen overflow-x-hidden">

      {/* ═══════ HERO ═══════ */}
      <section className="relative pt-32 pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-25" />
        <div className="absolute inset-0 bg-radial-glow" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/20 bg-accent/5 mb-8"
            initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5, ease: "backOut" }}
          >
            <Crown className="w-3.5 h-3.5 text-accent" />
            <span className="text-xs font-medium text-accent tracking-wide">SIMPLE, TRANSPARENT PRICING</span>
          </motion.div>

          <div className="overflow-hidden mb-3" style={{ perspective: "600px" }}>
            <h1 className="pricing-hero-line text-5xl sm:text-6xl md:text-7xl font-head font-800 text-text leading-[1.05] tracking-tight">
              Plans for every
            </h1>
          </div>
          <div className="overflow-hidden mb-8" style={{ perspective: "600px" }}>
            <h1 className="pricing-hero-line text-5xl sm:text-6xl md:text-7xl font-head font-800 leading-[1.05] tracking-tight">
              <span className="bg-gradient-to-r from-[#a5b4fc] via-[#6366f1] to-[#8b5cf6] bg-clip-text text-transparent">stage of growth</span>
            </h1>
          </div>

          <p className="pricing-hero-sub text-lg text-muted max-w-xl mx-auto mb-10">
            Start free, scale as you grow. All plans include core security features.
          </p>

          {/* toggle */}
          <div className="pricing-toggle flex items-center justify-center gap-4">
            <span className={`text-sm font-medium transition-colors ${!isYearly ? "text-text" : "text-muted"}`}>Monthly</span>
            <button
              onClick={() => setIsYearly(!isYearly)}
              className="relative w-14 h-7 rounded-full bg-card border border-[rgba(255,255,255,0.08)] transition-colors"
            >
              <motion.div
                className="absolute top-0.5 w-6 h-6 rounded-full bg-accent shadow-accent"
                animate={{ left: isYearly ? 30 : 2 }}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            </button>
            <span className={`text-sm font-medium transition-colors ${isYearly ? "text-text" : "text-muted"}`}>
              Yearly
              <span className="ml-2 text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full">Save 17%</span>
            </span>
          </div>
        </div>
      </section>

      {/* ═══════ PRICING CARDS ═══════ */}
      <section className="relative py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-6 items-start">
            {plans.map((plan, i) => (
              <motion.div
                key={plan.name}
                className={`pricing-card relative bg-card/60 backdrop-blur-sm border rounded-2xl p-8 transition-all duration-500 ${
                  plan.popular
                    ? "border-accent/40 shadow-accent-lg md:scale-105"
                    : "border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)]"
                }`}
                whileHover={{ y: -8 }}
                style={{ perspective: "800px" }}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-semibold"
                    style={{ background: plan.color, color: "#fff" }}
                  >
                    {plan.badge}
                  </div>
                )}

                <div className="flex items-center gap-3 mb-6">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: `${plan.color}15`, border: `1px solid ${plan.color}30` }}
                  >
                    <plan.icon className="w-5 h-5" style={{ color: plan.color }} />
                  </div>
                  <h3 className="text-xl font-head font-700 text-text">{plan.name}</h3>
                </div>

                <div className="mb-6">
                  <div className="flex items-end gap-1">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={isYearly ? "yearly" : "monthly"}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -20, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="text-4xl font-head font-800 text-text"
                      >
                        ${isYearly ? plan.price.yearly : plan.price.monthly}
                      </motion.span>
                    </AnimatePresence>
                    {plan.price.monthly > 0 && (
                      <span className="text-muted text-sm mb-1">/month</span>
                    )}
                  </div>
                  {isYearly && plan.price.monthly > 0 && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-xs text-accent mt-1"
                    >
                      Billed annually (${plan.price.yearly * 12}/yr)
                    </motion.p>
                  )}
                </div>

                <p className="text-sm text-muted mb-8 leading-relaxed">{plan.desc}</p>

                <motion.button
                  onClick={() => navigate(isLoggedIn ? "/settings" : "/signup")}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-300 mb-8 ${
                    plan.popular
                      ? "bg-accent text-white hover:shadow-accent"
                      : "bg-card border border-[rgba(255,255,255,0.08)] text-text hover:border-accent/30"
                  }`}
                >
                  {plan.cta}
                </motion.button>

                <div className="space-y-3">
                  {plan.features.map((feat, j) => (
                    <div key={j} className="flex items-center gap-3">
                      {feat.included ? (
                        <Check className="w-4 h-4 text-success flex-shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-dim flex-shrink-0" />
                      )}
                      <span className={`text-sm ${feat.included ? "text-muted" : "text-dim"}`}>
                        {feat.text}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ COMPARISON TABLE (DESKTOP) ═══════ */}
      <section className="relative py-24 hidden lg:block">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-16">
            <div className="section-title text-3xl sm:text-4xl font-head font-800 text-text mb-4">
              {splitText("Compare all features")}
            </div>
          </div>
          <div className="bg-card/40 border border-[rgba(255,255,255,0.06)] rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[rgba(255,255,255,0.06)]">
                  <th className="text-left p-5 text-sm text-muted font-medium">Feature</th>
                  {plans.map((p) => (
                    <th key={p.name} className="p-5 text-center">
                      <span className="text-sm font-head font-600" style={{ color: p.color }}>{p.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plans[0].features.map((feat, j) => (
                  <tr key={j} className="border-b border-[rgba(255,255,255,0.03)] hover:bg-surface/30 transition-colors">
                    <td className="p-4 text-sm text-muted">{feat.text}</td>
                    {plans.map((p) => (
                      <td key={p.name} className="p-4 text-center">
                        {p.features[j]?.included ? (
                          <Check className="w-5 h-5 text-success mx-auto" />
                        ) : (
                          <X className="w-5 h-5 text-dim mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ═══════ FAQ ═══════ */}
      <section className="relative py-32 overflow-hidden">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-16">
            <div className="section-title text-4xl sm:text-5xl font-head font-800 text-text mb-6">
              {splitText("Common questions")}
            </div>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="faq-item bg-card/60 border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden hover:border-[rgba(255,255,255,0.1)] transition-all duration-300"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-5 text-left"
                >
                  <span className="text-sm font-medium text-text pr-4">{faq.q}</span>
                  <motion.div
                    animate={{ rotate: openFaq === i ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ChevronDown className="w-4 h-4 text-muted flex-shrink-0" />
                  </motion.div>
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <p className="px-5 pb-5 text-sm text-muted leading-relaxed">{faq.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>



      <LandingFooter />
    </div>
  );
}
