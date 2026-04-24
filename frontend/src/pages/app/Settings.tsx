import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Copy,
  Key,
  Layout,
  Plus,
  Shield,
  ToggleLeft,
  ToggleRight,
  Trash2,
  User,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import { clsx } from "clsx";

import { Navbar } from "../../components/post_login/Navbar";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { api } from "../../lib/api";
import { SafeAvatar } from "../../components/shared/SafeAvatar";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "schedules", label: "Schedules", icon: Calendar },
  { id: "templates", label: "Templates", icon: Layout },
  { id: "api-keys", label: "API Keys", icon: Key },
  { id: "security", label: "Security", icon: Shield },
] as const;

const FREQ_LABELS: Record<string, string> = {
  hourly: "Every hour",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

const DOW_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function ProfileTab() {
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/settings/profile")
      .then((r) => {
        setProfile(r.data);
        setName(r.data.full_name || "");
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/settings/profile", { full_name: name });
      toast.success("Profile updated");
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div className="flex items-center gap-4">
        <SafeAvatar
          src={profile.avatar_url}
          alt={profile.full_name}
          name={profile.full_name}
          sizeClassName="w-16 h-16"
          imgClassName="ring-2 ring-accent/30"
          iconClassName="w-8 h-8 text-accent"
        />
        <div>
          <p className="text-lg font-head font-bold text-text">{profile.full_name}</p>
          <p className="text-sm text-muted">{profile.email}</p>
          <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20 capitalize font-mono">
            {profile.plan} plan
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          ["Total Scans", profile.stats.total_scans, "#6366f1"],
          ["Vulnerabilities Found", profile.stats.total_findings, "#ef4444"],
        ].map(([label, value, color]) => (
          <div key={label as string} className="bg-card border border-[rgba(255,255,255,0.06)] rounded-xl p-4 text-center">
            <p className="text-2xl font-head font-bold font-mono" style={{ color: color as string }}>
              {value as number}
            </p>
            <p className="text-xs text-muted mt-0.5">{label as string}</p>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Display name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-card border border-[rgba(255,255,255,0.08)] rounded-xl px-4 py-2.5 text-sm text-text outline-none focus:border-accent"
        />
      </div>

      <Button variant="primary" loading={saving} onClick={save}>
        Save changes
      </Button>
    </div>
  );
}

function SchedulesTab() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    target: "",
    scan_type: "url",
    intensity: "standard",
    frequency: "weekly",
    day_of_week: 0,
    hour_utc: 2,
    notify_email: true,
    notify_on_new: true,
  });

  const load = () => {
    api
      .get("/settings/schedules")
      .then((r) => setSchedules(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    if (!form.name || !form.target) {
      toast.error("Name and target required");
      return;
    }
    try {
      await api.post("/settings/schedules", form);
      toast.success("Schedule created!");
      setShowForm(false);
      setForm({
        name: "",
        target: "",
        scan_type: "url",
        intensity: "standard",
        frequency: "weekly",
        day_of_week: 0,
        hour_utc: 2,
        notify_email: true,
        notify_on_new: true,
      });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to create schedule");
    }
  };

  const toggle = async (id: string) => {
    try {
      const { data } = await api.patch(`/settings/schedules/${id}/toggle`);
      setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, is_active: data.is_active } : s)));
    } catch {
      toast.error("Toggle failed");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this schedule?")) return;
    try {
      await api.delete(`/settings/schedules/${id}`);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
      toast.success("Schedule deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-head font-semibold text-text">Scheduled Scans</h3>
          <p className="text-xs text-muted mt-0.5">Automatically scan targets on a schedule</p>
        </div>
        <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm((v) => !v)}>
          New Schedule
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="bg-card border border-accent/30 rounded-2xl p-5 space-y-4">
              <h4 className="font-head font-semibold text-text text-sm">New Scheduled Scan</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-muted mb-1.5">Schedule name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Weekly production scan"
                    className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1.5">Target URL</label>
                  <input
                    value={form.target}
                    onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                    placeholder="https://example.com"
                    className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1.5">Intensity</label>
                  <select
                    value={form.intensity}
                    onChange={(e) => setForm((f) => ({ ...f, intensity: e.target.value }))}
                    className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                  >
                    <option value="quick">Quick</option>
                    <option value="standard">Standard</option>
                    <option value="deep">Deep</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-muted mb-1.5">Frequency</label>
                  <select
                    value={form.frequency}
                    onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                    className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                  >
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                {form.frequency === "weekly" && (
                  <div>
                    <label className="block text-xs text-muted mb-1.5">Day of week</label>
                    <select
                      value={form.day_of_week}
                      onChange={(e) => setForm((f) => ({ ...f, day_of_week: parseInt(e.target.value, 10) }))}
                      className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                    >
                      {DOW_LABELS.map((d, i) => (
                        <option key={i} value={i}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs text-muted mb-1.5">Run at (UTC hour)</label>
                  <select
                    value={form.hour_utc}
                    onChange={(e) => setForm((f) => ({ ...f, hour_utc: parseInt(e.target.value, 10) }))}
                    className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                  >
                    {Array.from({ length: 24 }, (_, i) => i).map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, "0")}:00 UTC
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="notify_email"
                  checked={form.notify_email}
                  onChange={(e) => setForm((f) => ({ ...f, notify_email: e.target.checked }))}
                  className="accent-accent"
                />
                <label htmlFor="notify_email" className="text-sm text-muted">
                  Email me when scan completes
                </label>
              </div>

              <div className="flex gap-3">
                <Button variant="primary" size="sm" onClick={create}>
                  Create Schedule
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex items-center justify-center h-24">
          <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : schedules.length === 0 ? (
        <div className="text-center py-12 border border-[rgba(255,255,255,0.06)] rounded-2xl">
          <Calendar className="w-10 h-10 text-dim mx-auto mb-2" />
          <p className="text-sm text-muted">No schedules yet</p>
          <p className="text-xs text-dim mt-1">Create one to auto-scan on a schedule</p>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map((s) => (
            <div key={s.id} className="flex items-start justify-between p-4 bg-card border border-[rgba(255,255,255,0.06)] rounded-2xl">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-text">{s.name}</p>
                  <span
                    className={clsx(
                      "text-xs px-1.5 py-0.5 rounded-full font-mono",
                      s.is_active ? "bg-success/10 text-success" : "bg-dim/10 text-dim",
                    )}
                  >
                    {s.is_active ? "active" : "paused"}
                  </span>
                </div>
                <p className="text-xs font-mono text-muted truncate mb-1">{s.target}</p>
                <div className="flex items-center gap-3 text-xs text-dim">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {FREQ_LABELS[s.frequency]}
                    {s.frequency === "weekly" && s.day_of_week != null && ` — ${DOW_LABELS[s.day_of_week]}`}
                  </span>
                  {s.next_run_at && (
                    <span>Next: {formatDistanceToNow(new Date(s.next_run_at), { addSuffix: true })}</span>
                  )}
                  <span className="capitalize">{s.intensity}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                <button onClick={() => toggle(s.id)} className="text-muted hover:text-accent transition-colors" title={s.is_active ? "Pause" : "Resume"}>
                  {s.is_active ? <ToggleRight className="w-5 h-5 text-accent" /> : <ToggleLeft className="w-5 h-5" />}
                </button>
                <button onClick={() => remove(s.id)} className="text-dim hover:text-danger transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TemplatesTab() {
  const [templates, setTemplates] = useState<{ builtin: any[]; custom: any[] }>({
    builtin: [],
    custom: [],
  });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    scan_type: "url",
    intensity: "standard",
  });

  useEffect(() => {
    api
      .get("/settings/templates")
      .then((r) => setTemplates(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const useTemplate = (tmpl: any) => {
    const params = new URLSearchParams({
      type: tmpl.scan_type,
      intensity: tmpl.intensity,
    });
    window.location.href = `/scan/new?${params.toString()}`;
  };

  const createCustom = async () => {
    if (!form.name) {
      toast.error("Name required");
      return;
    }
    try {
      const { data } = await api.post("/settings/templates", form);
      setTemplates((prev) => ({ ...prev, custom: [data, ...prev.custom] }));
      setShowForm(false);
      setForm({
        name: "",
        description: "",
        scan_type: "url",
        intensity: "standard",
      });
      toast.success("Template created");
    } catch {
      toast.error("Create failed");
    }
  };

  const removeTemplate = async (id: string) => {
    if (!confirm("Delete template?")) return;
    try {
      await api.delete(`/settings/templates/${id}`);
      setTemplates((prev) => ({
        ...prev,
        custom: prev.custom.filter((t) => t.id !== id),
      }));
      toast.success("Deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  const TYPE_COLORS: Record<string, string> = {
    url: "text-blue-400 bg-blue-500/10",
    zip: "text-green-400 bg-green-500/10",
    github: "text-purple-400 bg-purple-500/10",
  };

  const INT_COLORS: Record<string, string> = {
    quick: "text-green-400",
    standard: "text-blue-400",
    deep: "text-orange-400",
    aggressive: "text-red-400",
  };

  const TemplateCard = ({ tmpl, showDelete }: { tmpl: any; showDelete: boolean }) => (
    <div className="bg-card border border-[rgba(255,255,255,0.06)] rounded-2xl p-4 flex flex-col h-full">
      <div className="flex items-start justify-between mb-2">
        <div className="flex gap-1.5">
          <span className={clsx("text-xs px-2 py-0.5 rounded-full font-mono", TYPE_COLORS[tmpl.scan_type] || "text-muted bg-surface")}>
            {tmpl.scan_type.toUpperCase()}
          </span>
          <span className={clsx("text-xs capitalize font-medium", INT_COLORS[tmpl.intensity] || "text-muted")}>{tmpl.intensity}</span>
        </div>
        {tmpl.is_builtin && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent/10 text-accent">built-in</span>}
      </div>
      <h4 className="font-head font-semibold text-text text-sm mb-1">{tmpl.name}</h4>
      <p className="text-xs text-muted leading-relaxed flex-1 mb-3">{tmpl.description || "No description"}</p>
      <div className="flex gap-2">
        <button onClick={() => useTemplate(tmpl)} className="flex-1 py-1.5 text-xs bg-accent/10 border border-accent/30 text-accent rounded-lg hover:bg-accent/20 transition-colors">
          Use template
        </button>
        {showDelete && (
          <button onClick={() => removeTemplate(tmpl.id)} className="p-1.5 text-dim hover:text-danger transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-24">
        <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-head font-semibold text-text mb-3">Built-in Templates</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {templates.builtin.map((tmpl) => (
            <TemplateCard key={tmpl.id} tmpl={tmpl} showDelete={false} />
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-head font-semibold text-text">Custom Templates</h3>
          <Button variant="secondary" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm((v) => !v)}>
            New template
          </Button>
        </div>

        <AnimatePresence>
          {showForm && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-4">
              <div className="bg-card border border-accent/30 rounded-2xl p-4 space-y-3">
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Template name"
                  className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                />
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Description (optional)"
                  className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
                />
                <div className="flex gap-3">
                  <select
                    value={form.scan_type}
                    onChange={(e) => setForm((f) => ({ ...f, scan_type: e.target.value }))}
                    className="flex-1 bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none"
                  >
                    <option value="url">URL</option>
                    <option value="zip">ZIP</option>
                    <option value="github">GitHub</option>
                  </select>
                  <select
                    value={form.intensity}
                    onChange={(e) => setForm((f) => ({ ...f, intensity: e.target.value }))}
                    className="flex-1 bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none"
                  >
                    <option value="quick">Quick</option>
                    <option value="standard">Standard</option>
                    <option value="deep">Deep</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" size="sm" onClick={createCustom}>
                    Save
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {templates.custom.length === 0 && !showForm ? (
          <div className="text-center py-8 border border-[rgba(255,255,255,0.06)] rounded-2xl">
            <Layout className="w-8 h-8 text-dim mx-auto mb-2" />
            <p className="text-sm text-muted">No custom templates yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {templates.custom.map((tmpl) => (
              <TemplateCard key={tmpl.id} tmpl={tmpl} showDelete />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function APIKeysTab() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newKey, setNewKey] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: "",
    expires_days: "",
  });

  const load = () => {
    api
      .get("/settings/api-keys")
      .then((r) => setKeys(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    if (!form.name) {
      toast.error("Name required");
      return;
    }
    try {
      const { data } = await api.post("/settings/api-keys", {
        name: form.name,
        scopes: ["scan:read", "scan:write"],
        expires_days: form.expires_days ? parseInt(form.expires_days, 10) : null,
      });
      setNewKey(data);
      setShowForm(false);
      setForm({ name: "", expires_days: "" });
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to create key");
    }
  };

  const revoke = async (id: string) => {
    if (!confirm("Revoke this API key?")) return;
    try {
      await api.delete(`/settings/api-keys/${id}`);
      setKeys((prev) => prev.filter((k) => k.id !== id));
      toast.success("Key revoked");
    } catch {
      toast.error("Revoke failed");
    }
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("API key copied!");
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-head font-semibold text-text">API Keys</h3>
          <p className="text-xs text-muted mt-0.5">Use API keys to access ShieldSentinel programmatically</p>
        </div>
        <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowForm((v) => !v)}>
          New key
        </Button>
      </div>

      <AnimatePresence>
        {newKey?.raw_key && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-success/5 border border-success/30 rounded-xl p-4">
            <p className="text-sm font-medium text-success mb-1">API key created — copy it now!</p>
            <p className="text-xs text-muted mb-3">This key will never be shown again.</p>
            <div className="flex items-center gap-2 bg-[#0a0a0a] rounded-lg px-3 py-2 border border-[rgba(255,255,255,0.06)]">
              <code className="flex-1 text-xs font-mono text-green-400 break-all">{newKey.raw_key}</code>
              <button onClick={() => copyKey(newKey.raw_key)} className="text-dim hover:text-text flex-shrink-0 ml-2">
                {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <button onClick={() => setNewKey(null)} className="text-xs text-muted mt-2 hover:text-text">
              I've saved the key — dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="bg-card border border-accent/30 rounded-xl p-4 space-y-3">
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Key name (e.g. CI/CD Pipeline)"
                className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none focus:border-accent"
              />
              <select
                value={form.expires_days}
                onChange={(e) => setForm((f) => ({ ...f, expires_days: e.target.value }))}
                className="w-full bg-surface border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2 text-sm text-text outline-none"
              >
                <option value="">Never expires</option>
                <option value="30">30 days</option>
                <option value="90">90 days</option>
                <option value="365">1 year</option>
              </select>
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={create}>
                  Create Key
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="flex items-center justify-center h-24">
          <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      ) : keys.length === 0 ? (
        <div className="text-center py-10 border border-[rgba(255,255,255,0.06)] rounded-2xl">
          <Key className="w-10 h-10 text-dim mx-auto mb-2" />
          <p className="text-sm text-muted">No API keys yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {keys.map((k) => (
            <div key={k.id} className="flex items-start justify-between p-4 bg-card border border-[rgba(255,255,255,0.06)] rounded-xl">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text mb-1">{k.name}</p>
                <p className="text-xs font-mono text-muted mb-2">{k.key_preview}</p>
                <div className="flex items-center gap-3 text-xs text-dim">
                  {k.last_used_at ? (
                    <span>Last used: {formatDistanceToNow(new Date(k.last_used_at), { addSuffix: true })}</span>
                  ) : (
                    <span>Never used</span>
                  )}
                  {k.expires_at && (
                    <span className={new Date(k.expires_at) < new Date() ? "text-danger" : "text-dim"}>
                      Expires: {format(new Date(k.expires_at), "MMM dd, yyyy")}
                    </span>
                  )}
                  <span>{k.request_count} requests</span>
                </div>
              </div>
              <button onClick={() => revoke(k.id)} className="text-dim hover:text-danger transition-colors ml-4" title="Revoke key">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="bg-surface/50 rounded-xl p-4 border border-[rgba(255,255,255,0.06)]">
        <p className="text-xs text-muted leading-relaxed">
          Use your API key in the Authorization header:{" "}
          <code className="font-mono text-accent">Authorization: Bearer ss_your_key_here</code>
          <br />
          API docs:{" "}
          <a
            href="http://localhost:8000/api/v1/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:underline"
          >
            localhost:8000/api/v1/docs
          </a>
        </p>
      </div>
    </div>
  );
}

function SecurityTab() {
  useEffect(() => {
    api.get("/auth/me").catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h3 className="font-head font-semibold text-text mb-1">Security Settings</h3>
        <p className="text-xs text-muted">Manage your account security</p>
      </div>

      <div className="bg-card border border-[rgba(255,255,255,0.06)] rounded-xl p-4">
        <p className="text-sm font-medium text-text mb-1">Authentication method</p>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-white/10 rounded-full flex items-center justify-center">
            <Shield className="w-3.5 h-3.5 text-accent" />
          </div>
          <p className="text-sm text-muted">Google OAuth 2.0</p>
          <span className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success">Connected</span>
        </div>
      </div>

      <div className="border border-danger/30 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-danger" />
          <p className="text-sm font-medium text-danger">Danger Zone</p>
        </div>
        <p className="text-xs text-muted mb-3 leading-relaxed">
          Deleting your account permanently removes all scans, findings, and data. This cannot be undone.
        </p>
        <Button variant="outline" size="sm" onClick={() => toast.error("Contact support to delete account")} className="border-danger/40 text-danger hover:bg-danger/10">
          Delete account
        </Button>
      </div>
    </div>
  );
}

export default function Settings() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const defaultTab = TABS.some((t) => t.id === initialTab) ? (initialTab as any) : "profile";
  const [activeTab, setActiveTab] = useState<string>(defaultTab);

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <main className="pt-20 pb-16 max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="pt-4 mb-6">
          <h1 className="text-2xl font-head font-bold text-text">Settings</h1>
          <p className="text-muted text-sm mt-0.5">Manage your account, schedules, and API access</p>
        </motion.div>

        <div className="flex flex-col md:flex-row gap-6">
          <div className="md:w-52 flex-shrink-0">
            <nav className="space-y-1">
              {TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={clsx(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors text-left",
                    activeTab === id
                      ? "bg-accent/10 text-accent border border-accent/30"
                      : "text-muted hover:text-text hover:bg-card",
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex-1 min-w-0">
            <Card className="p-6">
              <AnimatePresence mode="wait">
                <motion.div key={activeTab} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.2 }}>
                  {activeTab === "profile" && <ProfileTab />}
                  {activeTab === "schedules" && <SchedulesTab />}
                  {activeTab === "templates" && <TemplatesTab />}
                  {activeTab === "api-keys" && <APIKeysTab />}
                  {activeTab === "security" && <SecurityTab />}
                </motion.div>
              </AnimatePresence>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
