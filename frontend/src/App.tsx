import { Suspense, lazy } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ProtectedRoute } from "./components/shared/ProtectedRoute";
import { ErrorBoundary } from "./components/shared/ErrorBoundary";
import { useAuth } from "./contexts/AuthContext";
import { LandingNavbar } from "./components/pre_login/LandingNavbar";
import ScrollToTop from "./components/shared/ScrollToTop";

// Lazy pages – Marketing
const Home         = lazy(() => import("./pages/marketing/Home"));
const About        = lazy(() => import("./pages/marketing/About"));
const Pricing      = lazy(() => import("./pages/marketing/Pricing"));
const Login        = lazy(() => import("./pages/marketing/Login"));
const Signup       = lazy(() => import("./pages/marketing/Signup"));
const FAQ          = lazy(() => import("./pages/marketing/FAQ"));
const CLI          = lazy(() => import("./pages/marketing/CLI"));
const Extension    = lazy(() => import("./pages/marketing/Extension"));
const NotFound     = lazy(() => import("./pages/marketing/NotFound"));

// Lazy pages – Application (Post-login)
const Dashboard    = lazy(() => import("./pages/app/Dashboard"));
const Inventory    = lazy(() => import("./pages/app/Inventory"));
const ScanNew      = lazy(() => import("./pages/app/ScanNew"));
const ScanResult   = lazy(() => import("./pages/app/ScanResult"));
const ScanHistory  = lazy(() => import("./pages/app/ScanHistory"));
const SystemStatus = lazy(() => import("./pages/app/SystemStatus"));
const Settings     = lazy(() => import("./pages/app/Settings"));
const IDEView      = lazy(() => import("./pages/app/IDEView"));

const PageLoader = () => (
  <div className="min-h-screen bg-[#050508] flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-2 border-[#6366f1] border-t-transparent rounded-full animate-spin" />
      <p className="text-[#8b8ba8] text-sm font-medium animate-pulse">Loading ShieldSentinel...</p>
    </div>
  </div>
);

const NavigationProgress = () => {
  const location = useLocation();
  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] h-[2px]">
      <motion.div
        key={location.pathname}
        initial={{ width: "0%", opacity: 1 }}
        animate={{ width: "100%", opacity: 0 }}
        transition={{ duration: 0.8, ease: "easeInOut" }}
        className="h-full bg-gradient-to-r from-accent via-indigo-400 to-accent shadow-[0_0_15px_rgba(99,102,241,0.5)]"
      />
    </div>
  );
};

/** Light/marketing routes: no forced shell — pages bring their own `bg-bg`. */
const AnimatedRoute = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen w-full">
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="min-h-screen w-full"
    >
      {children}
    </motion.div>
  </div>
);

/**
 * Post-login app: solid dark layer behind the motion div so `body` (light in
 * :root) never shows through when opacity animates from 0 — fixes white blank
 * screens when navigating between dashboard / scan / history / settings.
 */
const AppShellRoute = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen w-full bg-[#050508]">
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="min-h-screen w-full"
    >
      {children}
    </motion.div>
  </div>
);

export default function App() {
  const { isLoggedIn } = useAuth();
  const location = useLocation();
  const isMarketingPage = ["/", "/home", "/about", "/pricing", "/faq", "/cli", "/extension"].includes(location.pathname);

  return (
    <ErrorBoundary>
      <ScrollToTop />
      <NavigationProgress />
      {isMarketingPage && <LandingNavbar />}
      
      <Suspense fallback={<PageLoader />}>
          <Routes location={location}>
            {/* ── Public Landing Pages ── */}
            <Route path="/" element={
              <AnimatedRoute><Home /></AnimatedRoute>
            } />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/about" element={<AnimatedRoute><About /></AnimatedRoute>} />
            <Route path="/pricing" element={<AnimatedRoute><Pricing /></AnimatedRoute>} />
            <Route path="/faq" element={<AnimatedRoute><FAQ /></AnimatedRoute>} />
            <Route path="/cli" element={<AnimatedRoute><CLI /></AnimatedRoute>} />
            <Route path="/extension" element={<AnimatedRoute><Extension /></AnimatedRoute>} />

            {/* ── Auth Pages ── */}
            <Route path="/login" element={
              isLoggedIn ? <Navigate to="/dashboard" replace /> : <AnimatedRoute><Login /></AnimatedRoute>
            } />
            <Route path="/signup" element={
              isLoggedIn ? <Navigate to="/dashboard" replace /> : <AnimatedRoute><Signup /></AnimatedRoute>
            } />

            {/* ── Protected App Routes ── */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <AppShellRoute><Dashboard /></AppShellRoute>
              </ProtectedRoute>
            } />
            <Route path="/inventory" element={
              <ProtectedRoute>
                <AppShellRoute><Inventory /></AppShellRoute>
              </ProtectedRoute>
            } />
            <Route path="/scan/new" element={
              <ProtectedRoute>
                <AppShellRoute><ScanNew /></AppShellRoute>
              </ProtectedRoute>
            } />
            <Route path="/history" element={
              <ProtectedRoute>
                <AppShellRoute><ScanHistory /></AppShellRoute>
              </ProtectedRoute>
            } />
            <Route path="/status" element={
              <ProtectedRoute>
                <AppShellRoute><SystemStatus /></AppShellRoute>
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <AppShellRoute><Settings /></AppShellRoute>
              </ProtectedRoute>
            } />
            <Route path="/scan/:scanId" element={
              <ProtectedRoute>
                <AppShellRoute><ScanResult /></AppShellRoute>
              </ProtectedRoute>
            } />

            {/* IDE Route (No Navbar for maximum space) */}
            <Route path="/ide/:sessionId" element={
              <ProtectedRoute>
                <AppShellRoute><IDEView /></AppShellRoute>
              </ProtectedRoute>
            } />

            <Route path="*" element={
              <AnimatedRoute><NotFound /></AnimatedRoute>
            } />
          </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
