import { useEffect, useState, useRef, lazy, Suspense } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Shield, AlertTriangle,
  CheckCircle, XCircle, Clock, Target,
  Activity, ChevronDown,
  Terminal, Wifi, WifiOff,
  Eye, Smartphone, Monitor, ShieldCheck,
  MousePointer2, GitCommit, History,
  Volume2, ExternalLink, List, FileText,
  Sparkles, Layers, Search, Filter,
} from "lucide-react";
import { Navbar } from "../../components/post_login/Navbar";
import { FindingDetail } from "../../components/post_login/FindingDetail";
import { ScanAskAIChat } from "../../components/post_login/ScanAskAIChat";
import { ComplianceTab } from "../../components/post_login/ComplianceTab";
import { SecurityBenchmark } from "../../components/post_login/SecurityBenchmark";
import { Card } from "../../components/ui/Card";
import { SeverityBadge, StatusBadge } from "../../components/ui/Badge";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { SkeletonCard } from "../../components/ui/Skeleton";
import { api, API_URL } from "../../lib/api";
import { auth } from "../../lib/auth";
import {
  format, formatDistanceToNow, formatDuration,
  intervalToDuration
} from "date-fns";
import { clsx } from "clsx";
import toast from "react-hot-toast";
import { pushNotification } from "../../components/post_login/NotificationBell";

const VulnHeatmap = lazy(() =>
  import("../../components/post_login/VulnHeatmap")
    .then((m) => ({ default: m.VulnHeatmap }))
);

const TabFallback = () => (
  <div className="flex items-center justify-center h-40">
    <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
  </div>
);

interface ScanEvent {
  id: string;
  event_type: string;
  message: string;
  progress_pct: number | null;
  tool: string | null;
  result: string | null;
  created_at: string;
}

interface Finding {
  id: string;
  vuln_type: string;
  severity: string;
  owasp_category: string | null;
  url: string | null;
  parameter: string | null;
  file_path: string | null;
  line_number: number | null;
  tool_source: string | null;
  attack_worked: boolean;
  was_attempted: boolean;
  evidence: string | null;
  description: string | null;
  layman_explanation: string | null;
  attack_payload: string | null;
  attack_name: string | null;
  money_loss_min: number | null;
  money_loss_max: number | null;
  ai_fix: any;
  waf_rule: any;
  quick_fix: string | null;
}

interface ScanData {
  id: string;
  scan_type: string;
  ide_session_id?: string | null;
  target: string;
  status: string;
  intensity: string;
  risk_score: number | null;
  risk_grade: string | null;
  progress_pct: number;
  current_phase: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  open_ports: any[] | null;
  tech_stack: any | null;
  waf_detected: boolean | null;
  waf_name: string | null;
  summary: {
    critical: number; high: number;
    medium: number; low: number;
    total: number; attacked: number;
    defended: number; not_tested: number;
  };
  risk_breakdown: {
    name: string;
    deduction: number;
    severity: string;
    count: number;
  }[] | null;
  visual_intelligence?: {
    description: string;
    security_ux_audit: string;
    desktop_screenshot: string | null;
    mobile_screenshot: string | null;
    site_title: string;
    meta_description: string | null;
    click_stream?: {
      url: string;
      depth: number;
      path: string;
      screenshot: string;
    }[];
  } | null;
}

function formatSecs(s: number): string {
  const d = intervalToDuration({ start: 0, end: s * 1000 });
  if (d.hours) return `${d.hours}h ${d.minutes}m`;
  if (d.minutes) return `${d.minutes}m ${d.seconds}s`;
  return `${d.seconds}s`;
}

function FindingRow({ finding, onUpdate }: { finding: Finding, onUpdate?: () => void }) {
  const [expanded, setExpanded] = useState(false);

  const sevColor: Record<string, string> = {
    critical: "text-red-400",
    high: "text-orange-400",
    medium: "text-yellow-400",
    low: "text-blue-400",
    info: "text-gray-400",
  };

  return (
    <div className="border-b
                    border-[rgba(255,255,255,0.04)]
                    last:border-0">
      <div
        onClick={() => setExpanded(v => !v)}
        className="flex items-center gap-3 px-4 py-3
                   hover:bg-card-hover transition-colors
                   cursor-pointer group"
      >
        <SeverityBadge severity={finding.severity as any}
          className="flex-shrink-0 w-20
                                  justify-center" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-text font-medium
                        truncate">
            {finding.vuln_type}
          </p>
          <p className="text-xs text-muted truncate">
            {finding.url || finding.file_path ||
              "—"}
            {finding.line_number
              ? `:${finding.line_number}`
              : ""}
          </p>
        </div>
        <div className="hidden sm:flex items-center
                        gap-3 flex-shrink-0">
          {finding.tool_source && (
            <span className="text-xs font-mono
                             bg-surface px-2 py-0.5
                             rounded text-dim">
              {finding.tool_source}
            </span>
          )}
          {finding.owasp_category && (
            <span className="text-xs text-dim
                             hidden lg:block">
              {finding.owasp_category.split(" - ")[0]}
            </span>
          )}
        </div>
        <ChevronDown className={clsx(
          "w-4 h-4 text-dim flex-shrink-0",
          "transition-transform duration-200",
          expanded && "rotate-180",
        )} />
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <FindingDetail finding={finding} onUpdate={onUpdate} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ScanResult() {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const token = auth.getToken();

  const [scan, setScan] = useState<ScanData | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [events, setEvents] = useState<ScanEvent[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [activeTab, setActiveTab] =
    useState<
      | "findings"
      | "compliance"
      | "stack"
      | "heatmap"
      | "benchmark"
      | "ask-ai"
      | "logs"
      | "visual"
      | "rescan"
    >("findings");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [attackCatalog, setAttackCatalog] = useState<any>(null);
  const [selectedRescanAttacks, setSelectedRescanAttacks] = useState<string[]>([]);
  const [rescanAttackSearch, setRescanAttackSearch] = useState("");
  const [rescanCategoryFilter, setRescanCategoryFilter] = useState("all");
  const [rescanMode, setRescanMode] = useState<"complete" | "custom">("complete");
  const [rescanLoading, setRescanLoading] = useState(false);
  const [rescanCount, setRescanCount] = useState(0); // tracks how many rescans done (0=v1, 1=v2, 2=v3...)

  const terminalRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval>>();
  const lastFindingsCount = useRef<number>(0);
  const finalActionTriggered = useRef(false);

  // Live severity counters accumulated from WS stream during scan
  const [liveCounts, setLiveCounts] = useState({ critical: 0, high: 0, medium: 0, low: 0 });

  // Audio for scan complete
  const playCompleteSound = () => {
    try {
      const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
      audio.volume = 0.4;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((e) => console.warn("Audio playback blocked:", e));
      }
    } catch (e) {
      console.warn("Audio setup failed", e);
    }
  };

  const playStartSound = () => {
    try {
      const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3");
      audio.volume = 0.3;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((e) => console.warn("Audio playback blocked:", e));
      }
    } catch (e) {
      console.warn("Audio setup failed", e);
    }
  };

  // ── Fetch scan data ───────────────────────────────

  const fetchScan = async () => {
    if (!scanId) return;
    try {
      const { data } = await api.get(
        `/scans/${scanId}`
      );
      setScan(data);

      if (data.status === "complete" ||
        data.status === "failed") {
        finalActionTriggered.current = true;
        const { data: fd } = await api.get(
          `/scans/${scanId}/findings`
        );
        setFindings(fd.findings || []);
        clearInterval(pollRef.current);
        wsRef.current?.close();
      }
    } catch (err) {
      toast.error("Failed to load scan");
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalog = async () => {
    try {
      const { data } = await api.get("/scans/attack-catalog");
      setAttackCatalog(data.catalog);
    } catch { }
  };

  // ── Load past events ──────────────────────────────
  const fetchEvents = async () => {
    if (!scanId) return;
    try {
      const { data } = await api.get(
        `/scans/${scanId}/events`
      );
      setEvents(data.events || []);
    } catch { }
  };

  const isRunning = scan?.status === "running" ||
    scan?.status === "queued";
  const isComplete = scan?.status === "complete";
  const isFailed = scan?.status === "failed";
  const canShowIdeButton = isComplete && (scan?.scan_type === "zip" || scan?.scan_type === "github");

  // ── WebSocket ─────────────────────────────────────
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const connectWS = () => {
    if (!scanId || wsRef.current) return;
    
    // Clear any pending reconnect
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);

    const wsUrl = import.meta.env.VITE_WS_URL || API_URL.replace(/^http/, "ws");
    const ws = new WebSocket(
      `${wsUrl}/ws/scan/${scanId}`
    );

    let pingInterval: ReturnType<typeof setInterval>;

    ws.onopen = () => {
      setWsConnected(true);
      // Heartbeat to keep connection alive
      pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, 10000);
    };

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type === "pong") return;

        setEvents(prev => {
          const makeEventId = () => {
            if (typeof crypto !== "undefined" &&
              "randomUUID" in crypto) {
              return crypto.randomUUID();
            }
            return `${Date.now()}-${Math.random()
              .toString(36).slice(2, 10)}`;
          };

          const exists = prev.some(
            ev => ev.message === data.message &&
              ev.progress_pct === data.progress_pct &&
              ev.tool === (data.tool || null) &&
              ev.event_type === (data.type || "progress")
          );
          if (exists) return prev;

          // Start sound trigger
          if (data.message && data.message.includes("🚀 Scan started")) {
            playStartSound();
          }

          // If it's a vulnerability, update live severity counters immediately from the WS event
          if (data.result === "vulnerable") {
            if (data.severity) {
              const sev = (data.severity as string).toLowerCase();
              setLiveCounts(prev => ({
                ...prev,
                critical: prev.critical + (sev === "critical" ? 1 : 0),
                high: prev.high + (sev === "high" ? 1 : 0),
                medium: prev.medium + (sev === "medium" ? 1 : 0),
                low: prev.low + (sev === "low" ? 1 : 0),
              }));
            }
            fetchScan();
            toast.custom((t) => (
              <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-card/90 backdrop-blur-xl border border-danger/20 shadow-2xl rounded-2xl pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
                <div className="flex-1 w-0 p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 pt-0.5">
                      <div className="h-10 w-10 rounded-full bg-danger/10 flex items-center justify-center">
                        <AlertTriangle className="h-5 w-5 text-danger" />
                      </div>
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-bold text-text">
                        Vulnerability Discovered
                      </p>
                      <p className="mt-1 text-xs text-muted truncate">
                        {data.message || "New security finding detected"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex border-l border-[rgba(255,255,255,0.06)]">
                  <button
                    onClick={() => toast.dismiss(t.id)}
                    className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-xs font-medium text-dim hover:text-text focus:outline-none"
                  >
                    Close
                  </button>
                </div>
              </div>
            ), { duration: 4000, position: 'bottom-right' });
          }

          return [...prev, {
            id: makeEventId(),
            event_type: data.type || "progress",
            message: data.message || "",
            progress_pct: data.progress_pct,
            tool: data.tool,
            result: data.result,
            created_at: new Date().toISOString(),
          }];
        });

        if (data.progress_pct !== undefined) {
          setScan(prev => prev ? {
            ...prev,
            progress_pct: data.progress_pct,
            current_phase: data.message,
          } : prev);
        }

        if ((data.type === "complete" || data.type === "error") && !finalActionTriggered.current) {
          finalActionTriggered.current = true;
          if (data.type === "complete") {
            playCompleteSound();
            pushNotification({
              type: "success",
              title: "Scan Complete",
              message: `${scan?.target || "Scan"} finished.`,
              scan_id: scanId,
            });
          }
          if (data.type === "error") {
            pushNotification({
              type: "error",
              title: "Scan Failed",
              message: data.message || "An error occurred during scanning",
              scan_id: scanId,
            });
          }
          fetchScan();
          ws.close();
        }
      } catch { }
    };

    ws.onclose = () => {
      setWsConnected(false);
      wsRef.current = null;
      clearInterval(pingInterval);
      
      // Attempt reconnect if scan is still active
      if (isRunningRef.current) {
        reconnectTimeoutRef.current = setTimeout(connectWS, 3000);
      }
    };
    
    ws.onerror = () => {
      setWsConnected(false);
      ws.close();
    };

    wsRef.current = ws;
  };

  // Track running state for reconnection logic
  const isRunningRef = useRef(false);
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    fetchScan();
    fetchEvents();
    fetchCatalog();
  }, [scanId]);

  useEffect(() => {
    if (!scan) return;
    if (scan.status === "queued" ||
      scan.status === "running") {
      connectWS();
      pollRef.current = setInterval(fetchScan, 5000);
    }
    return () => {
      clearInterval(pollRef.current);
    };
  }, [scan?.status]);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop =
        terminalRef.current.scrollHeight;
    }
  }, [events]);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to stop this scan?")) return;
    try {
      await api.post(`/scans/${scanId}/cancel`);
      toast.success("Cancellation signal sent");
      fetchScan();
    } catch (err) {
      toast.error("Failed to cancel scan");
    }
  };

  const openIdeWorkspace = async () => {
    if (scan?.ide_session_id) {
      navigate(`/ide/${scan.ide_session_id}`);
      return;
    }
    try {
      const { data } = await api.get(`/scans/${scanId}`);
      const ideSessionId = data?.ide_session_id;
      if (!ideSessionId) {
        toast.error("IDE session is still being prepared. Try again in a moment.");
        return;
      }
      setScan((prev) => prev ? { ...prev, ide_session_id: ideSessionId } : prev);
      navigate(`/ide/${ideSessionId}`);
    } catch {
      toast.error("Unable to open IDE workspace right now.");
    }
  };

  const handleRescan = async () => {
    if (rescanMode === "custom" && selectedRescanAttacks.length === 0) {
      toast.error("Please select at least one attack");
      return;
    }
    const nextVersion = rescanCount + 1;
    const vLabel = `V${nextVersion + 1}`;
    if (!window.confirm(`Initiate ${vLabel} ${rescanMode} scan on ${scan?.target}?`)) return;

    setRescanLoading(true);
    finalActionTriggered.current = false;
    setLiveCounts({ critical: 0, high: 0, medium: 0, low: 0 });
    try {
      await api.post(`/scans/${scanId}/rescan`, {
        selected_attacks: rescanMode === "custom" ? selectedRescanAttacks : [],
        scan_mode: rescanMode,
      });
      toast.success(`${vLabel} Security Audit Engaged!`);
      setRescanCount(prev => prev + 1);
      setActiveTab("logs");
      // Restart polling and WebSocket to pick up new running status
      setTimeout(() => {
        fetchScan();
        fetchEvents();
        // Reconnect WebSocket after short delay for scan to initialize
        setTimeout(() => {
          if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
          }
          connectWS();
          clearInterval(pollRef.current);
          pollRef.current = setInterval(fetchScan, 5000);
        }, 1500);
      }, 500);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.response?.data?.message || "Failed to initiate rescan";
      toast.error(msg);
    } finally {
      setRescanLoading(false);
    }
  };

  // ── Filter findings ───────────────────────────────
  const filteredFindings = findings.filter(f => {
    if (filter === "all") return true;
    if (filter === "attacked") return f.attack_worked;
    if (filter === "defended")
      return !f.attack_worked && f.was_attempted;
    if (filter === "not_tested")
      return !f.attack_worked && !f.was_attempted;
    if (filter.match(/^A\d{2}$/)) {
      return !!f.owasp_category?.includes(filter) &&
        f.attack_worked;
    }
    return f.severity === filter;
  });

  const getEventClass = (ev: ScanEvent) => {
    if (ev.result === "vulnerable") return "found";
    if (ev.event_type === "error" || ev.message.includes("❌")) return "error";
    if (ev.message.includes("✅")) return "success";
    if (ev.event_type === "phase") return "info";
    if (ev.event_type === "attack") return "attack";
    return "";
  };


  // ── Reload/Navigation Warning ──────────────────
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isRunning) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning) {
      const handleNav = (e: PopStateEvent) => {
        if (!window.confirm("Active scan in progress. Leaving this page will abort the scan process in the UI. Are you sure?")) {
          window.history.pushState(null, "", window.location.href);
        }
      };
      window.addEventListener("popstate", handleNav);
      return () => window.removeEventListener("popstate", handleNav);
    }
  }, [isRunning]);

  const backendSummary = scan?.summary || {
    critical: 0, high: 0, medium: 0,
    low: 0, total: 0, attacked: 0,
    defended: 0, not_tested: 0,
  };

  // During a live scan, use accumulated WS counts (they update instantly).
  // Once scan is complete, prefer the authoritative backend summary.
  const summary = {
    ...backendSummary,
    critical: isRunning ? Math.max(backendSummary.critical, liveCounts.critical) : backendSummary.critical,
    high:     isRunning ? Math.max(backendSummary.high,     liveCounts.high)     : backendSummary.high,
    medium:   isRunning ? Math.max(backendSummary.medium,   liveCounts.medium)   : backendSummary.medium,
    low:      isRunning ? Math.max(backendSummary.low,      liveCounts.low)      : backendSummary.low,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg">
        <Navbar />
        <main className="pt-24 max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3
                          gap-4 mb-6">
            {[1, 2, 3].map(i =>
              <SkeletonCard key={i} />)}
          </div>
        </main>
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="min-h-screen bg-bg">
        <Navbar />
        <main className="pt-32 max-w-xl mx-auto px-4 text-center">
          <div className="bg-card border border-[rgba(255,255,255,0.08)] rounded-3xl p-12 shadow-card-hover">
            <div className="w-20 h-20 bg-danger/10 border border-danger/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-10 h-10 text-danger" />
            </div>
            <h1 className="text-2xl font-head font-bold text-text mb-2">Scan Not Found</h1>
            <p className="text-muted mb-8 leading-relaxed">
              We couldn't find the scan you're looking for. It may have been deleted, or you might not have permission to view it.
            </p>
            <button
              onClick={() => navigate("/dashboard")}
              className="px-6 py-2.5 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-all flex items-center gap-2 mx-auto"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Build versioned log segments — each [V2 SCAN] marker starts a new segment
  const logSegments: { label: string; events: ScanEvent[] }[] = (() => {
    const segments: { label: string; events: ScanEvent[] }[] = [];
    let current: ScanEvent[] = [];
    let segmentNum = 1;
    events.forEach(ev => {
      const isRescanMarker = ev.message.includes('[V2 SCAN]') || ev.message.includes('[RESCAN]');
      if (isRescanMarker && current.length > 0) {
        segments.push({ label: `V${segmentNum} Scan`, events: current });
        segmentNum++;
        current = [ev];
      } else {
        current.push(ev);
      }
    });
    if (current.length > 0) {
      segments.push({ label: `V${segmentNum} Scan`, events: current });
    }
    return segments.length > 0 ? segments : [{ label: 'V1 Scan', events }];
  })();

  // Rescan attack catalog lookup — try the scan_type key, then fallbacks
  const catalogKey = scan?.scan_type === 'github' ? 'github' : scan?.scan_type === 'zip' ? 'zip' : 'url';
  const attacksForRescan = attackCatalog ? (attackCatalog[catalogKey] || attackCatalog['url'] || []) : [];
  const filteredRescanAttacks = attacksForRescan.filter((attack: any) => {
    const q = rescanAttackSearch.trim().toLowerCase();
    const searchMatch = !q ||
      attack.name.toLowerCase().includes(q) ||
      (attack.description || '').toLowerCase().includes(q) ||
      (attack.tool || '').toLowerCase().includes(q);
    const categoryMatch = rescanCategoryFilter === "all" || attack.category === rescanCategoryFilter;
    return searchMatch && categoryMatch;
  });
  const rescanCategories = Array.from(new Set(attacksForRescan.map((a: any) => a.category)));

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />

      <main className="pt-16 sm:pt-20 pb-20 sm:pb-16 max-w-6xl mx-auto px-3 sm:px-4">

        {/* Header — compact mobile strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 sm:mb-8 pt-3 sm:pt-4"
        >
          {/* Top row: back + actions */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-1 text-xs text-muted hover:text-text transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>

            <div className="flex items-center gap-2">
              {wsConnected ? (
                <span className="flex items-center gap-1 text-[10px] text-success">
                  <Wifi className="w-3 h-3" /> Live
                </span>
              ) : isRunning ? (
                <span className="flex items-center gap-1 text-[10px] text-muted">
                  <WifiOff className="w-3 h-3" /> Connecting
                </span>
              ) : null}
              {canShowIdeButton && (
                <button
                  onClick={openIdeWorkspace}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white hover:bg-accent/90 rounded-lg text-xs font-medium transition-all active:scale-95"
                >
                  Open IDE
                </button>
              )}
              {isRunning && (
                <button
                  onClick={handleCancel}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 rounded-lg text-xs font-medium transition-all active:scale-95"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              )}
            </div>
          </div>

          {/* Target + badges row */}
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap mb-1">
                <StatusBadge status={scan.status as any} />
                <span className={clsx(
                  "text-[10px] px-1.5 py-0.5 rounded font-mono",
                  scan.scan_type === "url"
                    ? "bg-blue-500/10 text-blue-400"
                    : scan.scan_type === "github"
                      ? "bg-purple-500/10 text-purple-400"
                      : "bg-green-500/10 text-green-400",
                )}>
                  {scan.scan_type.toUpperCase()}
                </span>
                <span className="text-[10px] text-dim">
                  {formatDistanceToNow(new Date(scan.created_at), { addSuffix: true })}
                </span>
                {scan.duration_seconds && (
                  <span className="text-[10px] text-dim">• {formatSecs(scan.duration_seconds)}</span>
                )}
                {scan.waf_detected && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-success bg-success/10 px-1.5 py-0.5 rounded-full border border-success/20">
                    <Shield className="w-2.5 h-2.5" />
                    {scan.waf_name || "WAF"}
                  </span>
                )}
              </div>
              <h1 className="text-base sm:text-xl font-head font-bold text-text font-mono truncate">
                {scan.target}
              </h1>
            </div>
          </div>
        </motion.div>

        {/* ── RUNNING STATE ─────────────────────── */}
        {isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 mb-6"
          >
            {/* Progress */}
            <Card className="p-5">
              <div className="flex items-center
                              justify-between mb-3">
                <p className="text-sm font-medium text-text">
                  {scan.current_phase || "Scanning..."}
                </p>
                <div className="flex items-center gap-2">
                  {scan.status === "queued" && (
                    <span className="text-xs text-muted animate-pulse">
                      Waiting for available node...
                    </span>
                  )}
                  <span className="text-2xl font-head
                                    font-bold text-accent
                                    font-mono">
                    {scan.progress_pct}%
                  </span>
                </div>
              </div>
              <ProgressBar
                value={scan.progress_pct}
                animated
                height="lg"
                color="accent"
              />
            </Card>

            {/* Live terminal */}
            <Card className="p-4">
              <div className="flex items-center
                              gap-2 mb-3">
                <Terminal className="w-4 h-4 text-muted" />
                <span className="text-xs text-muted
                                 uppercase tracking-wider">
                  Log Stream
                </span>
              </div>
              <div ref={terminalRef}
                className="terminal h-64">
                {events.map((ev, i) => (
                  <div key={ev.id || i}
                    className={clsx(
                      "terminal-line flex flex-col md:flex-row md:items-start gap-x-2 gap-y-0.5",
                      getEventClass(ev),
                    )}>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-dim shrink-0 tabular-nums">
                        {new Date(ev.created_at)
                          .toLocaleTimeString()}
                      </span>
                      {ev.tool && (
                        <span className="text-accent shrink-0 font-mono whitespace-nowrap">
                          [{ev.tool}]
                        </span>
                      )}
                    </div>
                    <span className="min-w-0 md:flex-1 break-words">
                      {ev.message}
                    </span>
                  </div>
                ))}
                {events.length === 0 && (
                  <span className="text-dim">
                    Waiting for scanner...
                  </span>
                )}
              </div>
            </Card>

            {/* Live counters */}
            <div className="grid grid-cols-4 gap-3">
              {[
                ["Critical", summary.critical, "#ef4444"],
                ["High", summary.high, "#f97316"],
                ["Medium", summary.medium, "#eab308"],
                ["Low", summary.low, "#3b82f6"],
              ].map(([label, count, color]) => (
                <Card key={label as string}
                  className="p-3 text-center">
                  <p className="text-2xl font-head
                                font-bold font-mono"
                    style={{ color: color as string }}>
                    {count as number}
                  </p>
                  <p className="text-xs text-muted">
                    {label as string}
                  </p>
                </Card>
              ))}
            </div>

            {/* Live Vulnerability Feed */}
            {events.filter(ev => ev.result === "vulnerable").length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2"
              >
                <div className="flex items-center gap-2 px-1">
                  <Activity className="w-3.5 h-3.5 text-danger animate-pulse" />
                  <span className="text-[10px] text-muted uppercase tracking-wider font-medium">Recent Vulnerabilities</span>
                </div>
                <div className="space-y-2">
                  {events
                    .filter(ev => ev.result === "vulnerable")
                    .slice(-3)
                    .reverse()
                    .map((ev, i) => (
                      <motion.div
                        key={ev.id || i}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="bg-danger/5 border border-danger/10 rounded-xl p-3 flex items-center gap-3"
                      >
                        <div className="w-8 h-8 rounded-full bg-danger/10 flex items-center justify-center flex-shrink-0">
                          <AlertTriangle className="w-4 h-4 text-danger" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-text truncate">{ev.message}</p>
                          <p className="text-[10px] text-muted truncate">Found by {ev.tool || "Scanner"}</p>
                        </div>
                        <div className="text-[10px] text-dim font-mono">
                          {new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                      </motion.div>
                    ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ── FAILED STATE ──────────────────────── */}
        {isFailed && (
          <Card className="p-6 mb-6 border-danger/30
                           bg-danger/5">
            <div className="flex items-center gap-3">
              <XCircle className="w-8 h-8 text-danger" />
              <div>
                <h2 className="text-lg font-head
                               font-bold text-danger">
                  Scan Failed
                </h2>
                <p className="text-sm text-muted mt-0.5">
                  {scan.error_message ||
                    "An unexpected error occurred"}
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate("/scan/new")}
              className="mt-4 text-sm text-accent
                         hover:underline"
            >
              Try again →
            </button>
          </Card>
        )}

        {/* ── COMPLETE STATE ────────────────────── */}
        {isComplete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Attack results — mobile-first */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Card className="p-3 sm:p-4 sm:col-span-1">
                <h3 className="text-[10px] font-medium text-muted mb-2 uppercase tracking-wider">Reliability</h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-dim">Attack Success Rate</span>
                    <span className="text-xs font-mono text-danger">
                      {summary.total > 0 ? Math.round((summary.attacked / summary.total) * 100) : 0}%
                    </span>
                  </div>
                  <ProgressBar value={summary.total > 0 ? (summary.attacked / summary.total) * 100 : 0} color="danger" height="sm" />
                </div>
              </Card>

              <Card className="p-3 sm:p-5 sm:col-span-3">
                <h3 className="text-[10px] sm:text-sm font-medium text-muted mb-3 uppercase tracking-wider">Attack Results</h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["Vulnerable", summary.attacked, "#ef4444", "attacked"],
                    ["Defended", summary.defended, "#22c55e", "defended"],
                    ["Not Tested", summary.not_tested, "#6b7280", "not_tested"],
                  ].map(([label, count, color, filt]) => (
                    <button
                      key={label as string}
                      onClick={() => setFilter(filter === filt ? "all" : filt as string)}
                      className={clsx(
                        "p-2 sm:p-3 rounded-xl border text-center transition-all",
                        filter === filt
                          ? "border-[2px]"
                          : "border-[rgba(255,255,255,0.06)] hover:border-[rgba(255,255,255,0.12)]",
                      )}
                      style={filter === filt ? { borderColor: color as string, background: `${color}15` } : {}}
                    >
                      <p className="text-lg sm:text-2xl font-head font-bold font-mono" style={{ color: color as string }}>
                        {count as number}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted mt-0.5">{label as string}</p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-1.5 mt-3">
                  {[
                    ["C", summary.critical, "#ef4444", "critical"],
                    ["H", summary.high, "#f97316", "high"],
                    ["M", summary.medium, "#eab308", "medium"],
                    ["L", summary.low, "#3b82f6", "low"],
                  ].map(([label, count, color, filt]) => (
                    <button
                      key={label as string}
                      onClick={() => setFilter(filter === filt ? "all" : filt as string)}
                      className={clsx(
                        "py-1.5 rounded-lg border text-center transition-all text-xs",
                        filter === filt ? "border-[2px]" : "border-[rgba(255,255,255,0.06)]",
                      )}
                      style={filter === filt ? { borderColor: color as string, background: `${color}15` } : {}}
                    >
                      <span className="font-mono font-bold" style={{ color: color as string }}>{count as number}</span>
                      <span className="text-dim ml-1">{label as string}</span>
                    </button>
                  ))}
                </div>
              </Card>
            </div>

            {/* Open ports (if any) */}
            {scan.open_ports &&
              scan.open_ports.length > 0 && (
                <Card className="p-5">
                  <h3 className="text-sm font-medium
                               text-muted uppercase
                               tracking-wider mb-4">
                    Open Ports ({scan.open_ports.length})
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b
                                     border-[rgba(255,255,255,0.06)]">
                          {["Port", "Service", "Version"]
                            .map(h => (
                              <th key={h}
                                className="text-left px-3
                                           py-2 text-xs
                                           text-dim uppercase
                                           tracking-wider">
                                {h}
                              </th>
                            ))}
                        </tr>
                      </thead>
                      <tbody>
                        {scan.open_ports.map((p, i) => (
                          <tr key={i}
                            className="border-b
                                       border-[rgba(255,255,255,0.04)]">
                            <td className="px-3 py-2
                                         font-mono text-accent">
                              {p.port}
                            </td>
                            <td className="px-3 py-2
                                         text-text">
                              {p.service}
                            </td>
                            <td className="px-3 py-2
                                         text-muted text-xs">
                              {p.version || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}

            {/* Tabs: scrollable on desktop, sticky bottom bar on mobile */}
            <div className="relative">
              {/* Desktop horizontal tab bar */}
              <div className="hidden sm:flex gap-1 border-b border-[rgba(255,255,255,0.06)] overflow-x-auto no-scrollbar">
                {[
                  ["findings", "🔍 Findings"],
                  ["compliance", "📋 Compliance"],
                  ["stack", "🛠️ Stack"],
                  ["heatmap", "🔥 Heatmap"],
                  ["logs", "📜 Logs"],
                  ["benchmark", "📊 Benchmark"],
                  ["ask-ai", "✨ Ask AI"],
                  ["rescan", "🔄 Rescan"],
                  ...(scan.scan_type === "url" && scan.visual_intelligence ? [["visual", "🤖 Visual"]] : []),
                ].map(([id, label]) => {
                  const isAskAi = id === "ask-ai";
                  const tabActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id as typeof activeTab)}
                      className={clsx(
                        "px-3 py-2.5 text-xs whitespace-nowrap relative flex-shrink-0",
                        "transition-all duration-300",
                        !isAskAi && tabActive && "text-text",
                        !isAskAi && !tabActive && "text-muted hover:text-text",
                        isAskAi && "mx-0.5 rounded-lg font-medium",
                        isAskAi && tabActive && "ask-ai-tab-active text-text",
                        isAskAi && !tabActive && "ask-ai-tab-idle text-text/90 hover:text-text",
                      )}
                    >
                      {label}
                      {tabActive && !isAskAi && (
                        <motion.div
                          layoutId="scan-tab"
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                      {tabActive && isAskAi && (
                        <motion.div
                          layoutId="scan-tab-ask-ai"
                          className="absolute bottom-1 left-1/2 -translate-x-1/2 w-[72%] h-[3px] rounded-full bg-accent"
                          style={{ boxShadow: "0 0 14px 3px rgba(20, 184, 166, 0.55), 0 0 28px 4px rgba(20, 184, 166, 0.25)" }}
                          transition={{ type: "spring", stiffness: 400, damping: 28 }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Mobile sticky bottom tab bar */}
              <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-[rgba(255,255,255,0.08)]">
                <div className="flex overflow-x-auto no-scrollbar px-1 py-1">
                  {[
                    ["findings", "Findings", "🔍"],
                    ["compliance", "Comply", "📋"],
                    ["stack", "Stack", "🛠️"],
                    ["heatmap", "Heat", "🔥"],
                    ["logs", "Logs", "📜"],
                    ["benchmark", "Stats", "📊"],
                    ["ask-ai", "Ask AI", "✨"],
                    ["rescan", "Rescan", "🔄"],
                    ...(scan.scan_type === "url" && scan.visual_intelligence ? [["visual", "Visual", "🤖"]] : []),
                  ].map(([id, label, icon]) => {
                    const tabActive = activeTab === id;
                    const isAskAi = id === "ask-ai";
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveTab(id as typeof activeTab)}
                        className={clsx(
                          "flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl flex-shrink-0 transition-all min-w-[52px]",
                          tabActive
                            ? isAskAi ? "ask-ai-tab-active" : "bg-accent/10 text-accent"
                            : "text-muted",
                        )}
                      >
                        <span className="text-sm leading-none">{icon}</span>
                        <span className="text-[9px] leading-tight font-medium whitespace-nowrap">{label}</span>
                        {tabActive && !isAskAi && <div className="w-1 h-1 rounded-full bg-accent mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>


            <AnimatePresence mode="wait">
              {activeTab === "findings" && (
                <motion.div
                  key="findings"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card>
                    <div className="p-5 border-b border-[rgba(255,255,255,0.06)] space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-head font-semibold text-text flex items-center gap-2">
                          <List className="w-4 h-4 text-accent" />
                          Security Findings
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-surface px-2 py-1 rounded text-dim font-mono uppercase tracking-widest">
                            {filteredFindings.length} Total Results
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
                          <input
                            type="text"
                            placeholder="Search by vulnerability, file, or URL..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-surface border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-text outline-none focus:border-accent/50 transition-all"
                          />
                        </div>
                        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-[200px] sm:max-w-none">
                          {["all", "critical", "high", "medium", "low"].map((f) => (
                            <button
                              key={f}
                              onClick={() => setFilter(f)}
                              className={clsx(
                                "px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all whitespace-nowrap",
                                filter === f
                                  ? "bg-accent/10 border-accent text-accent"
                                  : "bg-surface border-white/5 text-dim hover:text-text"
                              )}
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-[rgba(255,255,255,0.04)]">
                      {(() => {
                        const searched = filteredFindings.filter(f => 
                          f.vuln_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (f.file_path || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (f.url || "").toLowerCase().includes(searchQuery.toLowerCase())
                        );

                        // Count how many rescan markers exist → tells us the version of newer findings
                        const rescanMarkerCount = events.filter(ev =>
                          ev.message.includes('[V2 SCAN]') || ev.message.includes('[RESCAN]')
                        ).length;

                        if (searched.length === 0) {
                          return (
                            <div className="py-20 text-center flex flex-col items-center">
                              <Search className="w-10 h-10 text-dim mb-4 opacity-20" />
                              <p className="text-muted text-sm italic">No matching findings found.</p>
                            </div>
                          );
                        }

                        // Group findings by vuln_type
                        const groups: Record<string, Finding[]> = {};
                        searched.forEach(f => {
                          if (!groups[f.vuln_type]) groups[f.vuln_type] = [];
                          groups[f.vuln_type].push(f);
                        });

                        return Object.entries(groups)
                          .sort(([_, a], [__, b]) => {
                            const SEV_ORDER: any = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
                            return SEV_ORDER[a[0].severity] - SEV_ORDER[b[0].severity];
                          })
                          .map(([vulnType, items]) => {
                            const isExpanded = expandedGroups.includes(vulnType);
                            const severity = items[0].severity;

                            return (
                              <div key={vulnType} className="group/agg">
                                <button
                                  onClick={() => setExpandedGroups(prev => 
                                    prev.includes(vulnType) ? prev.filter(v => v !== vulnType) : [...prev, vulnType]
                                  )}
                                  className={clsx(
                                    "w-full flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 transition-all text-left gap-2 sm:gap-0",
                                    isExpanded ? "bg-accent/5" : "hover:bg-white/[0.02]"
                                  )}
                                >
                                  <div className="flex items-start gap-3 min-w-0">
                                    <SeverityBadge severity={severity as any} className="w-20 justify-center flex-shrink-0 mt-0.5" />
                                    <div className="min-w-0 flex-1">
                                      <h4 className="text-sm font-bold text-text break-words leading-snug">
                                        {vulnType}
                                      </h4>
                                      <p className="text-[10px] text-muted font-mono mt-0.5">
                                        Found in {new Set(items.map(i => i.file_path || i.url)).size} unique locations
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3 flex-shrink-0 pl-[92px] sm:pl-0">
                                    <span className="text-xs font-bold text-dim bg-surface px-2 py-1 rounded-lg border border-white/5 whitespace-nowrap">
                                      {items.length} Instances
                                    </span>
                                    <ChevronDown className={clsx(
                                      "w-4 h-4 text-dim transition-transform duration-300",
                                      isExpanded && "rotate-180"
                                    )} />
                                  </div>
                                </button>
                                
                                <AnimatePresence>
                                  {isExpanded && (
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: "auto", opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      className="overflow-hidden bg-black/20"
                                    >
                                      <div className="pl-4 border-l-2 border-accent/20 mx-4 my-2">
                                        {items.map(f => (
                                          <FindingRow key={f.id} finding={f} onUpdate={fetchScan} />
                                        ))}
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          });
                      })()}
                    </div>
                  </Card>
                </motion.div>
              )}

              {activeTab === "compliance" && (
                <motion.div
                  key="compliance"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="p-5">
                    <ComplianceTab scanId={scan.id} />
                  </Card>
                </motion.div>
              )}

              {activeTab === "stack" && (
                <motion.div
                  key="stack"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Activity className="w-5 h-5 text-accent" />
                      <h3 className="font-head font-bold text-text uppercase tracking-wider">
                        Security Stack Activity
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {Array.from(new Set(events.filter(e => e.tool).map(e => e.tool))).map(toolName => {
                        const toolEvents = events.filter(e => e.tool === toolName);
                        const isDone = toolEvents.some(e => e.message.includes("✅") || e.message.includes("🏁"));
                        const hasError = toolEvents.some(e => e.event_type === "error" || e.message.includes("❌"));
                        const lastMsg = toolEvents[toolEvents.length - 1];

                        return (
                          <div key={toolName} className="flex flex-col p-4 bg-surface/50 rounded-xl border border-[rgba(255,255,255,0.06)] group hover:border-accent/30 transition-all">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className={clsx(
                                  "w-2.5 h-2.5 rounded-full shadow-[0_0_8px]",
                                  hasError ? "bg-danger shadow-danger/50" : isDone ? "bg-success shadow-success/50" : "bg-accent shadow-accent/50 animate-pulse"
                                )} />
                                <span className="text-xs font-head font-bold text-text uppercase tracking-widest">
                                  {toolName?.replace(/_/g, " ")}
                                </span>
                              </div>
                              <span className={clsx(
                                "text-[10px] px-2 py-0.5 rounded-full font-bold border",
                                hasError ? "bg-danger/10 text-danger border-danger/20" : isDone ? "bg-success/10 text-success border-success/20" : "bg-accent/10 text-accent border-accent/20"
                              )}>
                                {hasError ? "Failed" : isDone ? "Operational" : "Active"}
                              </span>
                            </div>

                            <div className="flex flex-col gap-2">
                              <div className="flex items-start gap-2 text-xs">
                                <Terminal className="w-3.5 h-3.5 text-muted mt-0.5" />
                                <p className="text-dim font-mono leading-relaxed truncate">
                                  {lastMsg?.message}
                                </p>
                              </div>
                              <div className="h-1 bg-surface rounded-full overflow-hidden">
                                <motion.div
                                  className={clsx("h-full", hasError ? "bg-danger" : isDone ? "bg-success" : "bg-accent")}
                                  initial={{ width: 0 }}
                                  animate={{ width: isDone ? "100%" : (lastMsg?.progress_pct || 50) + "%" }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {events.filter(e => e.tool).length === 0 && (
                        <div className="py-20 text-center flex flex-col items-center">
                          <Activity className="w-12 h-12 text-muted mb-4 opacity-20 animate-pulse" />
                          <p className="text-muted italic text-sm">
                            Initializing security engines...
                          </p>
                        </div>
                      )}
                    </div>
                  </Card>
                </motion.div>
              )}



              {activeTab === "heatmap" && (
                <motion.div
                  key="heatmap"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="p-5">
                    <h3 className="font-head font-semibold text-text mb-4">
                      Vulnerability Heatmap
                    </h3>
                    <Suspense fallback={<TabFallback />}>
                      <VulnHeatmap
                        scanId={scan.id}
                        onFilter={(owasp) => {
                          if (owasp) {
                            setFilter(owasp);
                            setActiveTab("findings");
                            window.scrollTo({ top: 400, behavior: "smooth" });
                          }
                        }}
                      />
                    </Suspense>
                  </Card>
                </motion.div>
              )}

              {activeTab === "visual" && scan.visual_intelligence && (
                <motion.div
                  key="visual"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Desktop View */}
                    <Card className="overflow-hidden border-[rgba(255,255,255,0.08)] bg-card/50 backdrop-blur-xl">
                      <div className="p-4 border-b border-[rgba(255,255,255,0.06)] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-accent" />
                          <span className="text-xs font-head font-bold uppercase tracking-wider text-text">Desktop Preview</span>
                        </div>
                        <span className="text-[10px] text-muted font-mono">1920 × 1080</span>
                      </div>
                      <div className="relative group aspect-video bg-black/20">
                        {scan.visual_intelligence.desktop_screenshot ? (
                          <img
                            src={`${api.defaults.baseURL}/scans/${scan.id}/screenshot/${scan.visual_intelligence.desktop_screenshot}?token=${token}`}
                            alt="Desktop Preview"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-dim italic text-sm">
                            Capture unavailable
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-bg/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                          <p className="text-[10px] text-text/80 line-clamp-1">{scan.visual_intelligence.site_title}</p>
                        </div>
                      </div>
                    </Card>

                    {/* Mobile View */}
                    <Card className="overflow-hidden border-[rgba(255,255,255,0.08)] bg-card/50 backdrop-blur-xl">
                      <div className="p-4 border-b border-[rgba(255,255,255,0.06)] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-accent" />
                          <span className="text-xs font-head font-bold uppercase tracking-wider text-text">Mobile Preview</span>
                        </div>
                        <span className="text-[10px] text-muted font-mono">390 × 844</span>
                      </div>
                      <div className="relative group aspect-video bg-black/20 flex justify-center">
                        {scan.visual_intelligence.mobile_screenshot ? (
                          <img
                            src={`${api.defaults.baseURL}/scans/${scan.id}/screenshot/${scan.visual_intelligence.mobile_screenshot}?token=${token}`}
                            alt="Mobile Preview"
                            className="h-full object-contain transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-dim italic text-sm">
                            Capture unavailable
                          </div>
                        )}
                      </div>
                    </Card>
                  </div>

                  {/* AI Insights Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-1 p-6 border-accent/20 bg-accent/5 backdrop-blur-md relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <Eye className="w-24 h-24 text-accent" />
                      </div>
                      <h3 className="text-sm font-head font-bold text-accent uppercase tracking-widest mb-4 flex items-center gap-2">
                        <Eye className="w-4 h-4" />
                        AI Recognition
                      </h3>
                      <p className="text-sm text-text leading-relaxed font-medium italic">
                        "{scan.visual_intelligence.description}"
                      </p>

                      <div className="mt-6 pt-6 border-t border-[rgba(255,255,255,0.1)] space-y-3">
                        <div>
                          <p className="text-[10px] text-muted uppercase tracking-tighter mb-1">Page Title</p>
                          <p className="text-xs text-text font-mono truncate">{scan.visual_intelligence.site_title}</p>
                        </div>
                        {scan.visual_intelligence.meta_description && (
                          <div>
                            <p className="text-[10px] text-muted uppercase tracking-tighter mb-1">Meta Description</p>
                            <p className="text-xs text-dim line-clamp-2 italic">{scan.visual_intelligence.meta_description}</p>
                          </div>
                        )}
                      </div>
                    </Card>

                    <Card className="lg:col-span-2 p-6 border-purple-500/20 bg-purple-500/5 backdrop-blur-md relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                        <ShieldCheck className="w-32 h-32 text-purple-400" />
                      </div>
                      <h3 className="text-sm font-head font-bold text-purple-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4" />
                        Security UX Audit
                      </h3>
                      <div className="prose prose-sm prose-invert max-w-none">
                        <p className="text-sm text-text/90 leading-relaxed">
                          {scan.visual_intelligence.security_ux_audit}
                        </p>
                      </div>

                      <div className="mt-8 grid grid-cols-2 gap-4">
                        <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                          <p className="text-[10px] text-muted mb-1 uppercase">UX Safety Score</p>
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 bg-surface rounded-full overflow-hidden">
                              <div className="h-full bg-success w-[85%]" />
                            </div>
                            <span className="text-xs font-bold text-success">High</span>
                          </div>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                          <p className="text-[10px] text-muted mb-1 uppercase">Dark Patterns</p>
                          <p className="text-xs font-bold text-muted">None Detected</p>
                        </div>
                      </div>
                    </Card>
                  </div>

                  {/* Interaction Trace: Aggressive Interaction Timeline */}
                  {scan.visual_intelligence && scan.visual_intelligence.click_stream && scan.visual_intelligence.click_stream.length > 0 && (
                    <Card className="p-6 border-[rgba(255,255,255,0.08)] bg-card/40 backdrop-blur-3xl">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-accent/20 rounded-lg">
                            <History className="w-5 h-5 text-accent" />
                          </div>
                          <div>
                            <h3 className="text-base font-head font-bold text-text">Aggressive Interaction Trace</h3>
                            <p className="text-[10px] text-muted uppercase tracking-widest font-medium">Automatic Recursive Exploitation Path</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-accent/10 rounded-full border border-accent/20">
                          <MousePointer2 className="w-3 h-3 text-accent animate-pulse" />
                          <span className="text-[10px] font-bold text-accent uppercase">{scan.visual_intelligence?.click_stream?.length} Interactions</span>
                        </div>
                      </div>

                      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                        {scan.visual_intelligence?.click_stream?.map((step: any, idx: number) => (
                          <div key={idx} className="flex-shrink-0 w-64 group">
                            <div className="relative mb-3">
                              <div className="aspect-video rounded-xl border border-white/10 overflow-hidden bg-black/40">
                                <img
                                  src={`${api.defaults.baseURL}/scans/${scan.id}/screenshot/${step.screenshot}?token=${token}`}
                                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                  alt={`Step ${idx}`}
                                />
                                <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/60 backdrop-blur-md rounded text-[9px] font-bold text-white border border-white/10">
                                  PATH DEPTH {step.depth}
                                </div>
                              </div>
                              {idx < ((scan.visual_intelligence?.click_stream?.length || 0) - 1) && (
                                <div className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 p-1 bg-accent rounded-full shadow-[0_0_10px_rgba(var(--accent-rgb),0.5)]">
                                  <GitCommit className="w-2 h-2 text-white" />
                                </div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-accent/60">#{idx + 1}</span>
                                <p className="text-[11px] font-bold text-text line-clamp-1">{step.url}</p>
                              </div>
                              <p className="text-[10px] text-dim line-clamp-2 italic leading-tight">
                                {step.path || "Initial Entry Point"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}
                </motion.div>
              )}
              {activeTab === "logs" && (
                <motion.div
                  key="logs"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  {events.length === 0 ? (
                    <Card className="p-8 text-center">
                      <Terminal className="w-10 h-10 text-dim mx-auto mb-3 opacity-20" />
                      <p className="text-muted text-sm italic">No logs recorded for this scan.</p>
                    </Card>
                  ) : logSegments.map((segment, segIdx) => {
                    const isLatest = segIdx === logSegments.length - 1;
                    const isRescan = segIdx > 0;
                    return (
                      <Card key={segIdx} className={clsx("p-5", isRescan && "border-accent/20")}>
                        <div className="flex items-center gap-3 mb-4">
                          <div className={clsx(
                            "flex items-center justify-center w-7 h-7 rounded-lg",
                            isRescan ? "bg-accent/15" : "bg-surface"
                          )}>
                            <Terminal className={clsx("w-4 h-4", isRescan ? "text-accent" : "text-muted")} />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-head font-semibold text-text text-sm flex items-center gap-2">
                              {segment.label} — Audit Log
                              {isLatest && isRunning && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent/10 border border-accent/20 text-accent">
                                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                                  LIVE
                                </span>
                              )}
                              {isRescan && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 border border-purple-500/20 text-purple-400">
                                  RESCAN
                                </span>
                              )}
                            </h3>
                            <p className="text-[10px] text-dim mt-0.5">{segment.events.length} events recorded</p>
                          </div>
                          <span className="text-[10px] font-mono text-dim">
                            {segment.events[0]?.created_at ? format(new Date(segment.events[0].created_at), "MMM d, h:mm a") : ""}
                          </span>
                        </div>
                        <div className="terminal max-h-[420px] overflow-y-auto" ref={segIdx === logSegments.length - 1 ? terminalRef : undefined}>
                          {segment.events.map((ev, i) => (
                            <div key={ev.id || i}
                              className={clsx(
                                "flex flex-wrap items-start gap-x-3 gap-y-1 py-1 border-b border-[rgba(255,255,255,0.02)]",
                                getEventClass(ev)
                              )}>
                              <span className="text-[10px] text-muted font-mono shrink-0 tabular-nums">
                                {format(new Date(ev.created_at || Date.now()), "h:mm:ss a")}
                              </span>
                              {ev.tool && (
                                <span className="text-[10px] font-bold text-accent font-mono shrink-0 whitespace-nowrap">
                                  [{ev.tool}]
                                </span>
                              )}
                              <span className="text-sm font-mono whitespace-pre-wrap break-words min-w-0 flex-1">
                                {ev.message}
                              </span>
                            </div>
                          ))}
                        </div>
                      </Card>
                    );
                  })}
                </motion.div>
              )}

              {activeTab === "benchmark" && (
                <motion.div
                  key="benchmark"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="p-5">
                    <h3 className="font-head font-semibold text-text mb-4">
                      Industry Benchmark
                    </h3>
                    <SecurityBenchmark
                      score={scan.risk_score ?? 0}
                      techStack={scan.tech_stack?.technologies || []}
                    />
                  </Card>
                </motion.div>
              )}

              {activeTab === "ask-ai" && (
                <motion.div
                  key="ask-ai"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="ask-ai-panel-shell">
                    <div className="ask-ai-panel-inner">
                      <ScanAskAIChat
                        scanId={scanId!}
                        scanComplete={isComplete}
                        loadSuggested={activeTab === "ask-ai"}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === "rescan" && (
                <motion.div
                  key="rescan"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  <Card className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-head font-bold text-text">
                          Engage V{rescanCount + 2} Security Audit
                        </h3>
                        <p className="text-xs text-muted mt-1 uppercase tracking-widest">Re-test target: {scan?.target}</p>
                        {rescanCount > 0 && (
                          <p className="text-[10px] text-accent font-mono mt-1">{rescanCount} previous rescan{rescanCount !== 1 ? 's' : ''} completed</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setRescanMode("complete")}
                          className={clsx(
                            "px-4 py-2 rounded-xl border text-xs font-bold transition-all",
                            rescanMode === "complete" ? "bg-accent border-accent text-white" : "border-white/10 text-muted"
                          )}
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => setRescanMode("custom")}
                          className={clsx(
                            "px-4 py-2 rounded-xl border text-xs font-bold transition-all",
                            rescanMode === "custom" ? "bg-accent border-accent text-white" : "border-white/10 text-muted"
                          )}
                        >
                          Custom
                        </button>
                      </div>
                    </div>

                    {rescanMode === "custom" && (
                      <div className="mb-8 space-y-4">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
                            <input
                              value={rescanAttackSearch}
                              onChange={(e) => setRescanAttackSearch(e.target.value)}
                              placeholder="Search attacks, tools, categories..."
                              className="w-full bg-surface border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-text outline-none focus:border-accent"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const ids = filteredRescanAttacks.map((a: any) => a.id);
                              setSelectedRescanAttacks((prev) => Array.from(new Set([...prev, ...ids])));
                            }}
                            className="px-3 py-2.5 rounded-xl border border-white/10 text-xs text-muted hover:text-text transition-colors"
                          >
                            Select Visible
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setRescanCategoryFilter("all")}
                            className={clsx(
                              "px-2.5 py-1 rounded-full text-xs border transition-colors",
                              rescanCategoryFilter === "all" ? "border-accent/40 text-accent bg-accent/10" : "border-white/10 text-muted hover:bg-surface"
                            )}
                          >
                            All
                          </button>
                          {rescanCategories.map((cat: any) => (
                            <button
                              key={cat as string}
                              type="button"
                              onClick={() => setRescanCategoryFilter(cat as string)}
                              className={clsx(
                                "px-2.5 py-1 rounded-full text-xs border transition-colors",
                                rescanCategoryFilter === cat ? "border-accent/40 text-accent bg-accent/10" : "border-white/10 text-muted hover:bg-surface"
                              )}
                            >
                              {cat as string}
                            </button>
                          ))}
                        </div>

                        <div className="p-2 bg-surface/30 rounded-2xl border border-white/5 max-h-[400px] overflow-y-auto no-scrollbar space-y-2">
                          {filteredRescanAttacks.map((atk: any) => (
                            <button
                              key={atk.id}
                              onClick={() => setSelectedRescanAttacks(prev => 
                                prev.includes(atk.id) ? prev.filter(id => id !== atk.id) : [...prev, atk.id]
                              )}
                              className={clsx(
                                "w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between group",
                                selectedRescanAttacks.includes(atk.id) ? "border-accent/40 bg-accent/5" : "border-white/5 bg-surface/50 hover:border-white/20 hover:bg-surface"
                              )}
                            >
                              <div className="min-w-0 flex-1 pr-3">
                                <div className="flex items-center gap-3 mb-1">
                                  <p className="text-sm font-bold text-text group-hover:text-accent transition-colors">{atk.name}</p>
                                  <span className="text-[10px] uppercase tracking-wider text-dim font-mono bg-white/5 px-1.5 py-0.5 rounded">{atk.severity}</span>
                                </div>
                                <p className="text-xs text-muted mb-2 line-clamp-2">{atk.description}</p>
                                <p className="text-[10px] text-dim font-mono">{atk.category} • {atk.tool}</p>
                              </div>
                              <div className={clsx(
                                "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                                selectedRescanAttacks.includes(atk.id) ? "border-accent bg-accent" : "border-white/10 group-hover:border-white/30"
                              )}>
                                {selectedRescanAttacks.includes(atk.id) && <Shield className="w-2.5 h-2.5 text-white" fill="white" />}
                              </div>
                            </button>
                          ))}
                          {filteredRescanAttacks.length === 0 && (
                            <div className="py-12 flex flex-col items-center justify-center text-center">
                              <Search className="w-8 h-8 text-white/10 mb-3" />
                              <p className="text-sm font-bold text-text">No attacks found</p>
                              <p className="text-xs text-muted mt-1">Try adjusting your search or category filter.</p>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between px-2 pt-1">
                          <span className="text-[10px] text-dim uppercase tracking-widest font-bold bg-white/5 px-2 py-1 rounded">
                            {selectedRescanAttacks.length} Attack{selectedRescanAttacks.length !== 1 ? 's' : ''} Selected
                          </span>
                          <button onClick={() => setSelectedRescanAttacks([])} className="text-xs text-muted hover:text-danger transition-colors font-medium">Clear Selection</button>
                        </div>
                      </div>
                    )}

                    <div className="p-5 bg-accent/5 border border-accent/10 rounded-2xl mb-8 flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5 text-accent" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-text">Subsequent Audit Policy</p>
                        <p className="text-xs text-muted leading-relaxed mt-1">This will initiate a Version 2 scan. Previous findings will be retained for comparison. No password is required for subsequent audits in this active session.</p>
                      </div>
                    </div>

                    <button
                      onClick={handleRescan}
                      disabled={rescanLoading || (rescanMode === "custom" && selectedRescanAttacks.length === 0)}
                      className={clsx(
                        "w-full h-14 rounded-2xl flex items-center justify-center gap-3 font-bold text-sm transition-all",
                        rescanLoading ? "bg-surface text-dim cursor-wait" : "bg-accent text-white hover:bg-accent/90 active:scale-[0.98] shadow-lg shadow-accent/20",
                        rescanMode === "custom" && selectedRescanAttacks.length === 0 && !rescanLoading ? "opacity-50 cursor-not-allowed" : ""
                      )}
                    >
                      {rescanLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Layers className="w-5 h-5" />
                      )}
                      {rescanLoading ? "Initializing V" + (rescanCount + 2) + " Node..." : `Deploy V${rescanCount + 2} Security Engine →`}
                    </button>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

          </motion.div>
        )}
      </main>
    </div>
  );
}
