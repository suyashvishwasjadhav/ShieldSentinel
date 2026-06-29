import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, CheckCircle, AlertTriangle, X, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "../../contexts/AuthContext";
import { auth } from "../../lib/auth";

interface Notification {
  id: string;
  type: "success" | "warning" | "info" | "error";
  title: string;
  message: string;
  scan_id?: string;
  created_at: Date;
  read: boolean;
}

const getStorageKey = (userId?: string) => userId ? `ss_notifications_${userId}` : "ss_notifications_guest";

function loadNotifications(userId?: string): Notification[] {
  try {
    const key = getStorageKey(userId);
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw).map((n: any) => ({
      ...n,
      created_at: new Date(n.created_at),
    }));
  } catch {
    return [];
  }
}

function saveNotifications(notifs: Notification[], userId?: string) {
  const key = getStorageKey(userId);
  localStorage.setItem(key, JSON.stringify(notifs.slice(0, 50)));
}

type NotifListener = (n: Notification) => void;
const listeners: NotifListener[] = [];

export function pushNotification(
  notif: Omit<Notification, "id" | "created_at" | "read">,
) {
  const user = auth.getUser();
  const userId = user?.id;

  const makeId = () => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  };

  const n: Notification = {
    ...notif,
    id: makeId(),
    created_at: new Date(),
    read: false,
  };
  const existing = loadNotifications(userId);
  const updated = [n, ...existing];
  saveNotifications(updated, userId);
  listeners.forEach((fn) => fn(n));
}

const ICONS = {
  success: CheckCircle,
  warning: AlertTriangle,
  error: AlertTriangle,
  info: Info,
};

const COLORS = {
  success: "text-success",
  warning: "text-warning",
  error: "text-danger",
  info: "text-accent",
};

export function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>(() => loadNotifications(user?.id));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotifs(loadNotifications(user?.id));
  }, [user?.id]);

  const unread = notifs.filter((n) => !n.read).length;

  useEffect(() => {
    const handler = (n: Notification) => {
      setNotifs((prev) => [n, ...prev]);
    };
    listeners.push(handler);
    return () => {
      const idx = listeners.indexOf(handler);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markAllRead = () => {
    const updated = notifs.map((n) => ({ ...n, read: true }));
    setNotifs(updated);
    saveNotifications(updated, user?.id);
  };

  const dismiss = (id: string) => {
    const updated = notifs.filter((n) => n.id !== id);
    setNotifs(updated);
    saveNotifications(updated, user?.id);
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen((v) => !v);
          if (!open) markAllRead();
        }}
        className="relative p-2 rounded-xl text-muted hover:text-text hover:bg-card transition-colors"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-danger rounded-full text-[10px] text-white flex items-center justify-center font-mono font-bold"
          >
            {unread > 9 ? "9+" : unread}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.15 }}
            className="fixed md:absolute left-4 md:left-auto right-4 md:right-0 top-16 md:top-full mt-2 w-auto md:w-80 bg-card/65 backdrop-blur-xl border border-white/[0.08] rounded-2xl shadow-2xl shadow-black/50 overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(255,255,255,0.06)]">
              <p className="text-sm font-medium text-text">Notifications</p>
              {notifs.length > 0 && (
                <button
                  onClick={() => {
                    setNotifs([]);
                    localStorage.removeItem(getStorageKey(user?.id));
                  }}
                  className="text-xs text-dim hover:text-muted"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {notifs.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="w-8 h-8 text-dim mx-auto mb-2" />
                  <p className="text-xs text-muted">No notifications</p>
                </div>
              ) : (
                notifs.slice(0, 20).map((n) => {
                  const Icon = ICONS[n.type];
                  return (
                    <div
                      key={n.id}
                      className={clsx(
                        "flex items-start gap-3 px-4 py-3 border-b border-[rgba(255,255,255,0.04)] last:border-0 group",
                        !n.read && "bg-accent/3",
                      )}
                    >
                      <Icon className={clsx("w-4 h-4 flex-shrink-0 mt-0.5", COLORS[n.type])} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-text">{n.title}</p>
                        <p className="text-xs text-muted mt-0.5 leading-relaxed">{n.message}</p>
                        <div className="flex items-center justify-between mt-1">
                          <p className="text-[10px] text-dim">
                            {formatDistanceToNow(n.created_at, { addSuffix: true })}
                          </p>
                          {n.scan_id && (
                            <Link
                              to={`/scan/${n.scan_id}`}
                              className="text-[10px] text-accent hover:underline"
                              onClick={() => setOpen(false)}
                            >
                              View →
                            </Link>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => dismiss(n.id)}
                        className="text-dim hover:text-text opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
