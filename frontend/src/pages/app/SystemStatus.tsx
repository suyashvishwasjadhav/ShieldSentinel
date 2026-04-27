import { useState, useEffect } from "react";
import { CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { Navbar } from "../../components/post_login/Navbar";
import { Card } from "../../components/ui/Card";
import { api } from "../../lib/api";
import { clsx } from "clsx";
import toast from "react-hot-toast";
import { Zap, Power, ShieldAlert } from "lucide-react";

interface ServiceStatus {
  name: string;
  status: "up" | "down" | "checking";
  latency?: number;
  version?: string;
  description: string;
}

export default function SystemStatus() {
  const [services, setServices] = useState<ServiceStatus[]>([
    { name: "API Server", status: "checking", description: "FastAPI backend" },
    { name: "Database", status: "checking", description: "PostgreSQL 15" },
    { name: "Redis Queue", status: "checking", description: "Task persistence" },
    { name: "Security Engine", status: "checking", description: "Celery Workers" },
    { name: "ZAP Scanner", status: "checking", description: "OWASP ZAP" },
  ]);

  const [passcode, setPasscode] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const checkHealth = async () => {
    setServices((prev) => prev.map((s) => ({ ...s, status: "checking" })));

    try {
      const start = Date.now();
      const { data: healthData } = await api.get("/health");
      const latency = Date.now() - start;
      setServices((prev) =>
        prev.map((s) =>
          s.name === "API Server" ? { ...s, status: "up", latency, version: healthData.version } : s,
        ),
      );
    } catch {
      setServices((prev) => prev.map((s) => (s.name === "API Server" ? { ...s, status: "down" } : s)));
    }

    try {
      const { data } = await api.get("/health/services");
      setServices((prev) =>
        prev.map((s) => {
          if (s.name === "Database") return { ...s, status: data.database ? "up" : "down" };
          if (s.name === "Redis Queue") return { ...s, status: data.redis ? "up" : "down" };
          if (s.name === "Security Engine") return { ...s, status: data.workers ? "up" : "down" };
          if (s.name === "ZAP Scanner") return { ...s, status: data.zap ? "up" : "down" };
          return s;
        }),
      );
    } catch {
      setServices((prev) => prev.map((s) => (s.status === "checking" ? { ...s, status: "down" } : s)));
    }
  };

  const handleWorkerAction = async (action: "warmup" | "shutdown") => {
    if (!passcode) {
      toast.error("Please enter the system passcode");
      return;
    }
    setActionLoading(true);
    try {
      await api.post(`/health/worker/${action}`, { passcode });
      toast.success(
        action === "warmup"
          ? "Worker warmup signal sent — waiting for status update..."
          : "Worker shutdown command broadcasted",
      );
      // Wait a few seconds for the worker to respond/quit before refreshing
      setTimeout(checkHealth, 5000);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const allUp = services.every((s) => s.status === "up");
  const anyDown = services.some((s) => s.status === "down");

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <main className="pt-24 pb-16 max-w-2xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-head font-bold text-text">System Status</h1>
            <p className={clsx("text-sm mt-1 font-medium", allUp ? "text-success" : anyDown ? "text-danger" : "text-muted")}>
              {allUp ? "All systems operational" : anyDown ? "Some services degraded" : "Checking services..."}
            </p>
          </div>
          <button
            onClick={checkHealth}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-card border border-[rgba(255,255,255,0.08)] text-sm text-muted hover:text-text transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        <Card>
          {services.map((svc) => (
            <div key={svc.name} className="flex items-center justify-between px-5 py-4 border-b border-[rgba(255,255,255,0.04)] last:border-0">
              <div className="flex items-center gap-3">
                {svc.status === "checking" ? (
                  <div className="w-4 h-4 border-2 border-muted border-t-transparent rounded-full animate-spin" />
                ) : svc.status === "up" ? (
                  <CheckCircle className="w-4 h-4 text-success" />
                ) : (
                  <XCircle className="w-4 h-4 text-danger" />
                )}
                <div>
                  <p className="text-sm font-medium text-text">{svc.name}</p>
                  <p className="text-xs text-muted">{svc.description}</p>
                </div>
              </div>
              <div className="text-right">
                <span
                  className={clsx(
                    "text-xs px-2 py-0.5 rounded-full font-mono",
                    svc.status === "up"
                      ? "bg-success/10 text-success"
                      : svc.status === "down"
                        ? "bg-danger/10 text-danger"
                        : "bg-surface text-muted",
                  )}
                >
                  {svc.status === "checking" ? "checking" : svc.status}
                </span>
                {svc.latency && <p className="text-[10px] text-dim mt-0.5">{svc.latency}ms</p>}
              </div>
            </div>
          ))}
        </Card>

        <Card className="mt-8 p-6 border-accent/20 bg-accent/5 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <ShieldAlert className="w-12 h-12" />
          </div>
          <h3 className="text-sm font-head font-bold uppercase tracking-wider text-text mb-4">Worker Lifecycle Control</h3>
          <p className="text-xs text-muted mb-6 leading-relaxed">
            Manage your high-performance security workers. Use <strong>Warm Up</strong> to prepare for scans and <strong>Power Down</strong> to stop billing immediately after use.
          </p>

          <div className="space-y-4">
            <div className="relative">
              <input
                type="password"
                placeholder="Enter System Passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full bg-surface border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent/50 transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleWorkerAction("warmup")}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-accent text-white text-xs font-bold uppercase tracking-widest hover:bg-accent/90 disabled:opacity-50 transition-all active:scale-95"
              >
                <Zap className={clsx("w-3.5 h-3.5", actionLoading && "animate-pulse")} />
                Warm Up Engine
              </button>
              <button
                onClick={() => handleWorkerAction("shutdown")}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs font-bold uppercase tracking-widest hover:bg-danger/20 disabled:opacity-50 transition-all active:scale-95"
              >
                <Power className={clsx("w-3.5 h-3.5", actionLoading && "animate-pulse")} />
                Power Down
              </button>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
