import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, ArrowDownRight, Minus, X } from "lucide-react";
import { api } from "../../lib/api";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";

interface CompareScan {
  id: string;
  target: string;
  risk_score: number;
  risk_grade: string;
  created_at: string;
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  };
  vuln_types: string[];
}

interface CompareData {
  scan1: CompareScan;
  scan2: CompareScan;
  diff: {
    score_change: number;
    critical_change: number;
    high_change: number;
    medium_change: number;
    fixed_vulns: string[];
    new_vulns: string[];
  };
}

function DiffBadge({ val }: { val: number }) {
  if (val === 0) return <span className="flex items-center gap-0.5 text-dim text-xs"><Minus className="w-3 h-3" />{val}</span>;
  if (val < 0) return <span className="flex items-center gap-0.5 text-success text-xs font-bold"><ArrowDownRight className="w-3.5 h-3.5" />{Math.abs(val)}</span>;
  return <span className="flex items-center gap-0.5 text-danger text-xs font-bold"><ArrowUpRight className="w-3.5 h-3.5" />{val}</span>;
}

export function ScanCompare({ scan1Id, scan2Id, onClose }: { scan1Id: string; scan2Id: string; onClose: () => void }) {
  const [data, setData] = useState<CompareData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/scans/compare?scan1=${scan1Id}&scan2=${scan2Id}`)
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [scan1Id, scan2Id]);

  if (loading) {
    return <div className="flex items-center justify-center h-48"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (!data) return <div className="text-center py-8 text-muted">Could not load comparison data.</div>;

  const { scan1, scan2, diff } = data;
  const scoreColor = (s: number) => (s >= 80 ? "#22c55e" : s >= 60 ? "#eab308" : s >= 40 ? "#f97316" : "#ef4444");

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-[rgba(255,255,255,0.08)] rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-[rgba(255,255,255,0.06)]">
        <h3 className="font-head font-semibold text-text">Scan Comparison</h3>
        <button onClick={onClose} className="text-dim hover:text-text transition-colors"><X className="w-5 h-5" /></button>
      </div>

      {diff.score_change !== 0 && (
        <div className={clsx("px-4 py-3 text-sm font-medium", diff.score_change > 0 ? "bg-success/5 border-b border-success/20 text-success" : "bg-danger/5 border-b border-danger/20 text-danger")}>
          {diff.score_change > 0 ? `Score improved by ${diff.score_change} points between scans` : `Score dropped by ${Math.abs(diff.score_change)} points`}
        </div>
      )}

      <div className="grid grid-cols-2 divide-x divide-[rgba(255,255,255,0.06)]">
        {[scan1, scan2].map((scan, i) => (
          <div key={scan.id} className="p-4">
            <p className="text-xs text-muted mb-1">{i === 0 ? "Earlier scan" : "Recent scan"}</p>
            <p className="text-xs font-mono text-dim mb-3 truncate">{formatDistanceToNow(new Date(scan.created_at), { addSuffix: true })}</p>
            <div className="text-center mb-4">
              <p className="text-4xl font-head font-bold font-mono" style={{ color: scoreColor(scan.risk_score) }}>{scan.risk_score}</p>
              <p className="text-xs text-muted">Risk Score</p>
            </div>
            <div className="space-y-1.5">
              {[["Critical", scan.summary.critical, "#ef4444"], ["High", scan.summary.high, "#f97316"], ["Medium", scan.summary.medium, "#eab308"], ["Low", scan.summary.low, "#3b82f6"]].map(([label, count, color]) => (
                <div key={label as string} className="flex justify-between text-xs">
                  <span className="text-muted">{label as string}</span>
                  <span className="font-mono font-bold" style={{ color: color as string }}>{count as number}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-[rgba(255,255,255,0.06)] p-4">
        <div className="grid grid-cols-4 gap-3 text-center mb-4">
          {[["Score", diff.score_change], ["Critical", diff.critical_change], ["High", diff.high_change], ["Medium", diff.medium_change]].map(([label, val]) => (
            <div key={label as string}>
              <p className="text-xs text-muted mb-1">{label as string}</p>
              <DiffBadge val={val as number} />
            </div>
          ))}
        </div>

        {diff.fixed_vulns.length > 0 && (
          <div className="mb-3">
            <p className="text-xs text-success uppercase tracking-wider mb-1.5">Fixed ({diff.fixed_vulns.length})</p>
            <div className="flex flex-wrap gap-1">
              {diff.fixed_vulns.slice(0, 5).map((v, i) => <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20">{v}</span>)}
            </div>
          </div>
        )}

        {diff.new_vulns.length > 0 && (
          <div>
            <p className="text-xs text-danger uppercase tracking-wider mb-1.5">New ({diff.new_vulns.length})</p>
            <div className="flex flex-wrap gap-1">
              {diff.new_vulns.slice(0, 5).map((v, i) => <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-danger/10 text-danger border border-danger/20">{v}</span>)}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
