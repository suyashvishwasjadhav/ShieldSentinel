import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useGoogleLogin } from "@react-oauth/google";
import { gsap } from "gsap";
import {
  Shield, Eye, EyeOff, Lock,
  AlertCircle, CheckCircle, XCircle,
} from "lucide-react";
import { authApi } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import { SafeAvatar } from "../../components/shared/SafeAvatar";
import toast from "react-hot-toast";
import { clsx } from "clsx";

/* Floating particles for the left panel */
function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 15 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full bg-accent/30"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -30 - Math.random() * 50, 0],
            x: [0, (Math.random() - 0.5) * 20, 0],
            opacity: [0, 0.7, 0],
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

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 8)  score++;
  if (password.length >= 16) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  const levels = [
    { label: "Too short",   color: "#ef4444" },
    { label: "Weak",        color: "#ef4444" },
    { label: "Moderate",    color: "#f59e0b" },
    { label: "Strong",      color: "#22c55e" },
    { label: "Very strong", color: "#22c55e" },
    { label: "Excellent",   color: "#6366f1" },
  ];

  return { score, ...levels[Math.min(score, 5)] };
}

interface GoogleData {
  google_id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
}

export default function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const prefilled = (location.state as GoogleData | null);

  const [step, setStep] = useState<1 | 2>(
    prefilled?.google_id ? 2 : 1
  );
  const [googleData, setGoogleData] =
    useState<GoogleData | null>(prefilled || null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const hasGoogleClientId = Boolean(
    import.meta.env.VITE_GOOGLE_CLIENT_ID
  );

  const strength = getPasswordStrength(password);
  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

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
          toast.success("Welcome back!");
          window.location.href = "/dashboard";
          return;
        }

        setGoogleData({
          google_id:  data.google_id,
          email:      data.email,
          full_name:  data.full_name,
          avatar_url: data.avatar_url,
        });

        setStep(2);

      } catch (err: any) {
        setError(
          err.response?.data?.detail ||
          "Google verification failed."
        );
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => {
      setError("Google sign-in was cancelled.");
    },
    flow: "implicit",
  });

  const handleCompleteSignup = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();
    if (!googleData) return;

    if (strength.score < 2) {
      setError("Please choose a stronger password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await authApi.completeSignup(
        googleData.google_id,
        password,
        confirmPassword,
      );
      login(data.access_token, data.user);
      toast.success(
        `Welcome to ShieldSentinel, ` +
        `${data.user.full_name.split(" ")[0]}!`
      );
      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        "Signup failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const leftPanelContent = step === 1 ? (
    <>
      <h2 className="text-4xl font-head font-bold
                     text-text mb-4 leading-tight">
        Find vulnerabilities<br />
        <span className="gradient-text">before attackers do.</span>
      </h2>
      <p className="text-muted text-base leading-relaxed mb-8">
        Connect your Google account to get started.
        No credit card required.
      </p>
      {[
        "5 URL scans free every month",
        "AI-powered code fixes",
        "WAF rules auto-generated",
        "PDF compliance reports",
      ].map((item, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 + i * 0.1 }}
          className="flex items-center gap-3 mb-3"
        >
          <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
          <span className="text-sm text-muted">{item}</span>
        </motion.div>
      ))}
    </>
  ) : (
    <>
      <h2 className="text-4xl font-head font-bold
                     text-text mb-4 leading-tight">
        One last step.<br />
        <span className="gradient-text">Secure your account.</span>
      </h2>
      <p className="text-muted text-base leading-relaxed mb-8">
        Set a strong password. Your Google account is
        already verified.
      </p>
      <div className="bg-card border
                      border-[rgba(255,255,255,0.08)]
                      rounded-xl p-4">
        <p className="text-xs text-muted uppercase
                      tracking-wider mb-2">
          Password requirements
        </p>
        {[
          ["At least 8 characters", password.length >= 8],
          ["At least one number", /[0-9]/.test(password)],
          ["At least one uppercase", /[A-Z]/.test(password)],
          ["At least one symbol", /[^a-zA-Z0-9]/.test(password)],
        ].map(([req, met], i) => (
          <div key={i}
               className="flex items-center gap-2 mb-1.5">
            {met ? (
              <CheckCircle className="w-3.5 h-3.5 text-success" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-dim" />
            )}
            <span className={clsx(
              "text-xs",
              met ? "text-text" : "text-dim",
            )}>
              {req as string}
            </span>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-bg flex">
      <div className="hidden lg:flex lg:w-1/2 relative
                      overflow-hidden bg-surface
                      items-center justify-center">
        <div className="absolute inset-0 bg-grid-pattern
                        bg-grid opacity-100" />
        <div className="absolute inset-0 bg-radial-glow" />
        <FloatingParticles />
        <div className="absolute left-0 right-0 h-px
                        bg-gradient-to-r from-transparent
                        via-accent/60 to-transparent
                        animate-scan-line" />

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.4 }}
            className="relative z-10 px-12 max-w-md"
          >
            <div className="w-16 h-16 bg-accent/10 border
                            border-accent/30 rounded-2xl
                            flex items-center justify-center
                            mb-8 animate-glow">
              <Shield className="w-8 h-8 text-accent" />
            </div>
            {leftPanelContent}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex-1 flex items-center
                      justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-accent rounded-lg
                            flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="font-head font-bold text-lg">
              <span className="text-text">Shield</span>
              <span className="text-accent">Sentinel</span>
            </span>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-dim hover:text-muted transition-colors mb-6"
          >
            ← Back to home
          </Link>

          <div className="flex items-center gap-2 mb-8">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <motion.div
                  className={clsx(
                    "w-7 h-7 rounded-full border-2 flex",
                    "items-center justify-center text-xs font-mono",
                    step >= s
                      ? "border-accent bg-accent/20 text-accent"
                      : "border-dim text-dim",
                  )}
                  animate={step === s ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 0.3 }}
                >
                  {step > s ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : s}
                </motion.div>
                {s < 2 && (
                  <div className={clsx(
                    "h-px w-8 transition-colors duration-300",
                    step > s
                      ? "bg-accent"
                      : "bg-[rgba(255,255,255,0.06)]",
                  )} />
                )}
              </div>
            ))}
            <span className="ml-2 text-xs text-muted">
              {step === 1
                ? "Connect Google"
                : "Set password"}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="text-2xl font-head font-bold
                               text-text mb-1">
                  Create your account
                </h1>
                <p className="text-muted text-sm mb-8">
                  Connect Google to verify your email instantly
                </p>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-2 p-3
                                 bg-danger/10 border border-danger/30
                                 rounded-lg text-danger text-sm mb-4"
                    >
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  onClick={() => {
                    if (!hasGoogleClientId) {
                      setError("Google OAuth is not configured. Add VITE_GOOGLE_CLIENT_ID.");
                      return;
                    }
                    googleLogin();
                  }}
                  disabled={googleLoading || !hasGoogleClientId}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full flex items-center
                             justify-center gap-3 bg-white
                             text-gray-800 border border-gray-200
                             rounded-xl py-3.5 px-4 font-medium
                             text-sm hover:bg-gray-50
                             transition-colors disabled:opacity-60
                             disabled:cursor-not-allowed"
                >
                  {googleLoading ? (
                    <div className="w-4 h-4 border-2
                                    border-gray-400
                                    border-t-transparent
                                    rounded-full animate-spin" />
                  ) : GOOGLE_ICON}
                  {hasGoogleClientId
                    ? "Continue with Google"
                    : "Google Sign-in Unavailable"}
                </motion.button>

                <div className="mt-6 p-4 bg-card/50 border
                                border-[rgba(255,255,255,0.06)]
                                rounded-xl">
                  <p className="text-xs text-dim text-center leading-relaxed">
                    Google is required to verify your email
                    address before creating an account.
                    We never post to your Google account.
                  </p>
                </div>

                <p className="text-center text-sm text-muted mt-6">
                  Already have an account?{" "}
                  <Link to="/login"
                        className="text-accent hover:underline
                                   font-medium">
                    Sign in
                  </Link>
                </p>
              </motion.div>
            )}

            {step === 2 && googleData && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.35 }}
              >
                <h1 className="text-2xl font-head font-bold
                               text-text mb-1">
                  Welcome, {googleData.full_name.split(" ")[0]}!
                </h1>
                <p className="text-muted text-sm mb-6">
                  Set a password to complete your account
                </p>

                <div className="flex items-center gap-3 p-4
                                bg-card border
                                border-[rgba(255,255,255,0.08)]
                                rounded-xl mb-6">
                  <SafeAvatar
                    src={googleData.avatar_url}
                    alt={googleData.full_name}
                    name={googleData.full_name}
                    sizeClassName="w-10 h-10"
                    imgClassName="ring-2 ring-accent/30"
                    fallbackClassName="font-head font-bold text-accent"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text truncate">
                      {googleData.full_name}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs text-muted truncate">
                        {googleData.email}
                      </p>
                      <span className="inline-flex items-center
                                       gap-1 text-xs text-success
                                       flex-shrink-0">
                        <CheckCircle className="w-3 h-3" />
                        Verified
                      </span>
                    </div>
                  </div>
                  <Lock className="w-4 h-4 text-dim
                                   flex-shrink-0" />
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex items-center gap-2 p-3
                                 bg-danger/10 border border-danger/30
                                 rounded-lg text-danger text-sm mb-4"
                    >
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleCompleteSignup}
                      className="space-y-4">
                  <div>
                    <label className="block text-xs text-muted
                                      uppercase tracking-wider mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2
                                       -translate-y-1/2 w-4 h-4
                                       text-dim pointer-events-none" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="w-full bg-card border
                                   border-[rgba(255,255,255,0.08)]
                                   rounded-xl pl-10 pr-10 py-3
                                   text-sm text-text placeholder-dim
                                   outline-none focus:border-accent
                                   focus:ring-1 focus:ring-accent/30
                                   transition-colors"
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

                    {password && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="mt-2"
                      >
                        <div className="flex gap-1 mb-1">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div
                              key={i}
                              className="flex-1 h-1 rounded-full
                                         transition-colors duration-300"
                              style={{
                                background: i <= strength.score
                                  ? strength.color
                                  : "rgba(255,255,255,0.06)",
                              }}
                            />
                          ))}
                        </div>
                        <p className="text-xs"
                           style={{ color: strength.color }}>
                          {strength.label}
                        </p>
                      </motion.div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs text-muted
                                      uppercase tracking-wider mb-1.5">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2
                                       -translate-y-1/2 w-4 h-4
                                       text-dim pointer-events-none" />
                      <input
                        type={showConfirm ? "text" : "password"}
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Repeat your password"
                        className={clsx(
                          "w-full bg-card border rounded-xl",
                          "pl-10 pr-10 py-3 text-sm text-text",
                          "placeholder-dim outline-none",
                          "transition-colors focus:ring-1",
                          confirmPassword.length === 0
                            ? "border-[rgba(255,255,255,0.08)] focus:border-accent focus:ring-accent/30"
                            : passwordsMatch
                              ? "border-success/50 focus:border-success focus:ring-success/20"
                              : "border-danger/50 focus:border-danger focus:ring-danger/20",
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(v => !v)}
                        className="absolute right-3 top-1/2
                                   -translate-y-1/2 text-dim
                                   hover:text-muted transition-colors"
                      >
                        {showConfirm
                          ? <EyeOff className="w-4 h-4" />
                          : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmPassword.length > 0 && (
                      <p className={clsx(
                        "text-xs mt-1 flex items-center gap-1",
                        passwordsMatch
                          ? "text-success"
                          : "text-danger",
                      )}>
                        {passwordsMatch
                          ? <><CheckCircle className="w-3 h-3" /> Passwords match</>
                          : <><XCircle className="w-3 h-3" /> Passwords do not match</>
                        }
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={loading}
                    disabled={
                      !passwordsMatch ||
                      strength.score < 2
                    }
                    className="w-full"
                  >
                    Complete Setup →
                  </Button>
                </form>

                <p className="text-center text-xs
                              text-dim mt-6 leading-relaxed">
                  By creating an account you agree to our{" "}
                  <span className="text-muted hover:text-text
                                   cursor-pointer">
                    Terms of Service
                  </span>{" "}
                  and{" "}
                  <span className="text-muted hover:text-text
                                   cursor-pointer">
                    Privacy Policy
                  </span>.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
