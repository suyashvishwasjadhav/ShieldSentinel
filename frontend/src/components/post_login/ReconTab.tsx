import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ChevronDown,
  Cpu,
  ExternalLink,
  Globe,
  Network,
  Shield,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../../lib/api";

interface ReconData {
  target: string;
  os_guess: string;
  cdn_detected: boolean;
  waf_detected: boolean;
  waf_name: string;
  tech_stack: any;
  open_ports: any[];
  port_analysis: any;
  tech_analysis: any;
}

const RISK_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#3b82f6",
  safe: "#22c55e",
};

function PortCard({ port }: { port: any }) {
  const [open, setOpen] = useState(false);
  const intel = port.intel || {};
  const risk = intel.risk || "low";
  const color = RISK_COLORS[risk] || "#6b7280";

  return (
    <div className="border border-[rgba(255,255,255,0.06)] rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 p-3 text-left hover:bg-surface/50 transition-colors"
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-mono text-xs font-bold"
          style={{ background: `${color}15`, color }}
        >
          {port.port}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text">{intel.service || port.service || "Unknown"}</p>
          {port.version && <p className="text-xs text-muted font-mono truncate">{port.version}</p>}
        </div>
        <span
          className="text-xs px-2 py-0.5 rounded-full capitalize font-mono"
          style={{ background: `${color}15`, color }}
        >
          {risk}
        </span>
        <ChevronDown className={clsx("w-4 h-4 text-dim flex-shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 border-t border-[rgba(255,255,255,0.04)] pt-3 space-y-3">
              {intel.desc && <p className="text-sm text-muted leading-relaxed">{intel.desc}</p>}
              {intel.attacks?.length > 0 && (
                <div>
                  <p className="text-xs text-danger uppercase tracking-wider mb-1.5">Possible attacks</p>
                  <div className="flex flex-wrap gap-1">
                    {intel.attacks.map((a: string, i: number) => (
                      <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-danger/10 text-danger border border-danger/20">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {intel.recommendation && (
                <div className="bg-success/5 border border-success/20 rounded-xl p-3">
                  <p className="text-xs text-success uppercase tracking-wider mb-1">Recommendation</p>
                  <p className="text-xs text-text">{intel.recommendation}</p>
                </div>
              )}
              {port.cve_hints?.length > 0 && (
                <div>
                  <p className="text-xs text-orange-400 uppercase tracking-wider mb-1.5">Version CVE hints</p>
                  {port.cve_hints.map((cve: string, i: number) => (
                    <p key={i} className="text-xs text-muted font-mono">
                      {cve}
                    </p>
                  ))}
                </div>
              )}
              {intel.cve_examples?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {intel.cve_examples.map((cve: string) => (
                    <a
                      key={cve}
                      href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-accent hover:underline flex items-center gap-0.5"
                    >
                      {cve}
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TechCVESection({ analysis }: { analysis: any }) {
  if (!analysis?.known_cves?.length) {
    return (
      <div className="text-center py-6">
        <p className="text-sm text-muted">No known CVEs matched for detected tech</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {analysis.known_cves.map((cve: any, i: number) => (
        <div key={i} className="border border-[rgba(255,255,255,0.06)] rounded-xl p-3">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <span className="text-xs font-mono text-accent">{cve.id}</span>
              <span className="text-xs text-dim ml-2">{cve.technology}</span>
            </div>
            <span
              className={clsx(
                "text-xs px-2 py-0.5 rounded-full font-mono",
                cve.cvss >= 9.0
                  ? "bg-red-500/10 text-red-400"
                  : cve.cvss >= 7.0
                    ? "bg-orange-500/10 text-orange-400"
                    : "bg-yellow-500/10 text-yellow-400",
              )}
            >
              CVSS {cve.cvss}
            </span>
          </div>
          <p className="text-sm text-text mb-1">{cve.title}</p>
          <p className="text-xs text-muted">Affected: {cve.version}</p>
          <p className="text-xs text-warning mt-1">Type: {cve.type}</p>
        </div>
      ))}
    </div>
  );
}

export function ReconTab({
  scanId,
  onStartSubdomain,
}: {
  scanId: string;
  onStartSubdomain?: () => void;
}) {
  const [data, setData] = useState<ReconData | null>(null);
  const [loading, setLoading] = useState(true);
  const [subData, setSubData] = useState<any>(null);
  const [subLoading, setSubLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<"ports" | "tech" | "headers" | "subdomains">("ports");

  useEffect(() => {
    api
      .get(`/api/v1/scans/${scanId}/recon`)
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [scanId]);

  const startSubdomainScan = async () => {
    setSubLoading(true);
    if (onStartSubdomain) onStartSubdomain();
    try {
      await api.post(`/api/v1/scans/${scanId}/recon/subdomains`);
      const poll = async () => {
        try {
          const { data: sd } = await api.get(`/api/v1/scans/${scanId}/recon/subdomains`);
          if (sd.status === "complete") {
            setSubData(sd);
            setSubLoading(false);
          } else {
            setTimeout(poll, 3000);
          }
        } catch {
          setSubLoading(false);
        }
      };
      setTimeout(poll, 2000);
    } catch {
      setSubLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8">
        <p className="text-muted text-sm">Recon data not available.</p>
      </div>
    );
  }

  const dangerousCombos = data.port_analysis?.dangerous_combos || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: "Open Ports",
            value: data.open_ports?.length || 0,
            icon: Network,
            color: (data.port_analysis?.total_critical || 0) > 0 ? "#ef4444" : "#22c55e",
          },
          { label: "OS", value: data.os_guess || "Unknown", icon: Cpu, color: "#6366f1" },
          {
            label: "WAF",
            value: data.waf_detected ? data.waf_name || "Detected" : "None",
            icon: Shield,
            color: data.waf_detected ? "#22c55e" : "#f59e0b",
          },
          {
            label: "CDN",
            value: data.cdn_detected ? "Yes" : "No",
            icon: Globe,
            color: data.cdn_detected ? "#22c55e" : "#6b7280",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-[rgba(255,255,255,0.06)] rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="w-3.5 h-3.5" style={{ color }} />
              <span className="text-xs text-muted">{label}</span>
            </div>
            <p
              className="text-sm font-medium text-text truncate"
              style={{
                color: typeof value === "number" && value > 0 ? color : undefined,
              }}
            >
              {value}
            </p>
          </div>
        ))}
      </div>

      {dangerousCombos.length > 0 && (
        <div className="bg-danger/5 border border-danger/30 rounded-xl p-4">
          <p className="text-sm font-medium text-danger mb-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Dangerous port combinations detected
          </p>
          {dangerousCombos.map((combo: any, i: number) => (
            <div key={i} className="flex items-start gap-2 mb-1.5 last:mb-0">
              <span className="text-xs font-mono text-danger bg-danger/10 px-2 py-0.5 rounded flex-shrink-0">{combo.combo}</span>
              <p className="text-xs text-muted">{combo.risk}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-1 border-b border-[rgba(255,255,255,0.06)]">
        {[
          ["ports", "Ports"],
          ["tech", "Tech CVEs"],
          ["headers", "Headers"],
          ["subdomains", "Subdomains"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setActiveSection(id as typeof activeSection)}
            className={clsx(
              "px-3 py-2 text-xs relative transition-colors",
              activeSection === id ? "text-text" : "text-muted hover:text-text",
            )}
          >
            {label}
            {activeSection === id && <motion.div layoutId="recon-section-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
          </button>
        ))}
      </div>

      {activeSection === "ports" && (
        <div className="space-y-2">
          {data.open_ports?.length === 0 ? (
            <p className="text-center text-muted text-sm py-6">No open ports detected by Nmap</p>
          ) : (
            data.open_ports.map((port: any, i: number) => <PortCard key={i} port={port} />)
          )}
        </div>
      )}

      {activeSection === "tech" && (
        <div className="space-y-4">
          {data.tech_stack?.technologies?.length > 0 && (
            <div>
              <p className="text-xs text-muted uppercase tracking-wider mb-2">Detected technologies</p>
              <div className="flex flex-wrap gap-2">
                {data.tech_stack.technologies.map((t: string, i: number) => (
                  <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-surface border border-[rgba(255,255,255,0.08)] text-muted">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
          <TechCVESection analysis={data.tech_analysis} />
          {data.tech_analysis?.attack_surface_notes?.length > 0 && (
            <div>
              <p className="text-xs text-warning uppercase tracking-wider mb-2">Security notes</p>
              <div className="space-y-2">
                {data.tech_analysis.attack_surface_notes.map((note: string, i: number) => (
                  <p key={i} className="text-xs text-muted bg-surface/50 rounded-xl p-3 leading-relaxed">
                    {note}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeSection === "headers" && (
        <div className="space-y-3">
          {data.tech_analysis?.headers_analysis?.checks ? (
            <>
              <div className="flex items-center justify-between p-3 bg-surface/50 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-text">Security Headers Score</p>
                  <p className="text-xs text-muted">
                    {data.tech_analysis.headers_analysis.score}/{data.tech_analysis.headers_analysis.max_score} headers present
                  </p>
                </div>
                <span
                  className={clsx(
                    "text-2xl font-head font-bold",
                    data.tech_analysis.headers_analysis.grade === "A"
                      ? "text-success"
                      : data.tech_analysis.headers_analysis.grade === "B"
                        ? "text-blue-400"
                        : data.tech_analysis.headers_analysis.grade === "C"
                          ? "text-warning"
                          : "text-danger",
                  )}
                >
                  {data.tech_analysis.headers_analysis.grade}
                </span>
              </div>
              <div className="space-y-2">
                {Object.entries(data.tech_analysis.headers_analysis.checks).map(([key, check]: any) => (
                  <div key={key} className="flex items-start justify-between p-3 rounded-xl border border-[rgba(255,255,255,0.06)]">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-mono text-text mb-0.5">{key.replace(/_/g, "-")}</p>
                      {check.present ? (
                        <p className="text-xs text-success font-mono truncate">{check.value}</p>
                      ) : (
                        <p className="text-xs text-muted">
                          Recommended: <span className="font-mono text-success/70">{check.recommendation}</span>
                        </p>
                      )}
                    </div>
                    <span className={clsx("ml-3 flex-shrink-0 text-xs", check.present ? "text-success" : "text-danger")}>{check.present ? "✓" : "✗"}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-center text-muted text-sm py-6">Header analysis not available</p>
          )}
        </div>
      )}

      {activeSection === "subdomains" && (
        <div className="space-y-4">
          {!subData && (
            <div className="text-center py-8">
              <Globe className="w-10 h-10 text-dim mx-auto mb-3" />
              <p className="text-sm text-text font-medium mb-1">Subdomain enumeration</p>
              <p className="text-xs text-muted mb-4">Discover subdomains via certificate transparency, DNS brute force, and passive recon</p>
              <button
                onClick={startSubdomainScan}
                disabled={subLoading}
                className="px-4 py-2 bg-accent/10 border border-accent/30 text-accent text-sm rounded-xl hover:bg-accent/20 transition-colors disabled:opacity-50 flex items-center gap-2 mx-auto"
              >
                {subLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4" />
                    Start Subdomain Scan
                  </>
                )}
              </button>
            </div>
          )}

          {subData?.subdomains?.length > 0 && (
            <div>
              <p className="text-xs text-muted uppercase tracking-wider mb-3">{subData.total_found} live subdomains</p>
              <div className="space-y-2">
                {subData.subdomains.map((sub: any, i: number) => (
                  <div key={i} className="flex items-start justify-between p-3 bg-card border border-[rgba(255,255,255,0.06)] rounded-xl">
                    <div className="min-w-0">
                      <a
                        href={sub.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-accent hover:underline font-mono flex items-center gap-1"
                      >
                        {sub.subdomain}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <p className="text-xs text-muted mt-0.5">{sub.title || sub.server || `HTTP ${sub.status_code}`}</p>
                      {sub.risk_reasons?.length > 0 && <p className="text-xs text-warning mt-0.5">{sub.risk_reasons[0]}</p>}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                      <span className="text-xs font-mono text-muted">{sub.status_code}</span>
                      <span
                        className="text-xs px-2 py-0.5 rounded-full capitalize"
                        style={{
                          background: `${RISK_COLORS[sub.risk] || "#6b7280"}15`,
                          color: RISK_COLORS[sub.risk] || "#6b7280",
                        }}
                      >
                        {sub.risk}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
