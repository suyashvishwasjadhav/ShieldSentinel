import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, Plus, LayoutDashboard,
  Clock, Layers,
  LogOut, ChevronDown,
  Menu, X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../ui/Button";
import { clsx } from "clsx";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "../shared/ThemeToggle";
import { SafeAvatar } from "../shared/SafeAvatar";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout, isLoggedIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/inventory", label: "Security Stack", icon: Layers },
    { to: "/history", label: "History", icon: Clock },
    { to: "/scan/new", label: "New Scan", icon: Plus },
  ];

  return (
    <motion.header
      className={clsx(
        "fixed top-0 left-0 right-0 z-50",
        "transition-all duration-300",
        scrolled
          ? "bg-surface/90 backdrop-blur-xl border-b border-[rgba(255,255,255,0.06)]"
          : "bg-transparent",
      )}
      initial={{ y: -64 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6
                      h-16 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2.5
                                 group">
          <motion.div
            whileHover={{ rotate: 10, scale: 1.05 }}
            className="w-8 h-8 bg-accent rounded-lg
                       flex items-center justify-center
                       shadow-accent"
          >
            <Shield className="w-4 h-4 text-white" />
          </motion.div>
          <span className="font-head font-700 text-lg
                           tracking-tight">
            <span className="text-text">Shield</span>
            <span className="text-accent hidden sm:inline">Sentinel</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(({ to, label }) => {
            const active = location.pathname === to;
            return (
              <Link key={to} to={to}
                className={clsx(
                  "relative px-4 py-2 rounded-lg text-sm",
                  "transition-colors duration-150",
                  active
                    ? "text-text"
                    : "text-muted hover:text-text",
                )}
              >
                {label}
                {active && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 bg-card
                               rounded-lg border
                               border-[rgba(255,255,255,0.08)]"
                    style={{ zIndex: -1 }}
                    transition={{ type: "spring",
                                  stiffness: 400,
                                  damping: 30 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          {isLoggedIn && user ? (
            <>
              <NotificationBell />
              <div className="relative">
              <button
                onClick={() => setUserMenuOpen(v => !v)}
                className="flex items-center gap-2 px-3 py-1.5
                           rounded-lg hover:bg-card
                           transition-colors duration-150"
              >
                <SafeAvatar
                  src={user.avatar_url}
                  alt={user.full_name}
                  name={user.full_name}
                  sizeClassName="w-7 h-7"
                  imgClassName="ring-2 ring-accent/30"
                  iconClassName="w-3.5 h-3.5 text-accent"
                />
                <span className="text-sm text-text hidden sm:block">
                  {user.full_name.split(" ")[0]}
                </span>
                <ChevronDown className={clsx(
                  "w-3.5 h-3.5 text-muted transition-transform",
                  userMenuOpen && "rotate-180",
                )} />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2
                               w-52 bg-card border
                               border-[rgba(255,255,255,0.08)]
                               rounded-xl shadow-card-hover
                               overflow-hidden z-50"
                  >
                    <div className="px-3 py-3 border-b
                                    border-[rgba(255,255,255,0.06)]">
                      <div className="flex items-center gap-2.5">
                        <SafeAvatar
                          src={user.avatar_url}
                          alt={user.full_name}
                          name={user.full_name}
                          sizeClassName="w-8 h-8"
                          iconClassName="w-4 h-4 text-accent"
                        />
                        <div className="min-w-0">
                          <p className="text-sm text-text font-medium truncate">
                            {user.full_name}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <span className="mt-2 inline-block text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20 capitalize font-mono">
                        {user.plan || "free"} plan
                      </span>
                    </div>
                    <div className="p-1">
                      {[
                        { to: "/", label: "Home" },
                        { to: "/dashboard", label: "Dashboard" },
                        { to: "/inventory", label: "Security Stack" },
                        { to: "/history", label: "Scan History" },
                        { to: "/status", label: "System Status" },
                        { to: "/settings", label: "Settings" },
                      ].map(({ to, label }) => (
                        <Link
                          key={to}
                          to={to}
                          onClick={() => setUserMenuOpen(false)}
                          className="block px-3 py-2 rounded-lg text-sm text-muted hover:text-text hover:bg-surface transition-colors"
                        >
                          {label}
                        </Link>
                      ))}
                    </div>
                    <div className="border-t border-[rgba(255,255,255,0.06)] p-1">
                      <button
                        onClick={() => logout()}
                        className="w-full flex items-center
                                   gap-2 px-3 py-2 rounded-lg
                                   text-sm text-danger
                                   hover:bg-danger/10
                                   transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/login")}
              >
                Sign in
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate("/signup")}
              >
                Get started
              </Button>
            </>
          )}
          {isLoggedIn && (
            <button
              onClick={() => setMobileMenuOpen(v => !v)}
              className="p-2 rounded-lg text-muted hover:text-text hover:bg-card md:hidden transition-colors"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation panel */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-surface/95 backdrop-blur-xl border-b border-[rgba(255,255,255,0.06)] px-4 py-3 space-y-1"
          >
            {navLinks.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={clsx(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                    active
                      ? "bg-accent/10 text-accent font-bold"
                      : "text-muted hover:text-text hover:bg-surface"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
