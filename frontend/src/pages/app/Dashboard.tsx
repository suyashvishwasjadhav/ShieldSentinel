import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Shield, Plus, AlertTriangle, Activity,
  Target, TrendingUp, ChevronRight, Clock,
  Scan, BarChart2, Zap, Globe, FileCode2,
  Network, ShieldCheck, Database, Terminal,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Navbar } from "../../components/post_login/Navbar";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { StatusBadge } from "../../components/ui/Badge";
import {
  SkeletonCard, SkeletonTable,
} from "../../components/ui/Skeleton";
import { useAuth } from "../../contexts/AuthContext";
import { api } from "../../lib/api";
import { formatDistanceToNow } from "date-fns";
import { clsx } from "clsx";
import { ScanCompare } from "../../components/post_login/ScanCompare";

interface DashboardData {
  total_scans: number;
  total_findings: number;
  avg_risk_score: number | null;
  critical_open: number;
  recent_scans: any[];
  score_history: { date: string; score: number }[];
  tool_stats: { tool: string; count: number }[];
  top_vulns: {
    vuln_type: string;
    count: number
  }[];
}

const SCORE_COLORS = {
  high: "#22c55e",
  medium: "#eab308",
  low: "#f97316",
  bad: "#ef4444",
};

function scoreColor(score: number): string {
  if (score >= 80) return SCORE_COLORS.high;
  if (score >= 60) return SCORE_COLORS.medium;
  if (score >= 40) return SCORE_COLORS.low;
  return SCORE_COLORS.bad;
}

function StatCard({
  label, value, icon: Icon,
  color, delay, sub,
}: {
  label: string; value: string | number;
  icon: any; color: string; delay: number;
  sub?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      <Card className="p-5" glow>
        <div className="flex items-start
                        justify-between">
          <div>
            <p className="text-xs text-muted
                          uppercase tracking-wider mb-2">
              {label}
            </p>
            <p className="text-3xl font-head
                          font-bold font-mono"
              style={{ color }}>
              {value}
            </p>
            {sub && (
              <p className="text-xs text-dim mt-1">
                {sub}
              </p>
            )}
          </div>
          <div className="w-10 h-10 rounded-xl
                          flex items-center
                          justify-center flex-shrink-0"
            style={{ background: `${color}18` }}>
            <Icon className="w-5 h-5"
              style={{ color }} />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border
                    border-[rgba(255,255,255,0.1)]
                    rounded-xl px-3 py-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-sm font-mono font-bold"
        style={{
          color: scoreColor(payload[0].value)
        }}>
        {payload[0].value}/100
      </p>
    </div>
  );
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] =
    useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [compareScans, setCompareScans] = useState<string[]>([]);

  const fetchData = async () => {
    try {
      const { data: d } = await api.get(
        "/dashboard"
      );
      setData(d);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchData();
    const iv = setInterval(fetchData, 15000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />

      <main className="pt-20 pb-16 max-w-7xl
                       mx-auto px-4 sm:px-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row
                     sm:items-center justify-between
                     gap-4 mb-8 pt-4"
        >
          <div>
            <h1 className="text-2xl font-head
                           font-bold text-text">
              {user
                ? `Welcome back, ${user.full_name
                  .split(" ")[0]}`
                : "Dashboard"}
            </h1>
            <p className="text-muted text-sm mt-0.5">
              Security assessment overview
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setCompareMode(v => !v);
                setCompareScans([]);
              }}
            >
              {compareMode ? "Cancel" : "Compare Scans"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Zap className="w-3.5 h-3.5" />}
              onClick={() =>
                navigate("/scan/new?demo=true")}
            >
              Load Demo
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => navigate("/scan/new")}
            >
              New Scan
            </Button>
          </div>
        </motion.div>

        {/* Stats row */}
        <div className="grid grid-cols-2
                        lg:grid-cols-4 gap-4 mb-6">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))
          ) : (
            <>
              <StatCard
                label="Total Scans"
                value={data?.total_scans ?? 0}
                icon={Scan}
                color="#6366f1"
                delay={0}
              />
              <StatCard
                label="Vulnerabilities"
                value={data?.total_findings ?? 0}
                icon={AlertTriangle}
                color="#f59e0b"
                delay={0.05}
                sub="across all scans"
              />
              <StatCard
                label="Avg Risk Score"
                value={
                  data?.avg_risk_score != null
                    ? `${data.avg_risk_score}/100`
                    : "—"
                }
                icon={Activity}
                color={scoreColor(
                  data?.avg_risk_score ?? 100
                )}
                delay={0.1}
              />
              <StatCard
                label="Critical Open"
                value={data?.critical_open ?? 0}
                icon={Target}
                color={
                  (data?.critical_open ?? 0) > 0
                    ? "#ef4444"
                    : "#22c55e"
                }
                delay={0.15}
                sub={
                  (data?.critical_open ?? 0) > 0
                    ? "needs immediate action"
                    : "no critical issues"
                }
              />
            </>
          )}
        </div>

        {/* Perimeter Sentinel: Network Layer Penetration Engine is now ACTIVE across all zones.
            Includes: DNS REBINDING (SECURE), OPEN PORTS (MONITORED), UDP PROBES (ENGAGED)
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mb-6"
          >
            <Card className="p-4 border-accent/20 bg-accent/5 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Network className="w-24 h-24" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-accent/20 flex items-center justify-center text-accent shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-text uppercase tracking-widest leading-none mb-1">Perimeter Sentinel</h3>
                    <p className="text-xs text-muted">Network Layer Penetration Engine is now <span className="text-success font-bold">ACTIVE</span> across all zones.</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-xs text-dim uppercase tracking-tighter mb-0.5">DNS Rebinding</p>
                    <p className="text-sm font-mono font-bold text-text">SECURE</p>
                  </div>
                  <div className="w-px h-8 bg-surface mx-2" />
                  <div className="text-center">
                    <p className="text-xs text-dim uppercase tracking-tighter mb-0.5">Open Ports</p>
                    <p className="text-sm font-mono font-bold text-text">MONITORED</p>
                  </div>
                  <div className="w-px h-8 bg-surface mx-2" />
                  <div className="text-center">
                    <p className="text-xs text-dim uppercase tracking-tighter mb-0.5">UDP Probes</p>
                    <p className="text-sm font-mono font-bold text-accent">ENGAGED</p>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
        */}

        {/* Data Risk Sentinel: Scanning for Unauthenticated Databases & Admin Panels.
            Global Surface: Playwright Headless Browser READY.
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="mb-6 grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            <Card className="p-4 border-rose-500/20 bg-rose-500/5 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Database className="w-24 h-24" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.2)]">
                    <Database className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-text uppercase tracking-widest leading-none mb-1">Data Risk Sentinel</h3>
                    <p className="text-xs text-muted">Scanning for <span className="text-rose-400 font-bold">Unauthenticated Databases</span> & Admin Panels.</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-xs text-dim uppercase tracking-tighter mb-0.5">DB Auth</p>
                    <p className="text-sm font-mono font-bold text-success">PROBED</p>
                  </div>
                  <div className="w-px h-8 bg-surface mx-2" />
                  <div className="text-center">
                    <p className="text-xs text-dim uppercase tracking-tighter mb-0.5">Admin UI</p>
                    <p className="text-sm font-mono font-bold text-accent">MONITORING</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-blue-500/20 bg-blue-500/5 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Globe className="w-24 h-24" />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                    <Globe className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-text uppercase tracking-widest leading-none mb-1">Global Surface</h3>
                    <p className="text-xs text-muted">Playwright Headless Browser <span className="text-blue-400 font-bold">READY</span>.</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] font-bold text-blue-400">
                    <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                    CHROMIUM ACTIVE
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
        */}

        {/* Aggressive Breach Bot: Simulating a persistent human attacker targeting Authentication & Admin surfaces via deep UI interaction.
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26 }}
            className="mb-8"
          >
            <Card className="p-5 border-rose-500/20 bg-rose-500/5 overflow-hidden relative group">
              <div className="absolute -top-10 -right-10 opacity-5 group-hover:opacity-10 transition-opacity">
                <Zap className="w-40 h-40 text-rose-500" />
              </div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.3)] group-hover:scale-110 transition-transform">
                    <Zap className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-text uppercase tracking-widest">Aggressive Breach Bot</h3>
                      <span className="px-2 py-0.5 bg-rose-500 text-white text-[8px] font-bold rounded-full animate-pulse">ACTIVE ATTACK</span>
                    </div>
                    <p className="text-xs text-muted max-w-md">Simulating a persistent human attacker targeting <span className="text-rose-400 font-bold">Authentication & Admin</span> surfaces via deep UI interaction.</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-8">
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Interaction Depth</p>
                    <p className="text-lg font-mono font-bold text-text">DEEP</p>
                  </div>
                  <div className="w-px h-10 bg-surface hidden md:block" />
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Fuzzing Strategy</p>
                    <p className="text-lg font-mono font-bold text-accent italic">POLYGLOT</p>
                  </div>
                  <div className="w-px h-10 bg-surface hidden md:block" />
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Evidential Forensics</p>
                    <div className="flex items-center gap-1.5 justify-center">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <p className="text-lg font-mono font-bold text-text">ENABLED</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
        */}

        {/* Forensic & Resource Vault: Scanning browser logs for Secrets & probing for exposed .env & .git files.
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="mb-8"
          >
            <Card className="p-5 border-purple-500/20 bg-purple-500/5 overflow-hidden relative group">
              <div className="absolute -bottom-10 -left-10 opacity-5 group-hover:opacity-10 transition-opacity">
                <Terminal className="w-40 h-40 text-purple-500" />
              </div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/20 to-sky-500/20 shadow-[0_0_20px_rgba(168,85,247,0.3)] flex items-center justify-center group-hover:rotate-6 transition-transform">
                    <div className="flex -space-x-2">
                      <Terminal className="w-6 h-6 text-purple-500" />
                      <FileCode2 className="w-6 h-6 text-sky-500" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-text uppercase tracking-widest">Forensic & Resource Vault</h3>
                      <span className="px-2 py-0.5 bg-gradient-to-r from-purple-500 to-sky-500 text-white text-[8px] font-bold rounded-full">NEW UPDATE</span>
                    </div>
                    <p className="text-xs text-muted max-w-md">Scanning browser logs for <span className="text-purple-400 font-bold">Secrets</span> & probing for exposed <span className="text-sky-400 font-bold">.env & .git</span> files.</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Harvested Logs</p>
                    <p className="text-lg font-mono font-bold text-text animate-pulse">MONITORING</p>
                  </div>
                  <div className="w-px h-10 bg-surface hidden md:block" />
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Secret Patterns</p>
                    <p className="text-lg font-mono font-bold text-purple-400">ACTIVE</p>
                  </div>
                  <div className="w-px h-10 bg-surface hidden md:block" />
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Critical Paths</p>
                    <p className="text-lg font-mono font-bold text-sky-400">PROBED</p>
                  </div>
                  <div className="w-px h-10 bg-surface hidden md:block" />
                  <div className="text-center">
                    <p className="text-[10px] text-dim uppercase tracking-tighter mb-1">Redaction Engine</p>
                    <div className="flex items-center gap-1.5 justify-center">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <p className="text-sm font-mono font-bold text-text">READY</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
        */}

        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6"
          >
            {[
              { label: "New URL Scan", icon: Globe, color: "#6366f1", href: "/scan/new" },
              { label: "Upload Code", icon: FileCode2, color: "#22c55e", href: "/scan/new" },
              { label: "Scan History", icon: Clock, color: "#f59e0b", href: "/history" },
              { label: "Load Demo", icon: Zap, color: "#8b5cf6", href: "/scan/new?demo=true" },
            ].map(({ label, icon: Icon, color, href }) => (
              <motion.div
                key={label}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(href)}
                className="bg-card border border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)] rounded-xl p-4 cursor-pointer flex items-center gap-3 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
                  <Icon className="w-4 h-4" style={{ color }} />
                </div>
                <span className="text-sm text-text font-medium">{label}</span>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Charts row */}
        {!loading && data && (
          <div className="grid grid-cols-1
                          lg:grid-cols-3 gap-4 mb-6">

            {/* Score trend */}
            <Card className="p-5 lg:col-span-2">
              <div className="flex items-center
                              justify-between mb-4">
                <div className="flex items-center
                                gap-2">
                  <TrendingUp className="w-4 h-4
                                         text-muted" />
                  <h3 className="text-sm font-medium
                                 text-text">
                    Risk Score Trend
                  </h3>
                </div>
                <span className="text-xs text-dim">
                  Last {data.score_history.length} scans
                </span>
              </div>
              {data.score_history.length > 1 ? (
                <ResponsiveContainer
                  width="100%" height={160}>
                  <LineChart
                    data={data.score_history}
                    margin={{
                      top: 4, right: 4,
                      left: -20, bottom: 0
                    }}
                  >
                    <XAxis
                      dataKey="date"
                      tick={{
                        fontSize: 10,
                        fill: "#6b7280"
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{
                        fontSize: 10,
                        fill: "#6b7280"
                      }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<CustomTooltip />}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#6366f1"
                      strokeWidth={2}
                      dot={{
                        fill: "#6366f1",
                        r: 3
                      }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-40 flex items-center
                                justify-center">
                  <p className="text-xs text-dim">
                    Complete more scans to see trend
                  </p>
                </div>
              )}
            </Card>

            {/* Tool stats */}
            <Card className="p-5">
              <div className="flex items-center
                              gap-2 mb-4">
                <BarChart2 className="w-4 h-4
                                      text-muted" />
                <h3 className="text-sm font-medium
                               text-text">
                  Findings by Tool
                </h3>
              </div>
              {data.tool_stats?.length > 0 ? (
                <div className="space-y-2">
                  {data.tool_stats
                    .slice(0, 6)
                    .map((t, i) => {
                      const max = Math.max(
                        ...data.tool_stats.map(
                          x => x.count
                        )
                      );
                      const pct =
                        (t.count / max) * 100;
                      return (
                        <div key={i}>
                          <div className="flex
                                          justify-between
                                          mb-1">
                            <span className="text-xs
                                             text-muted
                                             font-mono">
                              {t.tool}
                            </span>
                            <span className="text-xs
                                             text-dim">
                              {t.count}
                            </span>
                          </div>
                          <div className="h-1.5
                                          bg-surface
                                          rounded-full
                                          overflow-hidden">
                            <motion.div
                              className="h-full
                                         bg-accent
                                         rounded-full"
                              initial={{ width: 0 }}
                              animate={{
                                width: `${pct}%`,
                              }}
                              transition={{
                                delay: i * 0.05,
                                duration: 0.5,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="h-32 flex items-center
                                justify-center">
                  <p className="text-xs text-dim">
                    No tool data yet
                  </p>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Recent scans */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <div className="flex items-center
                            justify-between p-5
                            border-b
                            border-[rgba(255,255,255,0.06)]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted" />
                <h2 className="font-head
                               font-semibold
                               text-text text-sm">
                  Recent Scans
                </h2>
              </div>
              <Link
                to="/scan/new"
                className="text-xs text-accent
                           hover:underline"
              >
                New scan →
              </Link>
            </div>

            {loading ? (
              <div className="p-5">
                <SkeletonTable rows={4} />
              </div>
            ) : !data?.recent_scans?.length ? (
              <div className="flex flex-col
                              items-center
                              justify-center
                              py-20 text-center">
                <Shield className="w-16 h-16
                                   text-dim mb-4" />
                <h3 className="text-lg font-head
                               font-semibold
                               text-text mb-2">
                  No scans yet
                </h3>
                <p className="text-muted text-sm mb-6">
                  Run your first security scan to
                  see results here
                </p>
                <Button
                  variant="primary"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={() => navigate("/scan/new")}
                >
                  Start First Scan
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b
                                   border-[rgba(255,255,255,0.06)]">
                      {[
                        ...(compareMode ? [""] : []),
                        "Type", "Target", "Status",
                        "Risk", "Findings",
                        "Date", "",
                      ].map(h => (
                        <th key={h}
                          className="px-4 py-3
                                       text-left text-xs
                                       text-dim uppercase
                                       tracking-wider
                                       font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_scans.map(scan => (
                      <tr
                        key={scan.id}
                        onClick={() => {
                          if (!compareMode) {
                            navigate(`/scan/${scan.id}`);
                          }
                        }}
                        className="border-b
                                   border-[rgba(255,255,255,0.04)]
                                   hover:bg-card-hover
                                   transition-colors
                                   cursor-pointer group"
                      >
                        {compareMode && (
                          <td className="px-4 py-3 w-10">
                            <input
                              type="checkbox"
                              checked={compareScans.includes(scan.id)}
                              onClick={(e) => e.stopPropagation()}
                              onChange={() => {
                                setCompareScans(prev => {
                                  if (prev.includes(scan.id)) {
                                    return prev.filter(id => id !== scan.id);
                                  }
                                  if (prev.length >= 2) {
                                    return [prev[1], scan.id];
                                  }
                                  return [...prev, scan.id];
                                });
                              }}
                              className="accent-accent"
                            />
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <span className={clsx(
                            "text-xs px-2 py-0.5",
                            "rounded font-mono",
                            scan.scan_type === "url"
                              ? "bg-blue-500/10 text-blue-400"
                              : scan.scan_type === "github"
                                ? "bg-purple-500/10 text-purple-400"
                                : "bg-green-500/10 text-green-400",
                          )}>
                            {scan.scan_type.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm
                                        text-text
                                        font-mono
                                        truncate
                                        max-w-[200px]">
                            {scan.target}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            status={scan.status}
                          />
                        </td>
                        <td className="px-4 py-3">
                          {scan.risk_score != null ? (
                            <div className="flex
                                            items-center
                                            gap-2">
                              <div className="w-20 h-1.5
                                              bg-surface
                                              rounded-full
                                              overflow-hidden">
                                <div
                                  className="h-full
                                             rounded-full"
                                  style={{
                                    width:
                                      `${scan.risk_score}%`,
                                    background:
                                      scoreColor(
                                        scan.risk_score
                                      ),
                                  }}
                                />
                              </div>
                              <span className="text-xs
                                               font-mono
                                               text-muted">
                                {scan.risk_score}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs
                                             text-dim">
                              —
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex
                                          items-center
                                          gap-1.5
                                          text-xs">
                            {scan.summary?.critical > 0 && (
                              <span className="text-red-400
                                               font-mono">
                                {scan.summary.critical}C
                              </span>
                            )}
                            {scan.summary?.high > 0 && (
                              <span className="text-orange-400
                                               font-mono">
                                {scan.summary.high}H
                              </span>
                            )}
                            {scan.summary?.medium > 0 && (
                              <span className="text-yellow-400
                                               font-mono">
                                {scan.summary.medium}M
                              </span>
                            )}
                            {(!scan.summary ||
                              scan.summary.total === 0) && (
                                <span className="text-dim">
                                  —
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-xs
                                           text-muted">
                            {formatDistanceToNow(
                              new Date(scan.created_at),
                              { addSuffix: true }
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <ChevronRight
                            className="w-4 h-4 text-dim
                                       group-hover:text-accent
                                       transition-colors"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          {compareMode && compareScans.length === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4"
            >
              <ScanCompare
                scan1Id={compareScans[0]}
                scan2Id={compareScans[1]}
                onClose={() => {
                  setCompareMode(false);
                  setCompareScans([]);
                }}
              />
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
