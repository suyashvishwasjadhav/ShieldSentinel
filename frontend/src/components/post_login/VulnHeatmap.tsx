import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { api } from "../../lib/api";
import { clsx } from "clsx";

interface HeatmapData {
  owasp_counts: {
    code: string;
    name?: string;
    count: number;
    color?: string;
  }[];
  timeline: {
    pct: number;
    tool: string;
    vuln_type: string;
    severity: string;
  }[];
}

const OWASP_NAMES: Record<string, string> = {
  A01: "Broken Access Control",
  A02: "Cryptographic Failures",
  A03: "Injection",
  A04: "Insecure Design",
  A05: "Security Misconfiguration",
  A06: "Vulnerable Components",
  A07: "Identification Failures",
  A08: "Integrity Failures",
  A09: "Logging Failures",
  A10: "SSRF",
};

function intensityColor(count: number, max: number): string {
  if (count === 0) return "rgba(99,102,241,0.05)";
  const ratio = count / Math.max(max, 1);
  if (ratio >= 0.8) return "rgba(99,102,241,0.7)";
  if (ratio >= 0.6) return "rgba(99,102,241,0.55)";
  if (ratio >= 0.4) return "rgba(99,102,241,0.4)";
  if (ratio >= 0.2) return "rgba(99,102,241,0.25)";
  return "rgba(99,102,241,0.12)";
}

export function VulnHeatmap({
  scanId,
  onFilter,
}: {
  scanId: string;
  onFilter: (owasp: string | null) => void;
}) {
  const [data, setData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    api.get(`/scans/${scanId}/heatmap`)
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [scanId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const maxCount = Math.max(...data.owasp_counts.map((o) => o.count), 1);

  const toggleFilter = (code: string) => {
    const next = selected === code ? null : code;
    setSelected(next);
    onFilter(next);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {data.owasp_counts.map((item, i) => (
          <motion.button
            key={item.code}
            onClick={() => toggleFilter(item.code)}
            whileHover={{ x: 2 }}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
            className={clsx(
              "w-full flex items-center gap-3 rounded-xl p-2 text-left transition-all",
              selected === item.code ? "ring-1 ring-accent/50" : "",
            )}
          >
            <span className="text-xs font-mono text-accent w-8 flex-shrink-0">
              {item.code}
            </span>

            <div className="flex-1 h-7 bg-surface rounded-lg overflow-hidden relative">
              <motion.div
                className="h-full rounded-lg flex items-center px-2"
                style={{ background: intensityColor(item.count, maxCount) }}
                initial={{ width: 0 }}
                animate={{
                  width: item.count === 0 ? "100%" : `${Math.max((item.count / maxCount) * 100, 8)}%`,
                }}
                transition={{ delay: i * 0.04, duration: 0.5, ease: "easeOut" }}
              />
              <span className="absolute inset-0 flex items-center px-2 text-xs text-muted truncate">
                {OWASP_NAMES[item.code] || item.name || item.code}
              </span>
            </div>

            <span
              className={clsx(
                "text-sm font-mono font-bold w-6 text-right flex-shrink-0",
                item.count > 0 ? "text-accent" : "text-dim",
              )}
            >
              {item.count}
            </span>
          </motion.button>
        ))}
      </div>

      {selected && (
        <p className="text-xs text-muted text-center">
          Filtering findings by <span className="text-accent">{selected}</span> -{" "}
          <button
            onClick={() => {
              setSelected(null);
              onFilter(null);
            }}
            className="text-accent hover:underline"
          >
            clear
          </button>
        </p>
      )}

      {data.timeline.length > 0 && (
        <div>
          <p className="text-xs text-muted uppercase tracking-wider mb-2">
            Discovery timeline
          </p>
          <div className="relative h-8 bg-surface rounded-xl overflow-hidden">
            <div className="absolute inset-0 flex items-center px-2">
              <div className="w-full h-0.5 bg-[rgba(255,255,255,0.06)] relative">
                {data.timeline.map((ev, i) => {
                  const COLORS: Record<string, string> = {
                    critical: "#ef4444",
                    high: "#f97316",
                    medium: "#eab308",
                    low: "#3b82f6",
                    info: "#6b7280",
                  };
                  return (
                    <div
                      key={i}
                      title={`${ev.vuln_type} (${ev.tool}) at ${ev.pct}%`}
                      className="absolute w-2.5 h-2.5 rounded-full -translate-y-1/2 top-1/2 cursor-pointer hover:scale-125 transition-transform"
                      style={{
                        left: `${ev.pct}%`,
                        background: COLORS[ev.severity] || "#6b7280",
                        boxShadow: `0 0 6px ${(COLORS[ev.severity] || "#6b7280")}80`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="absolute bottom-0 left-2 right-2 flex justify-between text-[10px] text-dim pb-0.5">
              <span>Scan start</span>
              <span>Scan end</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
