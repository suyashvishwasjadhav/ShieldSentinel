import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useGoogleLogin } from "@react-oauth/google";
import { gsap } from "gsap";
import { Shield, Eye, EyeOff, Mail,
         Lock, AlertCircle, ArrowRight, WifiOff } from "lucide-react";
import { authApi } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import toast from "react-hot-toast";
import { clsx } from "clsx";

const GOOGLE_ICON = (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <path fill="#4285F4"
      d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
    <path fill="#34A853"
      d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
    <path fill="#FBBC05"
      d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
    <path fill="#EA4335"
      d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
  </svg>
);

/* Floating particles for the left panel */
function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full bg-accent/40"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -40 - Math.random() * 60, 0],
            x: [0, (Math.random() - 0.5) * 30, 0],
            opacity: [0, 0.8, 0],
            scale: [0, 1 + Math.random(), 0],
          }}
          transition={{
            duration: 4 + Math.random() * 4,
            delay: Math.random() * 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isBackendOffline } = useAuth();
  const from = (location.state as any)?.from?.pathname || "/dashboard";
  const formRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const hasGoogleClientId = Boolean(
    import.meta.env.VITE_GOOGLE_CLIENT_ID
  );

  /* GSAP entrance animations */
  useEffect(() => {
    if (!formRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".login-back", { x: -20, opacity: 0, duration: 0.5, delay: 0.2, ease: "power3.out" });
      gsap.from(".login-title", { y: 40, opacity: 0, rotationX: 30, duration: 0.8, delay: 0.3, ease: "power3.out" });
      gsap.from(".login-subtitle", { y: 25, opacity: 0, duration: 0.6, delay: 0.45, ease: "power3.out" });
      gsap.from(".login-google-btn", { y: 25, opacity: 0, scale: 0.95, duration: 0.6, delay: 0.55, ease: "power3.out" });
      gsap.from(".login-divider", { scaleX: 0, opacity: 0, duration: 0.5, delay: 0.65, ease: "power3.out" });
      gsap.from(".login-field", { y: 25, opacity: 0, stagger: 0.1, duration: 0.6, delay: 0.7, ease: "power3.out" });
      gsap.from(".login-submit", { y: 25, opacity: 0, scale: 0.95, duration: 0.6, delay: 0.95, ease: "power3.out" });
      gsap.from(".login-footer", { y: 15, opacity: 0, duration: 0.5, delay: 1.05, ease: "power3.out" });
    }, formRef);
    return () => ctx.revert();
  }, []);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setGoogleLoading(true);
      setError("");
      try {
        const { data } = await authApi.googleVerify(
          tokenResponse.access_token
        );
        if (data.status === "existing_user" &&
            data.access_token) {
          login(data.access_token, data.user);
          toast.success(`Welcome back, ${data.user.full_name.split(" ")[0]}!`);
          // Use hard reload to ensure HttpOnly cookies and auth context are perfectly synced
          window.location.href = from;
        } else if (data.status === "incomplete" ||
                   data.status === "new_user") {
          navigate("/signup", {
            state: {
              google_id:  data.google_id,
              email:      data.email,
              full_name:  data.full_name,
              avatar_url: data.avatar_url,
            },
          });
        } else if (data.status === "not_registered") {
          setError(
            "No account found for this Google account. " +
            "Please sign up first."
          );
          triggerShake();
        }
      } catch (err: any) {
        const msg = err.response?.data?.detail ||
                    "Google sign-in failed. Try again.";
        setError(msg);
        triggerShake();
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => {
      setError("Google sign-in was cancelled.");
    },
    flow: "implicit",
  });

  const handleEmailLogin = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter your email and password.");
      triggerShake();
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await authApi.login(email, password);
      login(data.access_token, data.user);
      toast.success(`Welcome back, ${data.user.full_name.split(" ")[0]}!`);
      // Use hard reload to ensure HttpOnly cookies and auth context are perfectly synced
      window.location.href = from;
    } catch (err: any) {
      const msg = err.response?.data?.detail ||
                  "Invalid email or password.";
      setError(msg);
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex">
      {/* ── Left Brand Panel ── */}
      <div className="hidden lg:flex lg:w-1/2 relative
                      overflow-hidden bg-surface
                      items-center justify-center">
        <div className="absolute inset-0 bg-grid-pattern
                        bg-grid opacity-100" />
        <div className="absolute inset-0 bg-radial-glow" />
        <FloatingParticles />

        {/* Animated scan line */}
        <div className="absolute left-0 right-0 h-px
                        bg-gradient-to-r from-transparent
                        via-accent/60 to-transparent
                        animate-scan-line" />

        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.7, ease: "easeOut" }}
          className="relative z-10 px-12 max-w-md"
        >
          <motion.div
            className="w-16 h-16 bg-accent/10 border
                        border-accent/30 rounded-2xl
                        flex items-center justify-center
                        mb-8 animate-glow"
            whileHover={{ rotate: 10, scale: 1.1 }}
          >
            <Shield className="w-8 h-8 text-accent" />
          </motion.div>

          <h2 className="text-4xl font-head font-bold
                         text-text mb-4 leading-tight">
            Security starts with<br />
            <span className="gradient-text">knowing your risks.</span>
          </h2>

          <p className="text-muted text-base leading-relaxed mb-8">
            Professional vulnerability scanning, AI-powered
            fixes, and compliance reporting — all in one platform.
          </p>

          {[
            "Real attack simulation — not just theory",
            "AI fixes with working code examples",
            "WAF rules ready to deploy in minutes",
            "OWASP, PCI-DSS, HIPAA, GDPR compliance",
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.12 }}
              className="flex items-center gap-3 mb-3"
            >
              <div className="w-5 h-5 rounded-full
                              bg-accent/20 border border-accent/40
                              flex items-center justify-center
                              flex-shrink-0">
                <div className="w-2 h-2 rounded-full bg-accent" />
              </div>
              <span className="text-sm text-muted">{item}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* ── Right Form Panel ── */}
      <div className="flex-1 flex items-center
                      justify-center px-6 py-12">
        <div ref={formRef} className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-6
                          lg:hidden">
            <div className="w-8 h-8 bg-accent rounded-lg
                            flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-head font-bold text-lg">
              <span className="text-text">Shield</span>
              <span className="text-accent">Sentinel</span>
            </span>
          </div>

          <AnimatePresence>
            {isBackendOffline && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-xs text-red-400"
              >
                <WifiOff className="w-4 h-4 flex-shrink-0" />
                Backend services are unreachable. Some features may be disabled.
              </motion.div>
            )}
          </AnimatePresence>

          <Link
            to="/"
            className="login-back inline-flex items-center gap-1.5 text-xs text-dim hover:text-accent transition-colors mb-6"
          >
            ← Back to home
          </Link>

          <h1 className="login-title text-3xl font-head font-bold
                         text-text mb-2">
            Welcome back
          </h1>
          <p className="login-subtitle text-muted text-sm mb-8">
            Sign in to your account to continue
          </p>

          <motion.button
            className="login-google-btn w-full"
            onClick={() => {
              if (!hasGoogleClientId) {
                setError("Google OAuth is not configured. Add VITE_GOOGLE_CLIENT_ID.");
                return;
              }
              googleLogin();
            }}
            disabled={googleLoading || loading || !hasGoogleClientId}
            whileHover={{ scale: 1.01, boxShadow: "0 4px 20px rgba(0,0,0,0.15)" }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="w-full flex items-center justify-center
                       gap-3 bg-white text-gray-800
                       border border-gray-200 rounded-xl
                       py-3 px-4 font-medium text-sm
                       hover:bg-gray-50 transition-colors">
              {googleLoading ? (
                <div className="w-4 h-4 border-2 border-gray-400
                                border-t-transparent rounded-full
                                animate-spin" />
              ) : GOOGLE_ICON}
              {hasGoogleClientId
                ? "Continue with Google"
                : "Google Sign-in Unavailable"}
            </div>
          </motion.button>

          <div className="login-divider relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[rgba(255,255,255,0.06)]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-bg px-3 text-xs text-dim">
                or sign in with email
              </span>
            </div>
          </div>

          <motion.form
            onSubmit={handleEmailLogin}
            animate={shake ? {
              x: [0, -10, 10, -10, 10, -5, 5, 0],
            } : { x: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  className="flex items-center gap-2 p-3
                             bg-danger/10 border border-danger/30
                             rounded-lg text-danger text-sm"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="login-field">
              <label className="block text-xs text-muted
                                uppercase tracking-wider mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2
                                 -translate-y-1/2 w-4 h-4
                                 text-dim pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={clsx(
                    "w-full bg-card border rounded-xl",
                    "pl-10 pr-4 py-3 text-sm text-text",
                    "placeholder-dim outline-none",
                    "transition-all duration-200",
                    "focus:border-accent focus:ring-1",
                    "focus:ring-accent/30 focus:shadow-[0_0_20px_rgba(99,102,241,0.08)]",
                    error
                      ? "border-danger/50"
                      : "border-[rgba(255,255,255,0.08)]",
                  )}
                />
              </div>
            </div>

            <div className="login-field">
              <div className="flex justify-between mb-1.5">
                <label className="block text-xs text-muted
                                  uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  className="text-xs text-accent hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2
                                 -translate-y-1/2 w-4 h-4
                                 text-dim pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={clsx(
                    "w-full bg-card border rounded-xl",
                    "pl-10 pr-10 py-3 text-sm text-text",
                    "placeholder-dim outline-none",
                    "transition-all duration-200",
                    "focus:border-accent focus:ring-1",
                    "focus:ring-accent/30 focus:shadow-[0_0_20px_rgba(99,102,241,0.08)]",
                    error
                      ? "border-danger/50"
                      : "border-[rgba(255,255,255,0.08)]",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2
                             -translate-y-1/2 text-dim
                             hover:text-muted transition-colors"
                >
                  {showPassword
                    ? <EyeOff className="w-4 h-4" />
                    : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="login-submit">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                className="w-full"
              >
                <span className="flex items-center justify-center gap-2">
                  Sign in
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Button>
            </div>
          </motion.form>

          <p className="login-footer text-center text-sm text-muted mt-6">
            Don&apos;t have an account?{" "}
            <Link to="/signup"
                  className="text-accent hover:underline
                             font-medium">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
