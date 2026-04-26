import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useInView,
  AnimatePresence,
} from "framer-motion";
import {
  Shield, Target, Brain, Layers, Rocket,
  Users, Fingerprint, Globe, ArrowRight,
  Zap, Code2, Eye, Lock,
} from "lucide-react";
import { LandingFooter } from "../../components/pre_login/LandingFooter";
import { FeaturesGrid } from "./LandingComponents/FeaturesGrid";
import FindFix from "./LandingComponents/FindFix";

/* ─────────────────────────────────────────────
   Performance-safe animation variants
   All use transform + opacity only → GPU composited
───────────────────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 48, scale: 0.96 },
  visible: (i = 0) => ({
    opacity: 1, y: 0, scale: 1,
    transition: { duration: 0.65, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

const fadeIn = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.55, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

/* ─────────────────────────────────────────────
   Reusable section wrapper — Intersection Observer
   driven, not ScrollTrigger (no layout thrash)
───────────────────────────────────────────── */
function RevealSection({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={fadeUp}
      custom={delay}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────
   Mission section — replaces the laggy GSAP pin.
   Uses CSS sticky + Framer Motion scroll-linked
   opacity/scale on the compositor thread only.
───────────────────────────────────────────── */
function MissionSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  /* Spring-smoothed so it never jumps */
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 20,
    restDelta: 0.001,
  });

  const opacity = useTransform(smoothProgress, [0, 0.6], [1, 0]);
  const scale = useTransform(smoothProgress, [0, 0.6], [1, 0.88]);
  const translateY = useTransform(smoothProgress, [0, 0.6], [0, -60]);
  const subOpacity = useTransform(smoothProgress, [0, 0.15, 0.6], [0, 1, 0]);
  const subY = useTransform(smoothProgress, [0, 0.15, 0.6], [30, 0, -20]);

  return (
    <div ref={ref} className="relative" />
  );
}

/* ─────────────────────────────────────────────
   Word-by-word animated heading
───────────────────────────────────────────── */
function AnimatedHeading({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  const words = text.split(" ");

  return (
    <h2 ref={ref} className={className} aria-label={text}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          className="inline-block mr-[0.25em]"
          initial={{ opacity: 0, y: 40, rotateX: 30 }}
          animate={inView ? { opacity: 1, y: 0, rotateX: 0 } : {}}
          transition={{
            duration: 0.55,
            delay: i * 0.06,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ willChange: "transform, opacity", transformOrigin: "50% 100%", perspective: 400 }}
        >
          {word}
        </motion.span>
      ))}
    </h2>
  );
}

/* ─────────────────────────────────────────────
   Stat counter card
───────────────────────────────────────────── */
function StatCard({ num, label, i }: { num: string; label: string; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40, scale: 0.9 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 0.55, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6, scale: 1.04, transition: { duration: 0.25 } }}
      className="bg-card border border-[rgba(255,255,255,0.06)] rounded-xl p-6 text-center hover:border-accent/20"
      style={{ willChange: "transform" }}
    >
      <p className="text-2xl font-head font-800 gradient-text mb-1">{num}</p>
      <p className="text-xs text-muted">{label}</p>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
export default function About() {
  /* Hero parallax — spring-smoothed, compositor only */
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroSpring = useSpring(heroProgress, { stiffness: 80, damping: 20 });
  const heroY = useTransform(heroSpring, [0, 1], [0, -80]);
  const heroScale = useTransform(heroSpring, [0, 0.5], [1, 0.94]);
  const heroOpacity = useTransform(heroSpring, [0, 0.5], [1, 0]);

  const values = [
    { icon: Target, title: "Accuracy First", desc: "Zero false-positive commitment. Every finding is verified through real attack simulation before reporting.", color: "#ef4444" },
    { icon: Brain, title: "AI-Native", desc: "Built from the ground up with AI at its core — not bolted on. Every feature leverages machine learning.", color: "#dc2626" },
    { icon: Fingerprint, title: "Privacy by Design", desc: "Your code never leaves your control. All scanning happens in isolated, ephemeral sandboxes.", color: "#991b1b" },
    { icon: Layers, title: "Developer-First", desc: "Designed for developers, not just security teams. Integrates into your workflow, not the other way around.", color: "#b91c1c" },
    { icon: Rocket, title: "Speed Matters", desc: "Average scan completes in 12 seconds. Because security shouldn't slow down your CI/CD pipeline.", color: "#ef4444" },
    { icon: Globe, title: "Open Standards", desc: "Full support for OWASP, CVE, CWE, CVSS. Export findings in SARIF, JSON, or beautiful PDF reports.", color: "#dc2626" },
  ];

  const techStack = [
    { icon: Eye, label: "Recon Engine", desc: "Automated asset discovery, subdomain enumeration, and technology fingerprinting" },
    { icon: Zap, label: "Attack Simulation", desc: "200+ attack vectors including SQLi, XSS, CSRF, SSRF, RCE, and zero-day patterns" },
    { icon: Brain, label: "AI Core", desc: "GPT-powered vulnerability analysis with context-aware code fix generation" },
    { icon: Code2, label: "Code Intelligence", desc: "Static and dynamic analysis with support for 15+ programming languages" },
    { icon: Lock, label: "WAF Rule Engine", desc: "Automatic rule generation for Cloudflare, AWS WAF, ModSecurity, and Nginx" },
    { icon: Layers, label: "Compliance Core", desc: "Automated mapping to OWASP, PCI-DSS, HIPAA, GDPR, and SOC2 frameworks" },
  ];

  const team = [
    { name: "Jordan Patel", role: "Founder & CEO", bio: "Former penetration testing lead at a Fortune 500 cybersecurity firm with 15 years of offensive security experience." },
    { name: "Mia Nakamura", role: "Head of AI", bio: "PhD in ML Security from MIT. Previously at Google DeepMind working on adversarial machine learning." },
    { name: "Elijah Brooks", role: "Lead Engineer", bio: "Built security tooling at scale for 10+ years. Ex-Cloudflare, specializing in WAF and edge security." },
    { name: "Sophie Laurent", role: "Head of Product", bio: "Previously PM at GitHub Security. Passionate about developer-first security experiences." },
  ];

  return (

    <>
      <div className="bg-bg min-h-screen overflow-x-hidden">

        {/* ═══════════════════════════════════
          HERO — GPU parallax via Framer Spring
      ════════════════════════════════════ */}
        <motion.section
          ref={heroRef}
          style={{ y: heroY, scale: heroScale, opacity: heroOpacity, willChange: "transform, opacity" }}
          className="relative pt-32 pb-24 overflow-hidden"
        >
          {/* Static bg layers — no JS cost */}
          <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-30 pointer-events-none" />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.18) 0%, transparent 70%)",
            }}
          />

          <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
            {/* Badge */}
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/20 bg-accent/5 mb-8"
              initial={{ scale: 0.7, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <Users className="w-3.5 h-3.5 text-accent" />
              <span className="text-xs font-medium text-accent tracking-wide">OUR STORY</span>
            </motion.div>

            {/* Headline — staggered words */}
            <div className="mb-3 overflow-hidden" style={{ perspective: 800 }}>
              {["Security", "should", "be"].map((word, i) => (
                <motion.span
                  key={i}
                  className="inline-block mr-4 text-5xl sm:text-6xl md:text-7xl font-head font-800 text-text leading-[1.05] tracking-tight"
                  initial={{ opacity: 0, y: 60, rotateX: 40 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                  style={{ willChange: "transform, opacity", transformOrigin: "50% 100%" }}
                >
                  {word}
                </motion.span>
              ))}
            </div>

            <div className="mb-8 overflow-hidden" style={{ perspective: 800 }}>
              <motion.span
                className="inline-block text-5xl sm:text-6xl md:text-7xl font-head font-900 leading-[1.05] tracking-tighter uppercase"
                style={{
                  background: "linear-gradient(135deg, #f87171 0%, #dc2626 50%, #991b1b 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  willChange: "transform, opacity",
                }}
                initial={{ opacity: 0, y: 60, rotateX: 40 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: 0.7, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                Enterprise Security
              </motion.span>
            </div>

            <motion.p
              className="text-lg sm:text-xl text-muted max-w-2xl mx-auto leading-relaxed font-medium"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              We're bridging the gap between elite security expertise and everyday development through autonomous, AI-driven threat intelligence.
            </motion.p>
          </div>
        </motion.section>

        <FeaturesGrid />

        {/* ═══════════════════════════════════
          MISSION STATEMENT — sticky parallax
          No GSAP pin. Pure CSS sticky + Framer
          Motion on compositor thread.
      ════════════════════════════════════ */}
        <MissionSection />

        {/* ═══════════════════════════════════
          MISSION STATS
      ════════════════════════════════════ */}
        <section className="relative py-24 border-y border-[rgba(255,255,255,0.04)]">
          <div className="max-w-5xl mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <RevealSection>
                <span className="text-accent text-xs font-mono uppercase tracking-widest mb-4 block">
                  Our Mission
                </span>
                <h2 className="text-3xl sm:text-4xl font-head font-800 text-text mb-6 leading-tight">
                  Security for the{" "}
                  <span className="gradient-text">modern web</span>
                </h2>
                <p className="text-muted leading-relaxed mb-6">
                  Traditional security tools are expensive, complex, and built for
                  enterprise teams with dedicated security engineers. We're changing that.
                </p>
                <p className="text-muted leading-relaxed">
                  ShieldSentinel combines offensive security techniques with AI to deliver
                  enterprise-grade vulnerability analysis that any developer can understand
                  and act on — in seconds, not weeks.
                </p>
              </RevealSection>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { num: "200+", label: "Attack Vectors" },
                  { num: "15+", label: "Languages" },
                  { num: "50K+", label: "Scans Run" },
                  { num: "99%", label: "Accuracy" },
                ].map((stat, i) => (
                  <StatCard key={i} {...stat} i={i} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════
          VALUES
      ════════════════════════════════════ */}
        <section className="relative py-32 overflow-hidden">
          <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-15 pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4">
            <div className="text-center mb-20">
              <AnimatedHeading
                text="Our core values"
                className="text-4xl sm:text-5xl font-head font-800 text-text mb-6"
              />
              <RevealSection delay={0.15}>
                <p className="text-muted text-lg max-w-xl mx-auto">
                  The principles that guide every decision we make.
                </p>
              </RevealSection>
            </div>

            <motion.div
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-10%" }}
              variants={staggerContainer}
            >
              {values.map((v, i) => (
                <motion.div
                  key={i}
                  variants={fadeUp}
                  custom={i}
                  whileHover={{ y: -8, scale: 1.02, transition: { duration: 0.25, ease: "easeOut" } }}
                  className="group bg-card/60 backdrop-blur-sm border border-[rgba(255,255,255,0.06)] rounded-2xl p-8 hover:border-[rgba(255,255,255,0.14)] transition-colors duration-300"
                  style={{ willChange: "transform" }}
                >
                  {/* Icon */}
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                    style={{ background: `${v.color}18`, border: `1px solid ${v.color}35` }}
                  >
                    <v.icon className="w-6 h-6" style={{ color: v.color }} />
                  </div>
                  <h3 className="text-lg font-head font-600 text-text mb-3">{v.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{v.desc}</p>

                  {/* Hover accent line */}
                  <div
                    className="mt-5 h-[2px] w-0 group-hover:w-full rounded-full transition-all duration-500"
                    style={{ background: `linear-gradient(90deg, ${v.color}80, transparent)` }}
                  />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ═══════════════════════════════════
          TECHNOLOGY
      ════════════════════════════════════ */}
        <section className="relative py-32 bg-surface/30">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center mb-20">
              <AnimatedHeading
                text="Under the hood"
                className="text-4xl sm:text-5xl font-head font-800 text-text mb-6"
              />
              <RevealSection delay={0.15}>
                <p className="text-muted text-lg max-w-xl mx-auto">
                  The technology stack powering ShieldSentinel's scanning engine.
                </p>
              </RevealSection>
            </div>

            <motion.div
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-10%" }}
              variants={staggerContainer}
            >
              {techStack.map((tech, i) => (
                <motion.div
                  key={i}
                  variants={{
                    hidden: { opacity: 0, x: i % 2 === 0 ? -40 : 40, scale: 0.95 },
                    visible: {
                      opacity: 1, x: 0, scale: 1,
                      transition: { duration: 0.6, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                  whileHover={{ y: -6, transition: { duration: 0.22 } }}
                  className="group bg-card border border-[rgba(255,255,255,0.06)] rounded-2xl p-6 hover:border-accent/20 transition-colors duration-300"
                  style={{ willChange: "transform" }}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0 group-hover:bg-accent/20 transition-colors duration-300">
                      <tech.icon className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <h3 className="text-base font-head font-600 text-text mb-2">{tech.label}</h3>
                      <p className="text-xs text-muted leading-relaxed">{tech.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ═══════════════════════════════════
          TEAM
      ════════════════════════════════════ */}
        {/* ═══════════════════════════════════
530:           TEAM — Commented out by user request
531:       ════════════════════════════════════ */}
532:         {/* 
533:         <section className="relative py-32 overflow-hidden">
534:           <div className="max-w-5xl mx-auto px-4">
535:             <div className="text-center mb-20">
536:               <AnimatedHeading
537:                 text="Meet the team"
538:                 className="text-4xl sm:text-5xl font-head font-800 text-text mb-6"
539:               />
540:               <RevealSection delay={0.15}>
541:                 <p className="text-muted text-lg max-w-xl mx-auto">
542:                   Security experts and engineers building the future of application security.
543:                 </p>
544:               </RevealSection>
545:             </div>
546: 
547:             <motion.div
548:               className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
549:               initial="hidden"
550:               whileInView="visible"
551:               viewport={{ once: true, margin: "-10%" }}
552:               variants={staggerContainer}
553:             >
554:               {team.map((member, i) => (
555:                 <motion.div
556:                   key={i}
557:                   variants={fadeUp}
558:                   custom={i}
559:                   whileHover={{ y: -10, scale: 1.03, transition: { duration: 0.25, ease: "easeOut" } }}
560:                   className="text-center bg-card/60 border border-[rgba(255,255,255,0.06)] rounded-2xl p-8 hover:border-accent/20 transition-colors duration-300"
561:                   style={{ willChange: "transform" }}
562:                 >
563:                   <div className="relative w-16 h-16 mx-auto mb-5">
564:                     <div className="w-16 h-16 rounded-full bg-gradient-to-br from-accent/30 to-purple-500/20 border border-accent/20 flex items-center justify-center text-2xl font-head font-700 text-accent">
565:                       {member.name[0]}
566:                     </div>
567:                   </div>
568:                   <h3 className="text-base font-head font-600 text-text mb-1">{member.name}</h3>
569:                   <p className="text-xs text-accent mb-3">{member.role}</p>
570:                   <p className="text-xs text-muted leading-relaxed">{member.bio}</p>
571:                 </motion.div>
572:               ))}
573:             </motion.div>
574:           </div>
575:         </section>
576:         */}

        {/* ═══════════════════════════════════
          CTA
      ════════════════════════════════════ */}
        <section className="relative py-32">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <RevealSection>
              <div className="relative bg-gradient-to-br from-card to-surface border border-[rgba(255,255,255,0.06)] rounded-3xl p-12 sm:p-16 overflow-hidden">
                {/* Static decorative blobs */}
                <div
                  className="absolute -top-24 -right-24 w-64 h-64 rounded-full pointer-events-none"
                  style={{ background: "radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)" }}
                />
                <div
                  className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full pointer-events-none"
                  style={{ background: "radial-gradient(circle, rgba(168,85,247,0.10) 0%, transparent 70%)" }}
                />
                <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-20 pointer-events-none" />

                <div className="relative z-10">
                  <motion.h2
                    className="text-3xl sm:text-4xl font-head font-800 text-text mb-6"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  >
                    Join thousands of developers
                    <br />
                    <span className="gradient-text">shipping secure code</span>
                  </motion.h2>

                  <motion.p
                    className="text-muted text-lg max-w-lg mx-auto mb-10"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  >
                    Start scanning for free. No credit card required.
                  </motion.p>

                  <motion.div
                    className="flex flex-col sm:flex-row items-center justify-center gap-4"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link to="/signup">
                      <motion.button
                        whileHover={{
                          scale: 1.05,
                          boxShadow: "0 0 48px rgba(99,102,241,0.35)",
                          transition: { duration: 0.2 },
                        }}
                        whileTap={{ scale: 0.97 }}
                        className="group px-8 py-4 bg-accent rounded-2xl text-white font-semibold text-base flex items-center gap-2"
                        style={{ willChange: "transform" }}
                      >
                        Get Started Free
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                      </motion.button>
                    </Link>
                    <Link
                      to="/pricing"
                      className="px-8 py-4 rounded-2xl border border-[rgba(255,255,255,0.08)] text-muted hover:text-text hover:border-accent/30 transition-all duration-300 font-medium"
                    >
                      View Pricing
                    </Link>
                  </motion.div>
                </div>
              </div>
            </RevealSection>
          </div>
        </section>

        <LandingFooter />
      </div>
    </>
  );

}