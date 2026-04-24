import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, Search, MessageCircle, Shield, Zap, Lock, Globe } from "lucide-react";
import { LandingFooter } from "../../components/pre_login/LandingFooter";
import Testing3 from "./LandingComponents/FindFix";






const FAQS = [
  {
    question: "What is ShieldSentinel?",
    answer: "ShieldSentinel is a next-generation security platform that blends offensive security research with real-time AI analysis. We help developers find, understand, and fix vulnerabilities automatically before they ever reach production.",
    category: "General"
  },
  {
    question: "How does ShieldSentinel differ from traditional scanners?",
    answer: "Traditional scanners often produce overwhelming false positives and lack context. ShieldSentinel uses deep-learning AI to contextually analyze code, providing ready-to-merge remediation code rather than just a list of problems.",
    category: "Technical"
  },
  {
    question: "Do I need security expertise to use ShieldSentinel?",
    answer: "Not at all. We've designed the platform to be developer-first. Vulnerabilities are explained in simple terms, and our AI-guided fixes make patching security holes as easy as accepting a pull request.",
    category: "General"
  },
  {
    question: "What types of vulnerabilities can it detect?",
    answer: "We cover the entire OWASP Top 10, including SQL injection, XSS, SSRF, broken authentication, and sensitive data exposure, plus secret detection (API keys/credentials) and dependency vulnerabilities.",
    category: "Security"
  },
  {
    question: "How fast are the scans?",
    answer: "Most static scans (SAST) complete in seconds for medium-sized projects. Dynamic scans (DAST) vary based on project complexity but are optimized for speed using our proprietary distributed scanning engine.",
    category: "Technical"
  },
  {
    question: "Is my source code stored on your servers?",
    answer: "Security and privacy are our priorities. We process code in ephemeral containers that are destroyed immediately after analysis. On our Enterprise plan, we offer self-hosted runners where your code never leaves your infrastructure.",
    category: "Security"
  },
  {
    question: "Does ShieldSentinel support mobile app scanning?",
    answer: "Yes, we support static analysis for both Android (Kotlin/Java) and iOS (Swift) applications, uncovering platform-specific security risks and bad practices.",
    category: "Technical"
  },
  {
    question: "Which programming languages do you support?",
    answer: "Currently, we support JavaScript/TypeScript, Python, Go, Rust, Java, Kotlin, Swift, and PHP. We are constantly adding support for new languages based on community feedback.",
    category: "Technical"
  },
  {
    question: "How does the AI remediation work?",
    answer: "When a flaw is found, our AI creates a 'Fix Proposal'. It analyzes your specific code patterns and generates a patch that solves the vulnerability without breaking your application's logic or style.",
    category: "General"
  },
  {
    question: "Can I integrate it into my CI/CD pipeline?",
    answer: "Absolutely. We have first-class integrations for GitHub Actions, GitLab CI, Bitbucket, and Jenkins. You can set up policies to block PRs that introduce critical vulnerabilities.",
    category: "General"
  },
  {
    question: "Is there a free trial or plan available?",
    answer: "Yes! We offer a 'Sentinel Free' plan for individual developers and open-source projects. It includes 3 scans per month and basic AI remediation suggestions.",
    category: "General"
  },
  {
    question: "What is a 'Managed Scan'?",
    answer: "A Managed Scan is a deep-dive security assessment performed by our AI and verified by our security researchers. It provides a human-verified guarantee of your security posture.",
    category: "Security"
  },
  {
    question: "Does it protect against Zero-Day exploits?",
    answer: "While no tool can predict every Zero-Day, our AI detects the 'behaviors' and 'patterns' typical of exploits. This heuristic approach often flags novel attack vectors that signature-based tools miss.",
    category: "Security"
  },
  {
    question: "Can I export report data?",
    answer: "Yes. Reports can be exported in PDF for compliance checks, or as JSON/CSV for integration into your internal dashboards or ticketing systems like Jira.",
    category: "General"
  },
  {
    question: "How frequent are the security database updates?",
    answer: "Our vulnerability database is updated in real-time. As soon as a CVE is published or a new exploit technique is discovered by our researchers, your next scan will include it.",
    category: "Technical"
  },
  {
    question: "Do you support API security testing?",
    answer: "Yes, specifically for REST and GraphQL APIs. We perform automated fuzzing and authorization checks to ensure your data endpoints are locked down.",
    category: "General"
  },
  {
    question: "What are 'Collaborative Reviews'?",
    answer: "This feature allows team members to comment on scan results, assign vulnerabilities to developers, and track the 'time-to-fix' directly within our dashboard.",
    category: "General"
  },
  {
    question: "Is ShieldSentinel SOC2 compliant?",
    answer: "Yes, we are SOC2 Type II compliant. We undergo regular third-party audits to ensure we maintain the highest standards of data security and operational integrity.",
    category: "Security"
  },
  {
    question: "Can I run local scans on my machine?",
    answer: "Yes, via the ShieldSentinel CLI. You can audit your local workspace before even committing your code, catching security flaws at the earliest possible stage.",
    category: "Technical"
  },
  {
    question: "How do I get notified of new vulnerabilities?",
    answer: "You can configure alerts via Email, Slack, Microsoft Teams, or Webhooks. You can even set different notification levels for different project teams.",
    category: "General"
  },
  {
    question: "What happens if I exceed my scan limit?",
    answer: "On the Free plan, you'll be prompted to upgrade or wait until the next month. Paid plans offer flexible top-ups or unlimited scanning options tailored to your team's needs.",
    category: "General"
  },
  {
    question: "Can I invite my entire team?",
    answer: "Yes. Our Pro and Enterprise plans support unlimited team members, with granular Role-Based Access Control (RBAC) to manage permissions effectively.",
    category: "General"
  },
  {
    question: "Does it handle secrets detection (like API keys)?",
    answer: "By default, every scan includes a deep check for over 800+ types of secrets, including AWS keys, Stripe tokens, SSH keys, and database credentials.",
    category: "Security"
  },
  {
    question: "What is the 'Smart IDE' feature?",
    answer: "Our IDE extensions (VS Code/JetBrains) provide real-time security linting. It highlights vulnerable code as you type and offers AI fix suggestions instantly.",
    category: "Technical"
  },
  {
    question: "How do I get support if I find a bug?",
    answer: "Our support team is available via 24/7 live chat and email. Enterprise customers also get a dedicated Success Manager and priority response times (SLA).",
    category: "General"
  }
];

function FAQItem({ item, isOpen, toggle }: { item: typeof FAQS[0], isOpen: boolean, toggle: () => void }) {
  return (
    <motion.div 
      initial={false}
      className={`border-b border-border/40 overflow-hidden ${isOpen ? 'bg-accent/[0.02]' : ''} transition-colors duration-300`}
    >
      <button
        onClick={toggle}
        className="w-full flex items-center justify-between py-6 px-1 text-left group"
      >
        <div className="flex items-center gap-4">
          <span className="flex-shrink-0 text-xs font-mono text-accent/40 group-hover:text-accent transition-colors">
            {FAQS.indexOf(item) + 1 < 10 ? `0${FAQS.indexOf(item) + 1}` : FAQS.indexOf(item) + 1}
          </span>
          <span className={`text-lg font-head font-700 tracking-tight transition-colors duration-300 ${isOpen ? 'text-accent' : 'text-text group-hover:text-accent'}`}>
            {item.question}
          </span>
        </div>
        <div className={`p-2 rounded-full border transition-all duration-300 ${isOpen ? 'bg-accent border-accent rotate-180' : 'bg-transparent border-border/60 group-hover:border-accent'}`}>
          {isOpen ? <Minus className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-muted group-hover:text-accent" />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="pb-8 pl-14 pr-12 text-[#8b8ba8] leading-relaxed text-base lg:text-lg">
              {item.answer}
              <div className="mt-4 flex gap-2">
                <span className="text-[10px] uppercase tracking-widest font-black px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">
                  {item.category}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function FAQ() {
  const faqContentRef = useRef<HTMLDivElement>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState("");

  const handleIntroComplete = () => {
    faqContentRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const filteredFaqs = FAQS.filter(f => 
    f.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    f.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
    <Testing3 onComplete={handleIntroComplete} />
    <div ref={faqContentRef} className="min-h-screen bg-bg selection:bg-accent/30 selection:text-white">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[10%] -left-[5%] w-[40%] aspect-square rounded-full bg-accent/5 blur-[120px]" />
        <div className="absolute bottom-[20%] -right-[5%] w-[35%] aspect-square rounded-full bg-red-500/5 blur-[100px]" />
      </div>

      <main className="pt-32 pb-24">
        <section className="max-w-4xl mx-auto px-6">
          {/* Header */}
          <div className="text-center mb-16 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/20"
            >
              <Zap className="w-3.5 h-3.5 text-accent" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Knowledge Base</span>
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-5xl lg:text-7xl font-head font-900 tracking-tighter text-text leading-[0.9]"
            >
              Frequently Asked <br />
              <span className="text-accent italic">Questions.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-muted text-lg max-w-xl mx-auto"
            >
              Can't find what you're looking for? Reach out to our 24/7 security experts for dedicated assistance.
            </motion.p>
          </div>

          {/* Search Bar */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="relative mb-12 group"
          >
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted group-focus-within:text-accent transition-colors" />
            <input 
              type="text" 
              placeholder="Search for a question..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-16 bg-white/[0.03] border border-border/60 rounded-2xl pl-14 pr-6 outline-none focus:border-accent focus:ring-4 focus:ring-accent/5 transition-all text-lg font-medium"
            />
          </motion.div>

          {/* FAQ List */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="space-y-1"
          >
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq, idx) => (
                <FAQItem 
                  key={idx} 
                  item={faq} 
                  isOpen={openIndex === idx} 
                  toggle={() => setOpenIndex(openIndex === idx ? null : idx)} 
                />
              ))
            ) : (
              <div className="text-center py-20 border border-dashed border-border/40 rounded-3xl">
                <p className="text-muted text-lg font-medium">No questions found matching your search.</p>
                <button onClick={() => setSearchQuery("")} className="mt-4 text-accent hover:underline font-bold uppercase text-xs tracking-widest">Clear search</button>
              </div>
            )}
          </motion.div>
          
          {/* Bottom Call to Action */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-20 p-10 rounded-3xl bg-surface border border-border/60 text-center relative overflow-hidden group"
          >
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 blur-3xl group-hover:bg-accent/10 transition-colors" />

            <div className="relative z-10 space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-6">
                <MessageCircle className="w-8 h-8 text-accent" />
              </div>
              <h3 className="text-3xl font-head font-900 tracking-tighter text-text">
                Still have <span className="text-accent underline decoration-accent/30 underline-offset-4">doubts?</span>
              </h3>
              <p className="text-muted max-w-md mx-auto">
                Join our Discord community or drop us an email. Our developers and researchers are always happy to help.
              </p>
              <div className="flex flex-wrap justify-center gap-4 pt-4">
                <button className="px-8 py-4 rounded-xl bg-accent text-white font-black text-sm uppercase tracking-widest hover:scale-105 transition-transform shadow-[0_0_30px_rgba(var(--accent-rgb),0.3)]">
                  Contact Support
                </button>
                <button className="px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-text font-black text-sm uppercase tracking-widest hover:bg-white/10 transition-all">
                  Documentation
                </button>
              </div>
            </div>
          </motion.div>

          <section className="grid md:grid-cols-2 gap-6 mt-12">
            {[
              { icon: Shield, title: "Secure Processing", text: "Code analysis happens in isolated, ephemeral environments." },
              { icon: Zap, title: "Instant Feedback", text: "Get results in real-time as you develop and push code." },
              { icon: Lock, title: "SOC2 Compliant", text: "Certified data protection and operational safety." },
              { icon: Globe, title: "Privacy First", text: "Your source code never leaves your private cloud on Enterprise." }
            ].map((feature, i) => (
              <div key={i} className="flex gap-5 p-6 rounded-2xl border border-border/40 hover:border-accent/40 transition-colors group">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-accent/5 flex items-center justify-center group-hover:bg-accent/10 transition-colors">
                  <feature.icon className="w-6 h-6 text-accent/60 group-hover:text-accent transition-colors" />
                </div>
                <div>
                  <h4 className="font-head font-800 text-text text-lg tracking-tight mb-1">{feature.title}</h4>
                  <p className="text-muted text-sm leading-relaxed">{feature.text}</p>
                </div>
              </div>
            ))}
          </section>
        </section>
      </main>
      <LandingFooter />
    </div>

    </>
  );
}
