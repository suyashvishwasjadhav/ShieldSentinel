import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, CheckCircle, XCircle } from "lucide-react";
import { api } from "../../lib/api";
import { clsx } from "clsx";

interface OWASPItem {
  code:                string;
  name:                string;
  status:              "PASS" | "FAIL";
  what_it_means:       string;
  real_world_example:  string;
  business_impact:     string;
  quick_fix:           string;
  failing_findings:    string[];
}

interface ComplianceData {
  scores: {
    owasp: number; pci_dss: number;
    hipaa: number; gdpr: number;
  };
  owasp_breakdown: OWASPItem[];
  pci_dss_gaps:    any[];
  hipaa_gaps:      any[];
  gdpr_gaps:       any[];
}

function ScoreBar({
  label, score, tooltip,
}: {
  label: string; score: number; tooltip: string;
}) {
  const color =
    score >= 80 ? "#22c55e" :
    score >= 60 ? "#eab308" :
    score >= 40 ? "#f97316" :
    "#ef4444";

  return (
    <div>
      <div className="flex justify-between mb-1.5">
        <div>
          <span className="text-sm text-text
                           font-medium">
            {label}
          </span>
          <p className="text-xs text-muted">
            {tooltip}
          </p>
        </div>
        <span className="text-sm font-mono
                         font-bold"
              style={{ color }}>
          {score}%
        </span>
      </div>
      <div className="h-2 bg-surface rounded-full
                      overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8,
                        ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

function OWASPRow({ item }: {
  item: OWASPItem;
}) {
  const [open, setOpen] = useState(false);
  const passing = item.status === "PASS";

  return (
    <div className={clsx(
      "border-b border-[rgba(255,255,255,0.04)]",
      "last:border-0",
    )}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center
                   gap-3 px-4 py-3 text-left
                   hover:bg-card-hover
                   transition-colors"
      >
        {passing ? (
          <CheckCircle className="w-4 h-4
                                   text-success
                                   flex-shrink-0" />
        ) : (
          <XCircle className="w-4 h-4
                               text-danger
                               flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <span className="text-xs font-mono
                           text-muted mr-2">
            {item.code}
          </span>
          <span className="text-sm text-text">
            {item.name}
          </span>
          {!passing && (
            <span className="ml-2 text-xs
                             text-danger">
              — FAIL
            </span>
          )}
        </div>
        <ChevronDown className={clsx(
          "w-4 h-4 text-dim flex-shrink-0",
          "transition-transform duration-200",
          open && "rotate-180",
        )} />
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
            <div className="px-4 pb-4 space-y-3
                            border-t
                            border-[rgba(255,255,255,0.04)]
                            pt-3">

              <div>
                <p className="text-xs text-muted
                              uppercase tracking-wider
                              mb-1">
                  What this means
                </p>
                <p className="text-sm text-text
                              leading-relaxed">
                  {item.what_it_means}
                </p>
              </div>

              <div className="bg-surface/50
                              rounded-xl p-3">
                <p className="text-xs text-muted
                              uppercase tracking-wider
                              mb-1">
                  Real world example
                </p>
                <p className="text-sm text-text
                              leading-relaxed">
                  {item.real_world_example}
                </p>
              </div>

              <div className="bg-danger/5 border
                              border-danger/20
                              rounded-xl p-3">
                <p className="text-xs text-danger
                              uppercase tracking-wider
                              mb-1">
                  Business impact
                </p>
                <p className="text-sm text-text">
                  {item.business_impact}
                </p>
              </div>

              <div className="bg-success/5 border
                              border-success/20
                              rounded-xl p-3">
                <p className="text-xs text-success
                              uppercase tracking-wider
                              mb-1">
                  Quick fix
                </p>
                <p className="text-sm text-text">
                  {item.quick_fix}
                </p>
              </div>

              {!passing &&
               item.failing_findings.length > 0 && (
                <div>
                  <p className="text-xs text-danger
                                uppercase tracking-wider
                                mb-1.5">
                    Failed because of:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.failing_findings.map(
                      (f, i) => (
                        <span
                          key={i}
                          className="text-xs px-2
                                     py-0.5 rounded-full
                                     bg-danger/10
                                     text-danger border
                                     border-danger/20"
                        >
                          {f}
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ComplianceTab({
  scanId,
}: {
  scanId: string;
}) {
  const [data,    setData]    =
    useState<ComplianceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/reports/${scanId}/compliance`)
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [scanId]);

  if (loading) {
    return (
      <div className="flex items-center
                      justify-center h-40">
        <div className="w-6 h-6 border-2
                        border-accent
                        border-t-transparent
                        rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-10">
        <p className="text-muted text-sm">
          Compliance data not available.
        </p>
      </div>
    );
  }

  const failCount = data.owasp_breakdown.filter(
    o => o.status === "FAIL"
  ).length;
  const passCount = 10 - failCount;

  return (
    <div className="space-y-6">

      {/* Summary */}
      <div className="bg-surface/50 rounded-xl p-4
                      border
                      border-[rgba(255,255,255,0.06)]">
        <p className="text-sm text-text
                      leading-relaxed">
          {failCount === 0
            ? `Your application passes all 10 OWASP Top 10 categories. Excellent security posture.`
            : `Your application fails ${failCount} out of 10 OWASP Top 10 categories. `
              + `The most critical gaps are in: `
              + data.owasp_breakdown
                  .filter(o => o.status === "FAIL")
                  .slice(0, 3)
                  .map(o => o.name)
                  .join(", ")
              + `.`
          }
        </p>
      </div>

      {/* Four framework scores */}
      <div className="grid grid-cols-1
                      sm:grid-cols-2 gap-4">
        <div className="space-y-4 p-4
                        bg-card rounded-xl border
                        border-[rgba(255,255,255,0.06)]">
          <ScoreBar
            label="OWASP Top 10"
            score={data.scores.owasp}
            tooltip="10 most critical web vulnerabilities"
          />
          <ScoreBar
            label="PCI-DSS"
            score={data.scores.pci_dss}
            tooltip="Payment card industry standard"
          />
        </div>
        <div className="space-y-4 p-4
                        bg-card rounded-xl border
                        border-[rgba(255,255,255,0.06)]">
          <ScoreBar
            label="HIPAA"
            score={data.scores.hipaa}
            tooltip="Healthcare data protection"
          />
          <ScoreBar
            label="GDPR"
            score={data.scores.gdpr}
            tooltip="EU data protection regulation"
          />
        </div>
      </div>

      {/* OWASP accordion */}
      <div>
        <div className="flex items-center
                        justify-between mb-3">
          <h3 className="font-head font-semibold
                         text-text">
            OWASP Top 10 Breakdown
          </h3>
          <div className="flex items-center gap-3
                          text-xs">
            <span className="flex items-center gap-1
                             text-success">
              <CheckCircle className="w-3.5 h-3.5" />
              {passCount} passing
            </span>
            <span className="flex items-center gap-1
                             text-danger">
              <XCircle className="w-3.5 h-3.5" />
              {failCount} failing
            </span>
          </div>
        </div>
        <div className="border
                        border-[rgba(255,255,255,0.06)]
                        rounded-xl overflow-hidden">
          {data.owasp_breakdown.map(item => (
            <OWASPRow key={item.code} item={item} />
          ))}
        </div>
      </div>

    </div>
  );
}
