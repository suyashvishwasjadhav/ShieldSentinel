import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Globe, Github, Zap, Target,
  Microscope, Shield, Upload, CheckCircle,
  AlertCircle, ArrowLeft, X, DollarSign,
  Flame, Layout, Search, Sparkles,
} from "lucide-react";
import { Navbar } from "../../components/post_login/Navbar";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { api } from "../../lib/api";
import toast from "react-hot-toast";
import { clsx } from "clsx";

type TabType = "url" | "zip" | "github";
type ScanMode = "custom" | "complete";

type AttackDefinition = {
  id: string;
  name: string;
  category: string;
  severity: string;
  tool: string;
  description: string;
};

const MODE_OPTIONS = [
  {
    id: "custom" as ScanMode,
    label: "Custom Scan",
    subtitle: "Pick exact attacks to run",
    icon: Target,
  },
  {
    id: "complete" as ScanMode,
    label: "Complete Scan",
    subtitle: "Run full offensive coverage",
    icon: Sparkles,
  },
];

const TABS = [
  {
    id: "url" as TabType, label: "🌐 Scan URL",
    subtitle: "Test a live website"
  },
  {
    id: "zip" as TabType, label: "📁 Upload ZIP",
    subtitle: "Analyse source code"
  },
  {
    id: "github" as TabType, label: "🐙 GitHub Repo",
    subtitle: "Import and analyse"
  },
];

function validateUrl(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith("http://") &&
    !trimmed.startsWith("https://")) {
    return "URL must start with http:// or https://";
  }
  const blocked = [
    /^https?:\/\/localhost/i,
    /^https?:\/\/127\./,
    /^https?:\/\/192\.168\./,
    /^https?:\/\/10\./,
    /^https?:\/\/172\.(1[6-9]|2\d|3[01])\./,
  ];
  if (blocked.some(p => p.test(trimmed))) {
    return "Private/local addresses are not allowed";
  }
  if (trimmed.endsWith(".git") || trimmed.toLowerCase().includes("github.com/")) {
    return "GitHub URLs are not allowed here. Please use the 'GitHub Repo' tab.";
  }
  return null;
}

function validateGitHub(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed.includes("github.com")) {
    return "Only GitHub repositories are supported";
  }
  return null;
}

export default function ScanNew() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDemoMode = searchParams.get("demo") === "true";
  const fileRef = useRef<HTMLInputElement>(null);
  const demoToastShownRef = useRef(false);

  const [tab, setTab] = useState<TabType>("url");
  const [scanMode, setScanMode] = useState<ScanMode>("complete");
  const [confirmed, setConfirmed] = useState(false);
  const [assetValue, setAssetValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [attackCatalog, setAttackCatalog] =
    useState<Record<TabType, AttackDefinition[]>>({
      url: [],
      zip: [],
      github: [],
    });
  const [selectedAttacks, setSelectedAttacks] =
    useState<Record<TabType, string[]>>({
      url: [],
      zip: [],
      github: [],
    });
  const [attackSearch, setAttackSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [scanPassword, setScanPassword] = useState("");

  // URL tab state
  const [url, setUrl] = useState("");
  const urlError = validateUrl(url);

  // ZIP tab state
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [zipError, setZipError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // GitHub tab state
  const [repoUrl, setRepoUrl] = useState("");
  const repoError = validateGitHub(repoUrl);

  useEffect(() => {
    const type = searchParams.get("type");
    const prefillUrl = searchParams.get("url");

    if (type && ["url", "zip", "github"].includes(type)) {
      setTab(type as TabType);
    }
    if (prefillUrl) {
      setUrl(prefillUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    api.get("/scans/attack-catalog")
      .then((res) => {
        if (!mounted) return;
        const catalog = res.data?.catalog || {};
        setAttackCatalog({
          url: catalog.url || [],
          zip: catalog.zip || [],
          github: catalog.github || [],
        });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (isDemoMode) {
      setTab("url");
      setUrl("http://testphp.vulnweb.com");
      setScanMode("complete");
      setConfirmed(true);
      if (!demoToastShownRef.current) {
        toast.success("Demo target loaded — confirm and start scan");
        demoToastShownRef.current = true;
      }
    } else {
      demoToastShownRef.current = false;
    }
  }, [isDemoMode]);

  // ── File handling ─────────────────────────────────
  const handleFile = (file: File) => {
    setZipError("");
    if (!file.name.endsWith(".zip")) {
      setZipError("Only .zip files are accepted");
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setZipError("File too large — maximum 100MB");
      return;
    }
    setZipFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const canSubmit = () => {
    if (!confirmed) return false;
    if (!scanPassword) return false;
    if (scanMode === "custom" && selectedAttacks[tab].length === 0) return false;
    if (tab === "url") return !!url && !urlError;
    if (tab === "zip") return !!zipFile && !zipError;
    if (tab === "github") return !!repoUrl && !repoError;
    return false;
  };

  const attacksForTab = attackCatalog[tab] || [];
  const filteredAttacks = attacksForTab.filter((attack) => {
    const q = attackSearch.trim().toLowerCase();
    const searchMatch = !q ||
      attack.name.toLowerCase().includes(q) ||
      attack.description.toLowerCase().includes(q) ||
      attack.tool.toLowerCase().includes(q);
    const categoryMatch = categoryFilter === "all" || attack.category === categoryFilter;
    return searchMatch && categoryMatch;
  });
  const categories = Array.from(new Set(attacksForTab.map((a) => a.category)));

  const toggleAttack = (attackId: string) => {
    setSelectedAttacks((prev) => {
      const current = prev[tab];
      const exists = current.includes(attackId);
      return {
        ...prev,
        [tab]: exists ? current.filter((id) => id !== attackId) : [...current, attackId],
      };
    });
  };

  const handleSubmit = async () => {
    if (!canSubmit()) return;

    const warnMsg = scanMode === "complete"
      ? "⚠️ WARNING: Complete scan runs the full attack chain and can take longer. Continue?"
      : "Initiate custom attack scan on this target?";

    if (!window.confirm(warnMsg)) return;

    setLoading(true);
    const av = assetValue ? parseInt(assetValue, 10) : null;

    try {
      let resp;

      if (tab === "url") {
        resp = await api.post("/scans/url", {
          target_url: url.trim(),
          intensity: "standard",
          scan_mode: scanMode,
          selected_attacks: scanMode === "custom" ? selectedAttacks.url : [],
          ownership_confirmed: true,
          estimated_asset_value: isNaN(av as any) ? null : av,
          scan_password: scanPassword,
        });

      } else if (tab === "zip") {
        const form = new FormData();
        form.append("file", zipFile!);
        form.append("ownership_confirmed", "true");
        form.append("scan_mode", scanMode);
        form.append("selected_attacks", JSON.stringify(
          scanMode === "custom" ? selectedAttacks.zip : []
        ));
        if (av !== null && !isNaN(av)) {
          form.append("estimated_asset_value", av.toString());
        }
        form.append("scan_password", scanPassword);
        resp = await api.post("/scans/zip", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });

      } else {
        resp = await api.post("/scans/github", {
          repo_url: repoUrl.trim(),
          scan_mode: scanMode,
          selected_attacks: scanMode === "custom" ? selectedAttacks.github : [],
          ownership_confirmed: true,
          estimated_asset_value: isNaN(av as any) ? null : av,
          scan_password: scanPassword,
        });
      }

      const { scan_id, scan_type, ide_session_id } = resp.data;
      toast.success(resp.data.message || "ShieldSentinel Node Active!");

      if (scan_type === "github") {
        navigate(`/ide/${ide_session_id || scan_id}`);
      } else {
        navigate(`/scan/${scan_id}`);
      }

    } catch (err: any) {
      console.error("Scan submission failure:", err);
      const data = err.response?.data;
      const msg = data?.detail || data?.message || "Engine failure: Connection refused";

      toast.error(Array.isArray(msg)
        ? msg[0]?.msg || "Validation error"
        : msg, { duration: 5000 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />

      <main className="pt-24 pb-16 max-w-2xl
                       mx-auto px-4">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-1.5 text-sm
                       text-muted hover:text-text
                       transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to dashboard
          </button>
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-2xl font-head font-bold text-text">
              New Security Audit
            </h1>
            <Link
              to="/settings?tab=templates"
              className="text-xs text-accent hover:underline flex items-center gap-1"
            >
              <Layout className="w-3.5 h-3.5" />
              Scan Templates
            </Link>
          </div>
          <p className="text-muted text-sm mt-1">
            Configure your target and intensity for a comprehensive intelligence report.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            {/* ── Tab switcher ──────────────────── */}
            <div className="flex border-b
                            border-[rgba(255,255,255,0.06)]">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => {
                    setTab(t.id);
                    setConfirmed(false);
                  }}
                  className={clsx(
                    "flex-1 py-4 px-3 text-center",
                    "text-sm transition-colors relative",
                    "focus:outline-none",
                    tab === t.id
                      ? "text-text"
                      : "text-muted hover:text-text",
                  )}
                >
                  <span className="block text-sm
                                   font-medium">
                    {t.label}
                  </span>
                  <span className="hidden sm:block text-xs
                                   text-dim mt-0.5">
                    {t.subtitle}
                  </span>
                  {tab === t.id && (
                    <motion.div
                      layoutId="tab-indicator"
                      className="absolute bottom-0 left-0
                                 right-0 h-0.5 bg-accent"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 30,
                      }}
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-6">
              {isDemoMode && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-4 p-4 bg-accent/10 border border-accent/20 rounded-2xl flex items-center gap-3 text-sm text-accent"
                >
                  <Zap className="w-5 h-5 flex-shrink-0 animate-pulse" />
                  <span><strong>Demo Mode:</strong> Pre-authorized target loaded. Proceed to deployment.</span>
                </motion.div>
              )}

              {/* ── URL tab ─────────────────────── */}
              <AnimatePresence mode="wait">
                {tab === "url" && (
                  <motion.div
                    key="url"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs
                                        text-muted uppercase
                                        tracking-wider mb-2">
                        Target Endpoint
                      </label>
                      <div className="relative">
                        <Globe className="absolute left-3
                                          top-1/2 -translate-y-1/2
                                          w-4 h-4 text-dim" />
                        <input
                          type="url"
                          value={url}
                          onChange={e => setUrl(e.target.value)}
                          placeholder="https://example.com"
                          className={clsx(
                            "w-full bg-surface border rounded-xl",
                            "pl-10 pr-4 py-3 text-sm text-text",
                            "placeholder-dim outline-none font-mono",
                            "transition-all",
                            url && urlError
                              ? "border-danger/50 focus:border-danger ring-danger/10"
                              : url && !urlError
                                ? "border-success/50 focus:border-success ring-success/10"
                                : "border-white/10 focus:border-accent ring-accent/10",
                          )}
                        />
                      </div>
                      <AnimatePresence>
                        {url && urlError && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="flex items-center gap-1.5
                                       text-danger text-xs mt-2"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            {urlError}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}

                {/* ── ZIP tab ─────────────────────── */}
                {tab === "zip" && (
                  <motion.div
                    key="zip"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".zip"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleFile(f);
                      }}
                    />

                    {!zipFile ? (
                      <div
                        onDrop={handleDrop}
                        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onClick={() => fileRef.current?.click()}
                        className={clsx(
                          "border-2 border-dashed rounded-xl",
                          "p-10 text-center cursor-pointer",
                          "transition-all",
                          isDragging
                            ? "border-accent bg-accent/5"
                            : "border-white/10 hover:border-accent/40 bg-surface/50",
                        )}
                      >
                        <Upload className={clsx(
                          "w-10 h-10 mx-auto mb-3",
                          isDragging ? "text-accent" : "text-dim",
                        )} />
                        <p className="text-sm font-medium">Drop Archive (.zip)</p>
                        <p className="text-xs text-muted mt-1">max 100MB • source code scan</p>
                      </div>
                    ) : (
                      <div className="border border-success/30 bg-success/5 rounded-xl p-4 flex items-center gap-3">
                        <CheckCircle className="w-5 h-5 text-success" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{zipFile.name}</p>
                          <p className="text-xs text-muted">{(zipFile.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                        <button onClick={() => setZipFile(null)} className="text-dim hover:text-danger p-1">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    {zipError && <p className="text-danger text-xs mt-2 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{zipError}</p>}
                  </motion.div>
                )}

                {/* ── GitHub tab ──────────────────── */}
                {tab === "github" && (
                  <motion.div
                    key="github"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs text-muted uppercase tracking-wider mb-2">Repo URL</label>
                      <div className="relative">
                        <Github className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
                        <input
                          type="url"
                          value={repoUrl}
                          onChange={e => setRepoUrl(e.target.value)}
                          placeholder="https://github.com/owner/repository"
                          className="w-full bg-surface border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-text font-mono focus:border-accent outline-none"
                        />
                      </div>
                      {repoUrl && repoError && <p className="text-danger text-xs mt-2 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{repoError}</p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-3">Scan Mode</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MODE_OPTIONS.map((mode) => {
                    const Icon = mode.icon;
                    const active = scanMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => setScanMode(mode.id)}
                        className={clsx(
                          "p-3 rounded-xl border text-left transition-all",
                          active ? "bg-accent/10 ring-1 ring-accent/30 border-accent/40" : "border-white/5 bg-surface/50 hover:bg-surface"
                        )}
                      >
                        <Icon className="w-4 h-4 mb-2 text-accent" />
                        <p className="text-sm font-semibold text-text">{mode.label}</p>
                        <p className="text-xs text-muted mt-1">{mode.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {scanMode === "custom" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs text-muted uppercase tracking-wider">Custom Attack Picker</label>
                    <span className="text-xs text-accent font-mono">
                      {selectedAttacks[tab].length} selected
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
                      <input
                        value={attackSearch}
                        onChange={(e) => setAttackSearch(e.target.value)}
                        placeholder="Search attacks, tools, categories..."
                        className="w-full bg-surface border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm text-text outline-none focus:border-accent"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const ids = filteredAttacks.map((a) => a.id);
                        setSelectedAttacks((prev) => ({ ...prev, [tab]: Array.from(new Set([...prev[tab], ...ids])) }));
                      }}
                      className="px-3 py-2.5 rounded-xl border border-white/10 text-xs text-muted hover:text-text"
                    >
                      Select Visible
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedAttacks((prev) => ({ ...prev, [tab]: [] }))}
                      className="px-3 py-2.5 rounded-xl border border-white/10 text-xs text-muted hover:text-danger"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("all")}
                      className={clsx(
                        "px-2.5 py-1 rounded-full text-xs border",
                        categoryFilter === "all" ? "border-accent/40 text-accent bg-accent/10" : "border-white/10 text-muted"
                      )}
                    >
                      All
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={clsx(
                          "px-2.5 py-1 rounded-full text-xs border",
                          categoryFilter === cat ? "border-accent/40 text-accent bg-accent/10" : "border-white/10 text-muted"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {filteredAttacks.map((attack) => {
                      const selected = selectedAttacks[tab].includes(attack.id);
                      return (
                        <button
                          key={attack.id}
                          type="button"
                          onClick={() => toggleAttack(attack.id)}
                          className={clsx(
                            "w-full text-left p-3 rounded-xl border transition-all",
                            selected ? "border-accent/40 bg-accent/10" : "border-white/10 bg-surface/40 hover:border-white/20"
                          )}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium text-text">{attack.name}</p>
                            <span className="text-[10px] uppercase tracking-wider text-dim font-mono">{attack.severity}</span>
                          </div>
                          <p className="text-xs text-muted mt-1">{attack.description}</p>
                          <p className="text-[10px] text-dim mt-1 font-mono">{attack.category} • {attack.tool}</p>
                        </button>
                      );
                    })}
                    {filteredAttacks.length === 0 && (
                      <p className="text-xs text-dim py-4 text-center">No attacks match this filter.</p>
                    )}
                  </div>
                </div>
              )}

              {/* ── Scan Password ─────── */}
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Scan Passcode (Required)</label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
                  <input
                    type="password"
                    value={scanPassword}
                    onChange={e => setScanPassword(e.target.value)}
                    placeholder="Enter scan password"
                    className="w-full bg-surface border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* ── Asset value (optional) ─────── */}
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Impact Assessment ($)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
                  <input
                    type="number"
                    value={assetValue}
                    onChange={e => setAssetValue(e.target.value)}
                    placeholder="Estimated Business Value"
                    className="w-full bg-surface border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* ── Ownership confirmation ─────── */}
              <label 
                className={clsx(
                  "flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all",
                  confirmed ? "bg-accent/5 border-accent/20 shadow-[0_4px_20px_rgba(99,102,241,0.05)]" : "border-white/5 hover:border-white/10"
                )}
              >
                <div className={clsx(
                  "w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 border-2 transition-all",
                  confirmed ? "bg-accent border-accent" : "border-white/10"
                )}>
                  {confirmed && <Shield className="w-3.5 h-3.5 text-white" fill="white" />}
                </div>
                <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="hidden" />
                <div>
                  <p className="text-sm font-bold">Authorized Engagement</p>
                  <p className="text-xs text-muted mt-1 leading-relaxed">I certify I have legal authority to conduct security testing on this target. ShieldSentinel follows a strictly professional ethical scanning protocol.</p>
                </div>
              </label>

              {/* ── Submit ────────────────────── */}
              <div className="pt-4">
                <Button
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={!canSubmit()}
                  onClick={handleSubmit}
                  className="w-full shadow-lg h-12"
                  icon={<Shield className="w-5 h-5" />}
                >
                  Deploy Security Engine →
                </Button>
                {!confirmed && (
                  <p className="text-center text-[10px] text-dim mt-3 uppercase tracking-widest">Awaiting Authorization Confirmation</p>
                )}
              </div>

            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
