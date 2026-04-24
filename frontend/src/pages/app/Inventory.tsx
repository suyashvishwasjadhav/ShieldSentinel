import { useState, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, Info, ExternalLink, ShieldCheck, 
  ArrowRight, Search, Filter, Terminal,
  Globe, Layers, ShieldAlert, Cpu, Sparkles,
  Zap, Star, Github, Box, CheckCircle2
} from "lucide-react";
import { Navbar } from "../../components/post_login/Navbar";
import { Card } from "../../components/ui/Card";
import { servicesData, ServiceDetail } from "../../lib/servicesData";
import { attackData, AttackVector } from "../../lib/attackData";
import { clsx } from "clsx";

export default function Inventory() {
  const [selectedService, setSelectedService] = useState<ServiceDetail | null>(null);
  const [filter, setFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [attackSearch, setAttackSearch] = useState("");
  const scanInputs = [
    {
      id: "zip-ingestion",
      title: "ZIP Upload Scanning",
      icon: Box,
      status: "Live",
      points: [
        "Secure extraction with anti-traversal checks",
        "Zip expansion guards to reduce zip-bomb abuse",
        "Full SAST pipeline including SQL syntax analysis",
      ],
    },
    {
      id: "github-ingestion",
      title: "GitHub URL/.git Scanning",
      icon: Github,
      status: "Live",
      points: [
        "Normalizes github.com, owner/repo, and .git inputs",
        "Safe clone flow with filtered shallow checkout",
        "Shared deep scanners + SQL injection pattern detection",
      ],
    },
    {
      id: "api-endpoint-auditor",
      title: "API Endpoint Security Auditing",
      icon: ShieldCheck,
      status: "Live",
      points: [
        "Detects unprotected internal/debug API routes",
        "Flags auth endpoints missing rate-limiting hints",
        "Checks destructive GET usage and missing input validation",
      ],
    },
    {
      id: "frontend-security-checker",
      title: "Frontend Security Auditing",
      icon: ShieldAlert,
      status: "Live",
      points: [
        "Flags dangerous sinks like eval, innerHTML, and srcdoc",
        "Detects token storage risks in localStorage/session flows",
        "Checks postMessage/origin handling and redirect misuse",
      ],
    },
    {
      id: "trust-boundary-checker",
      title: "Trust Boundary Security Auditing",
      icon: ShieldCheck,
      status: "Live",
      points: [
        "Detects role/permission trust from request payloads",
        "Flags client-controlled price, amount, and discount flows",
        "Finds unsafe identity trust from headers and user_id inputs",
      ],
    },
    {
      id: "docker-infra-scanner",
      title: "Docker & Infrastructure Auditing",
      icon: Box,
      status: "Live",
      points: [
        "Scans Dockerfile and docker-compose misconfigurations",
        "Detects risky K8s securityContext and privilege settings",
        "Flags exposed DB ports, root runtime, and secret-in-image risks",
      ],
    },
    {
      id: "dependency-health-scanner",
      title: "Dependency Health Auditing",
      icon: ShieldAlert,
      status: "Live",
      points: [
        "Detects typosquatting package names in npm and Python deps",
        "Flags abandoned packages with stale release activity",
        "Adds supply-chain risk visibility beyond CVE-only checks",
      ],
    },
    {
      id: "logging-security-checker",
      title: "Logging Security Auditing",
      icon: ShieldCheck,
      status: "Live",
      points: [
        "Detects passwords, tokens, and keys leaking in logs",
        "Flags request-body and authorization header logging",
        "Finds frontend console logs exposing sensitive values",
      ],
    },
    {
      id: "session-management-checker",
      title: "Session Management Auditing",
      icon: ShieldAlert,
      status: "Live",
      points: [
        "Detects weak session secret configuration",
        "Flags logout paths that do not invalidate sessions",
        "Finds login/session flows missing session ID rotation",
      ],
    },
    {
      id: "xxe-detector",
      title: "XML & XXE Security Auditing",
      icon: ShieldCheck,
      status: "Live",
      points: [
        "Detects unsafe XML parser usage across Python/Java/PHP",
        "Flags parser configs missing external-entity hardening",
        "Finds XXE misconfiguration paths before deployment",
      ],
    },
    {
      id: "webhook-security-checker",
      title: "Webhook Security Auditing",
      icon: ShieldAlert,
      status: "Live",
      points: [
        "Detects webhook handlers missing signature verification",
        "Flags callback flows without replay/idempotency protections",
        "Hardens event-driven integrations against forged requests",
      ],
    },
  ];

  const categories = ["All", "AI & Remediate", "Scanning & Attack", "Recon & Intel", "Code & Performance"];

  const filteredServices = servicesData.filter(s => {
    const matchesFilter = filter === "All" || s.category === filter;
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         s.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const filteredAttacks = attackData.filter(a => 
    a.name.toLowerCase().includes(attackSearch.toLowerCase()) ||
    a.description.toLowerCase().includes(attackSearch.toLowerCase()) ||
    a.category.toLowerCase().includes(attackSearch.toLowerCase())
  );

  const sortedServices = [...filteredServices].sort((a, b) => {
    if (a.isLatest && !b.isLatest) return -1;
    if (!a.isLatest && b.isLatest) return 1;
    return 0;
  });

  return (
    <div className="min-h-screen bg-bg text-text">
      <Navbar />

      <main className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header Section */}
        <div className="mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div>
              <div className="flex items-center gap-2 text-accent mb-2">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-sm font-semibold uppercase tracking-wider">SecureStack Inventory</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-head font-bold mb-4">
                Backend Services & <span className="text-accent">AI Engines</span>
              </h1>
              <p className="text-muted text-lg max-w-2xl">
                Explore the comprehensive suite of security tools, automated attack engines, 
                and AI remediation systems that power ShieldSentinel's deep analysis.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
            <input 
              type="text"
              placeholder="Search services, tools, or attack vectors..."
              className="w-full bg-card border border-[rgba(255,255,255,0.06)] rounded-xl py-3 pl-10 pr-4 text-sm focus:border-accent outline-none transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={clsx(
                  "px-4 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap",
                  filter === cat 
                    ? "bg-accent text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]" 
                    : "bg-card border border-[rgba(255,255,255,0.06)] text-muted hover:text-text hover:border-[rgba(255,255,255,0.12)]"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-10 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {scanInputs.map((input) => {
            const Icon = input.icon;
            return (
              <Card key={input.id} className="p-5 border border-[rgba(255,255,255,0.08)] bg-surface/50">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">{input.title}</h3>
                      <p className="text-xs text-muted">Smart source ingestion pipeline</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-full border border-emerald-400/20 bg-emerald-500/10 text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" />
                    {input.status}
                  </span>
                </div>
                <div className="space-y-2">
                  {input.points.map((point) => (
                    <div key={point} className="text-xs text-muted flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-accent/80" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <AnimatePresence mode="popLayout">
            {sortedServices.map((service, idx) => (
              <ServiceCard 
                key={service.id} 
                service={service} 
                index={idx}
                onClick={() => setSelectedService(service)}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {filteredServices.length === 0 && (
          <div className="py-20 text-center">
            <h3 className="text-xl font-medium text-dim">No services found matching your criteria.</h3>
          </div>
        )}

        {/* Attack Catalog Section */}
        <div className="mt-24 mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-10"
          >
            <div className="flex items-center gap-2 text-accent mb-2">
              <ShieldAlert className="w-5 h-5" />
              <span className="text-sm font-semibold uppercase tracking-wider">Attack Surface Coverage</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-head font-bold mb-4">
              Comprehensive <span className="text-accent">Attack Catalog</span>
            </h2>
            <p className="text-muted text-lg max-w-2xl mb-8">
              Enlisting the specific vulnerability vectors and malicious patterns scanned by the ShieldSentinel backend.
            </p>

            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
              <input 
                type="text"
                placeholder="Search specific attacks (e.g. 'SQL Injection')..."
                className="w-full bg-card border border-[rgba(255,255,255,0.06)] rounded-xl py-3 pl-10 pr-4 text-sm focus:border-accent outline-none transition-colors"
                value={attackSearch}
                onChange={(e) => setAttackSearch(e.target.value)}
              />
            </div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredAttacks.map((attack) => (
                <AttackItem key={attack.id} attack={attack} />
              ))}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Modal / Enlarged View */}
      <AnimatePresence>
        {selectedService && (
          <ServiceDetailModal 
            service={selectedService} 
            onClose={() => setSelectedService(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const ServiceCard = forwardRef<HTMLDivElement, { service: ServiceDetail, index: number, onClick: () => void }>(
  ({ service, index, onClick }, ref) => {
    const Icon = service.icon;
    
    return (
      <motion.div
        ref={ref}
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.2 }}
        whileHover={{ y: -5 }}
        onClick={onClick}
        className={clsx("group cursor-pointer", service.isLatest && "order-first col-span-1")}
      >
        <Card className={clsx(
          "h-full p-6 flex flex-col justify-between hover:border-[rgba(255,255,255,0.15)] transition-all relative overflow-hidden group",
          service.isLatest && "border-accent/40 bg-accent/5"
        )}>
          {/* Latest Badge */}
          {service.isLatest && (
            <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-accent text-white px-2.5 py-1 rounded-full text-[9px] font-bold tracking-tighter shadow-lg shadow-accent/40 z-20 animate-pulse">
              <Sparkles className="w-2.5 h-2.5" />
              <span>NEW ENGINE</span>
            </div>
          )}
          {/* Glow behind icon */}
          <div 
            className="absolute -top-10 -right-10 w-24 h-24 blur-[60px] opacity-20 group-hover:opacity-40 transition-opacity"
            style={{ backgroundColor: service.color }}
          />
          
          <div>
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110 duration-500"
              style={{ backgroundColor: `${service.color}15`, color: service.color }}
            >
              <Icon className="w-6 h-6" />
            </div>
            
            <div className="mb-2">
              <span 
                className="text-[10px] font-bold uppercase tracking-widest"
                style={{ color: service.color }}
              >
                {service.category}
              </span>
              {service.tag && (
                <span className="ml-2 text-[9px] font-black text-accent bg-accent/10 px-2 py-0.5 rounded-full border border-accent/20 uppercase tracking-tighter">
                  {service.tag}
                </span>
              )}
            </div>
            
            <h3 className="text-xl font-bold mb-3 text-text group-hover:text-accent transition-colors">
              {service.name}
            </h3>
            
            <p className="text-sm text-muted leading-relaxed mb-6 line-clamp-3">
              {service.description}
            </p>
          </div>

          <div className="flex items-center text-xs font-semibold text-accent opacity-0 group-hover:opacity-100 transition-opacity -translate-x-4 group-hover:translate-x-0">
            <span>VIEW ENGINE DETAILS</span>
            <ArrowRight className="w-3.5 h-3.5 ml-2" />
          </div>
        </Card>
      </motion.div>
    );
  }
);

function ServiceDetailModal({ service, onClose }: { service: ServiceDetail, onClose: () => void }) {
  const Icon = service.icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-card border border-[rgba(255,255,255,0.1)] rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto overflow-x-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
      >
        {/* Modal Header */}
        <div className="sticky top-0 right-0 p-6 flex justify-end z-10 pointer-events-none">
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-muted hover:text-text hover:bg-card-hover transition-colors pointer-events-auto"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-8 pb-12 -mt-10">
          <div className="flex flex-col md:flex-row gap-10">
            {/* Sidebar info */}
            <div className="w-full md:w-1/3">
              <div 
                className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6 shadow-lg"
                style={{ backgroundColor: `${service.color}15`, color: service.color }}
              >
                <Icon className="w-10 h-10" />
              </div>

              <h2 className="text-3xl font-bold mb-2">{service.name}</h2>
              <div className="flex items-center gap-2 mb-6">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: service.color }} />
                <span className="text-sm font-medium text-muted uppercase tracking-wider">{service.category}</span>
              </div>

              <div className="space-y-6">
                <div className="bg-surface rounded-2xl p-5 border border-[rgba(255,255,255,0.04)]">
                  <h4 className="text-[10px] font-bold text-muted uppercase tracking-widest mb-3">Service ID</h4>
                  <code className="text-xs font-mono text-accent">{service.id}</code>
                </div>
                
                <div className="bg-surface rounded-2xl p-5 border border-[rgba(255,255,255,0.04)]">
                  <h4 className="text-[10px] font-bold text-muted uppercase tracking-widest mb-3">Core Stack</h4>
                  <div className="flex flex-wrap gap-2">
                    {["Backend Agent", "AI Model", "Celery Task"].map(tag => (
                      <span key={tag} className="text-[10px] px-2 py-1 bg-white/5 rounded border border-white/5 text-dim">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 space-y-10">
              <section>
                <div className="flex items-center gap-2 text-accent mb-4">
                  <Info className="w-4 h-4" />
                  <h3 className="font-bold text-sm uppercase tracking-wide">WHAT DOES IT DO?</h3>
                </div>
                <p className="text-muted leading-relaxed">
                  {service.details.what}
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 text-accent mb-4">
                  <Terminal className="w-4 h-4" />
                  <h3 className="font-bold text-sm uppercase tracking-wide">HOW IT WORKS</h3>
                </div>
                <p className="text-muted leading-relaxed">
                  {service.details.how}
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 text-accent mb-4">
                  <Globe className="w-4 h-4" />
                  <h3 className="font-bold text-sm uppercase tracking-wide">STRATEGIC VALUE</h3>
                </div>
                <p className="text-muted leading-relaxed italic border-l-2 border-accent/30 pl-4">
                  "{service.details.why}"
                </p>
              </section>

              <section>
                <div className="flex items-center gap-2 text-accent mb-4">
                  <Layers className="w-4 h-4" />
                  <h3 className="font-bold text-sm uppercase tracking-wide">KEY CAPABILITIES</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {service.details.capabilities.map(cap => (
                    <div key={cap} className="flex items-center gap-3 bg-surface border border-[rgba(255,255,255,0.04)] rounded-xl p-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                      <span className="text-sm font-medium">{cap}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-8 border-t border-[rgba(255,255,255,0.06)] bg-surface/30 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs text-dim">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span>Operational</span>
            </div>
            <span>•</span>
            <span>Version 2.4.0</span>
          </div>
          <button 
            className="flex items-center gap-2 text-xs font-bold text-accent hover:text-white transition-colors group"
            onClick={() => alert("Detailed technical documentation is coming soon to the Dev portal.")}
          >
            <span>VIEW TECHNICAL DOCS</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

const AttackItem = forwardRef<HTMLDivElement, { attack: AttackVector }>(
  ({ attack }, ref) => {
    const sevColor = {
      Critical: "text-red-500 bg-red-500/10 border-red-500/20",
      High: "text-orange-500 bg-orange-500/10 border-orange-500/20",
      Medium: "text-yellow-500 bg-yellow-500/10 border-yellow-500/20",
      Low: "text-blue-500 bg-blue-500/10 border-blue-500/20"
    }[attack.severity];

    return (
      <motion.div
        ref={ref}
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        whileHover={{ y: -2 }}
        className="bg-surface/50 border border-[rgba(255,255,255,0.04)] rounded-2xl p-5 hover:border-[rgba(255,255,255,0.1)] transition-all group"
      >
        <div className="flex justify-between items-start mb-3">
          <span className={clsx("text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider", sevColor)}>
            {attack.severity}
          </span>
          <span className="text-[10px] text-dim font-mono uppercase tracking-tighter">
            ID: {attack.id}
          </span>
        </div>
        
        <h4 className="text-lg font-bold mb-2 group-hover:text-accent transition-colors">{attack.name}</h4>
        <p className="text-xs text-muted leading-relaxed mb-4 line-clamp-2">{attack.description}</p>
        
        <div className="flex items-center justify-between pt-4 border-t border-[rgba(255,255,255,0.04)]">
          <div className="flex items-center gap-1.5">
            <Layers className="w-3 h-3 text-accent" />
            <span className="text-[10px] text-muted uppercase font-semibold">{attack.category}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-dim">
            <Cpu className="w-3 h-3" />
            <span>{attack.engine}</span>
          </div>
        </div>
      </motion.div>
    );
  }
);
