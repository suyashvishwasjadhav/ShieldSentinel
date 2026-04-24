import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, ChevronRight, Trash2, RefreshCw, Globe, FileCode2, Github } from "lucide-react";
import { Navbar } from "../../components/post_login/Navbar";
import { Card } from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { SkeletonTable } from "../../components/ui/Skeleton";
import { api } from "../../lib/api";
import { formatDistanceToNow, format } from "date-fns";
import { clsx } from "clsx";
import toast from "react-hot-toast";

interface Scan {
  id: string;
  scan_type: string;
  target: string;
  status: string;
  risk_score: number | null;
  risk_grade: string | null;
  intensity: string;
  created_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  };
}

const TYPE_ICONS = { url: Globe, zip: FileCode2, github: Github };
const TYPE_COLORS = {
  url: "text-blue-400 bg-blue-500/10",
  zip: "text-green-400 bg-green-500/10",
  github: "text-purple-400 bg-purple-500/10",
};

function scoreColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#eab308";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

function formatDuration(secs: number): string {
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  if (m < 60) return `${m}m ${s}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export default function ScanHistory() {
  const navigate = useNavigate();
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date" | "score" | "findings">("date");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const PER_PAGE = 15;

  const fetchScans = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/scans", {
        params: { limit: PER_PAGE, offset: (page - 1) * PER_PAGE },
      });
      setScans(data.scans || []);
      setTotal(data.total || 0);
    } catch {
      toast.error("Failed to load scans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans();
  }, [page]);

  const handleDelete = async (scanId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this scan?")) return;
    try {
      await api.delete(`/scans/${scanId}`);
      toast.success("Scan deleted");
      fetchScans();
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleRescan = async (scan: Scan, e: React.MouseEvent) => {
    e.stopPropagation();
    if (scan.scan_type !== "url") {
      toast("Re-scan only available for URL scans");
      return;
    }
    try {
      const { data } = await api.post("/scans/url", {
        target_url: scan.target,
        intensity: scan.intensity,
        ownership_confirmed: true,
      });
      toast.success("Re-scan started!");
      navigate(`/scan/${data.scan_id}`);
    } catch {
      toast.error("Re-scan failed");
    }
  };

  const filtered = scans
    .filter((s) => {
      const q = search.toLowerCase();
      if (q && !s.target.toLowerCase().includes(q)) return false;
      if (typeFilter !== "all" && s.scan_type !== typeFilter) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "score") return (b.risk_score ?? 0) - (a.risk_score ?? 0);
      if (sortBy === "findings") return (b.summary?.total ?? 0) - (a.summary?.total ?? 0);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const totalPages = Math.ceil(total / PER_PAGE);

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <main className="pt-20 pb-16 max-w-7xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pt-4"
        >
          <div>
            <h1 className="text-2xl font-head font-bold text-text">Scan History</h1>
            <p className="text-muted text-sm mt-0.5">{total} total scans</p>
          </div>
          <Button variant="primary" size="sm" onClick={() => navigate("/scan/new")}>
            New Scan
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-3 mb-5"
        >
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search targets..."
              className="w-full bg-card border border-[rgba(255,255,255,0.08)] rounded-xl pl-9 pr-4 py-2 text-sm text-text placeholder-dim outline-none focus:border-accent transition-colors"
            />
          </div>

          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="bg-card border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent">
            <option value="all">All types</option>
            <option value="url">URL</option>
            <option value="zip">ZIP</option>
            <option value="github">GitHub</option>
          </select>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-card border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent">
            <option value="all">All status</option>
            <option value="complete">Complete</option>
            <option value="running">Running</option>
            <option value="failed">Failed</option>
          </select>

          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="bg-card border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent">
            <option value="date">Sort: Date</option>
            <option value="score">Sort: Score</option>
            <option value="findings">Sort: Findings</option>
          </select>
        </motion.div>

        <Card>
          {loading ? (
            <div className="p-5"><SkeletonTable rows={8} /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-text font-medium mb-1">No scans found</p>
              <p className="text-muted text-sm">{search ? "Try a different search term" : "Run your first scan to see it here"}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[rgba(255,255,255,0.06)]">
                    {["Type", "Target", "Status", "Intensity", "Risk", "Findings", "Duration", "Date", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs text-dim uppercase tracking-wider font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((scan) => {
                    const TypeIcon = TYPE_ICONS[scan.scan_type as keyof typeof TYPE_ICONS] || Globe;
                    const typeColor = TYPE_COLORS[scan.scan_type as keyof typeof TYPE_COLORS] || "text-muted bg-surface";
                    return (
                      <tr
                        key={scan.id}
                        onClick={() => navigate(`/scan/${scan.id}`)}
                        className="border-b border-[rgba(255,255,255,0.04)] hover:bg-card-hover transition-colors cursor-pointer group"
                      >
                        <td className="px-4 py-3">
                          <span className={clsx("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-mono", typeColor)}>
                            <TypeIcon className="w-3 h-3" />
                            {scan.scan_type.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 max-w-[200px]"><p className="text-sm text-text font-mono truncate">{scan.target}</p></td>
                        <td className="px-4 py-3"><StatusBadge status={scan.status as any} /></td>
                        <td className="px-4 py-3"><span className="text-xs text-muted capitalize">{scan.intensity}</span></td>
                        <td className="px-4 py-3">
                          {scan.risk_score != null ? (
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 bg-surface rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${scan.risk_score}%`, background: scoreColor(scan.risk_score) }} />
                              </div>
                              <span className="text-xs font-mono text-muted">{scan.risk_score}</span>
                            </div>
                          ) : <span className="text-xs text-dim">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 text-xs">
                            {scan.summary?.critical > 0 && <span className="text-red-400 font-mono">{scan.summary.critical}C</span>}
                            {scan.summary?.high > 0 && <span className="text-orange-400 font-mono">{scan.summary.high}H</span>}
                            {(!scan.summary || scan.summary.total === 0) && <span className="text-dim">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3"><span className="text-xs text-muted font-mono">{scan.duration_seconds ? formatDuration(scan.duration_seconds) : "—"}</span></td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-xs text-muted">{formatDistanceToNow(new Date(scan.created_at), { addSuffix: true })}</p>
                            <p className="text-[10px] text-dim">{format(new Date(scan.created_at), "MMM dd HH:mm")}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {scan.scan_type === "url" && (
                              <button onClick={(e) => handleRescan(scan, e)} className="p-1.5 rounded-lg text-dim hover:text-accent hover:bg-accent/10 transition-colors" title="Re-scan">
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button onClick={(e) => handleDelete(scan.id, e)} className="p-1.5 rounded-lg text-dim hover:text-danger hover:bg-danger/10 transition-colors" title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <ChevronRight className="w-4 h-4 text-dim" />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-[rgba(255,255,255,0.06)]">
              <p className="text-xs text-muted">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 text-xs rounded-lg border border-[rgba(255,255,255,0.08)] text-muted hover:text-text disabled:opacity-40 transition-colors">Previous</button>
                <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 text-xs rounded-lg border border-[rgba(255,255,255,0.08)] text-muted hover:text-text disabled:opacity-40 transition-colors">Next</button>
              </div>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
