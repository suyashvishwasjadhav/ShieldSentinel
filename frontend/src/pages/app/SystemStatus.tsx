import { useState, useEffect } from "react";
import { CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { Navbar } from "../../components/post_login/Navbar";
import { Card } from "../../components/ui/Card";
import { api } from "../../lib/api";
import { clsx } from "clsx";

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
    { name: "Queue", status: "checking", description: "Redis + Celery" },
    { name: "ZAP Scanner", status: "checking", description: "OWASP ZAP" },
  ]);

  const checkHealth = async () => {
    setServices((prev) => prev.map((s) => ({ ...s, status: "checking" })));

    try {
      const start = Date.now();
      const { data } = await api.get("/health");
      const latency = Date.now() - start;
      setServices((prev) =>
        prev.map((s) => (s.name === "API Server" ? { ...s, status: "up", latency, version: data.version } : s)),
      );
    } catch {
      setServices((prev) => prev.map((s) => (s.name === "API Server" ? { ...s, status: "down" } : s)));
    }

    try {
      const { data } = await api.get("/health/services");
      if (data.database) {
        setServices((prev) => prev.map((s) => (s.name === "Database" ? { ...s, status: "up" } : s)));
      }
      if (data.redis || data.workers) {
        setServices((prev) => prev.map((s) => (s.name === "Queue" ? { ...s, status: "up" } : s)));
      }
      if (data.zap) {
        setServices((prev) => prev.map((s) => (s.name === "ZAP Scanner" ? { ...s, status: "up" } : s)));
      }
    } catch {
      setServices((prev) => prev.map((s) => (s.status === "checking" ? { ...s, status: "down" } : s)));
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
      </main>
    </div>
  );
}
