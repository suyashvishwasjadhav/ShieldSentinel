import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { Shield, Menu, X, ArrowRight, LayoutDashboard, Zap } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { ThemeToggle } from "../shared/ThemeToggle";
import { gsap } from "gsap";

// ─── GSAP Animated Logo ────────────────────────────────────────────────────────
function AnimatedLogo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const shieldRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.2 });

      // Setup initial state: Shield pushed right, Text pushed left + hidden
      gsap.set(shieldRef.current, {
        x: 60,       // Center it horizontally over where text will slide out
        scale: 0,
        rotate: 180,
      });

      gsap.set(textRef.current, {
        x: -40,      // Text tucked behind shield
        clipPath: "inset(0 100% 0 0)", // Clipped from right
        opacity: 0,
      });

      // 1. Shield pops in (no text)
      tl.to(shieldRef.current, {
        scale: 1,
        rotate: 0,
        duration: 0.7,
        ease: "back.out(1.5)",
      });

      // 2. Shield swipes left, Text slides right and reveals
      tl.to(shieldRef.current, {
        x: 0,
        duration: 0.85,
        ease: "power3.inOut",
      }, "+=0.2");

      tl.to(textRef.current, {
        x: 0,
        opacity: 1,
        clipPath: "inset(0 0% 0 0)",
        duration: 0.85,
        ease: "power3.inOut",
      }, "<");

    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="flex items-center gap-3 relative">
      <motion.div
        ref={shieldRef}
        whileHover={{ rotate: [0, -12, 12, -6, 0], scale: 1.1 }}
        animate={{ 
          boxShadow: [
            "0 0 20px rgba(var(--accent-rgb),0.3)",
            "0 0 40px rgba(var(--accent-rgb),0.6)",
            "0 0 20px rgba(var(--accent-rgb),0.3)"
          ]
        }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center
          border border-accent/40 relative z-20"
      >
        <Shield className="w-5 h-5 text-accent drop-shadow-[0_0_8px_rgba(var(--accent-rgb),0.5)]" />
      </motion.div>

      <div
        ref={textRef}
        className="text-xl font-head font-900 tracking-tighter text-text flex relative z-10 whitespace-nowrap"
      >
        <span>Shield</span>
        <span className="text-accent italic ml-0.5">Sentinel</span>
      </div>
    </div>
  );
}

// ─── Letter-by-letter entrance animation ─────────────────────────────────────
function AnimatedText({
  text,
  delay = 0,
  stagger = 0.045,
  className = "",
}: {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex overflow-hidden ${className}`}>
      {text.split("").map((char, i) => (
        <motion.span
          key={i}
          className="inline-block"
          initial={{ y: "110%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          transition={{
            delay: delay + i * stagger,
            duration: 0.4,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ whiteSpace: char === " " ? "pre" : undefined }}
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
}

// ─── Hover wave bounce letters ────────────────────────────────────────────────
function WaveText({
  text,
  className = "",
  activeColor = false,
}: {
  text: string;
  className?: string;
  activeColor?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <span
      className={`inline-flex ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {text.split("").map((char, i) => (
        <motion.span
          key={i}
          className="inline-block"
          animate={
            hovered
              ? {
                y: [0, -5, 0],
                color: activeColor && i % 3 === 0 ? ["inherit", "var(--accent)", "inherit"] : "inherit",
              }
              : { y: 0 }
          }
          transition={{ delay: i * 0.032, duration: 0.38, ease: "easeInOut" }}
          style={{ whiteSpace: char === " " ? "pre" : undefined }}
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
}

// ─── Magnetic hook ────────────────────────────────────────────────────────────
function useMagnetic(strength = 0.4) {
  const ref = useRef<HTMLElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 20 });
  const sy = useSpring(y, { stiffness: 300, damping: 20 });
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const onLeave = () => { x.set(0); y.set(0); };
  return { ref, sx, sy, onMove, onLeave };
}

// ─── Premium Premium Button (User's style) ───────────────────────────────────
function PremiumButton({
  children,
  onClick,
  className = "",
  type = "button",
  variant = "accent"
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  variant?: "accent" | "emerald" | "secondary";
}) {
  let defaultBg = "";
  let hoverBg = "";
  let textColor = "text-white";
  let hoverTextColor = "hover:text-black";
  let iconBgHoverClass = "group-hover:bg-gray-50";
  let iconColorClass = "group-hover:text-black text-white";
  let iconBorderClass = "border-white/30 group-hover:border-gray-700";

  if (variant === "secondary") {
    // Starts Transparent, Hovers Teal
    defaultBg = "bg-transparent border-accent/40";
    hoverBg = "before:bg-accent hover:text-white";
    textColor = "text-text";
    hoverTextColor = "hover:text-white";
    iconBgHoverClass = "group-hover:bg-accent";
    iconColorClass = "group-hover:text-white text-accent";
    iconBorderClass = "border-accent/30 group-hover:border-white/30";
  } else {
    // Starts Teal/Emerald, Hovers Surface
    defaultBg = variant === "emerald" ? "bg-emerald-500 border-emerald-500" : "bg-accent border-accent";
    hoverBg = "before:bg-surface hover:text-text";
    textColor = "text-white";
    hoverTextColor = "hover:text-text";
    iconBgHoverClass = "group-hover:bg-surface";
    iconColorClass = "group-hover:text-text text-white";
    iconBorderClass = "border-white/30 group-hover:border-border";
  }

  return (
    <button
      type={type}
      onClick={onClick}
      className={`flex justify-center gap-2 items-center mx-auto shadow-xl text-xs font-black uppercase tracking-widest ${defaultBg} ${textColor} backdrop-blur-md isolation-auto before:absolute before:w-full before:transition-all before:duration-700 before:hover:w-full before:-left-full before:hover:left-0 before:rounded-full ${hoverBg} before:-z-10 before:aspect-square before:hover:scale-150 before:hover:duration-700 relative z-10 px-3.5 py-1.5 overflow-hidden border-2 rounded-full group ${className}`}
    >
      {children}
      <svg
        className={`w-6 h-6 justify-end group-hover:rotate-90 ${iconBgHoverClass} ${iconColorClass} ease-linear duration-300 rounded-full border ${iconBorderClass} group-hover:border-none p-1.5 rotate-45 flex-shrink-0 transition-all`}
        viewBox="0 0 16 19"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M7 18C7 18.5523 7.44772 19 8 19C8.55228 19 9 18.5523 9 18H7ZM8.70711 0.292893C8.31658 -0.0976311 7.68342 -0.0976311 7.29289 0.292893L0.928932 6.65685C0.538408 7.04738 0.538408 7.68054 0.928932 8.07107C1.31946 8.46159 1.95262 8.46159 2.34315 8.07107L8 2.41421L13.6569 8.07107C14.0474 8.46159 14.6805 8.46159 15.0711 8.07107C15.4616 7.68054 15.4616 7.04738 15.0711 6.65685L8.70711 0.292893ZM9 18L9 1H7L7 18H9Z"
          className="fill-current"
        />
      </svg>
    </button>
  );
}

// ─── Glitch Login/Logout Button ───────────────────────────────────────────────
function AuthButton({ onClick, label = "Log in" }: { onClick?: () => void, label?: string }) {
  const [glitching, setGlitching] = useState(false);
  const mag = useMagnetic(0.5);

  const trigger = () => {
    setGlitching(true);
    setTimeout(() => setGlitching(false), 540);
  };

  return (
    <>
      <style>{`
        @keyframes g1 { 0%,100%{transform:translateX(-3px) skewX(-2deg)} 50%{transform:translateX(3px) skewX(2deg)} }
        @keyframes g2 { 0%,100%{transform:translateX(3px) skewX(1deg)}  50%{transform:translateX(-3px) skewX(-1deg)} }
      `}</style>

      <motion.button
        ref={mag.ref as React.Ref<HTMLButtonElement>}
        style={{ x: mag.sx, y: mag.sy }}
        onMouseMove={mag.onMove}
        onMouseLeave={mag.onLeave}
        onMouseEnter={trigger}
        onClick={onClick}
        whileTap={{ scale: 0.93 }}
        className="relative group px-4 py-2 rounded-xl text-sm font-black tracking-widest uppercase
          border border-white/10 hover:border-accent/50 overflow-hidden
          text-muted hover:text-text transition-colors duration-200"
      >
        {/* hover fill */}
        <motion.span
          className="absolute inset-0 bg-accent/20 rounded-xl pointer-events-none z-[-1]"
          initial={{ opacity: 0 }}
          whileHover={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        />

        {/* scan-line sweep */}
        <span className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100
          bg-gradient-to-b from-transparent via-accent/10 to-transparent
          -translate-y-full group-hover:translate-y-full transition-transform duration-700 ease-in-out" />

        {/* RGB glitch layers */}
        {glitching && (
          <>
            <span className="absolute inset-0 flex items-center justify-center
              text-[var(--accent)] text-sm font-black tracking-widest uppercase
              pointer-events-none mix-blend-screen"
              style={{ clipPath: "polygon(0 28%,100% 28%,100% 52%,0 52%)", animation: "g1 0.18s steps(1) infinite" }}>
              {label}
            </span>
            <span className="absolute inset-0 flex items-center justify-center
              text-[var(--dim)] text-sm font-black tracking-widest uppercase
              pointer-events-none mix-blend-screen"
              style={{ clipPath: "polygon(0 56%,100% 56%,100% 78%,0 78%)", animation: "g2 0.18s steps(1) infinite" }}>
              {label}
            </span>
          </>
        )}

        <span className="relative z-10 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-accent flex-shrink-0" />
          <WaveText text={label} activeColor />
        </span>
      </motion.button>
    </>
  );
}

// ─── Sliding-pill nav with letter bounce on hover ─────────────────────────────
function SliderNav({
  links,
  onNavigate,
}: {
  links: { name: string; href: string }[];
  onNavigate: (href: string) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const pillX = useMotionValue(0);
  const pillW = useMotionValue(0);
  const springX = useSpring(pillX, { stiffness: 380, damping: 32 });
  const springW = useSpring(pillW, { stiffness: 380, damping: 32 });
  const [pillVisible, setPillVisible] = useState(false);

  const moveTo = (idx: number) => {
    const btn = btnRefs.current[idx];
    const container = containerRef.current;
    if (!btn || !container) return;
    const b = btn.getBoundingClientRect();
    const c = container.getBoundingClientRect();
    pillX.set(b.left - c.left);
    pillW.set(b.width);
  };

  return (
    <motion.div
      ref={containerRef}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.08,
            staggerDirection: 1, // Left to Right
          },
        },
      }}
      className="relative flex items-center gap-0.5"
    >
      {/* sliding pill background */}
      <AnimatePresence>
        {pillVisible && (
          <motion.span
            className="absolute top-0 bottom-0 rounded-lg bg-white/6 border border-white/10 pointer-events-none"
            style={{ x: springX, width: springW }}
            initial={{ opacity: 0, scaleX: 0.8 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={{ opacity: 0, scaleX: 0.8 }}
            transition={{ duration: 0.18 }}
          />
        )}
      </AnimatePresence>

      {links.map((link, i) => {
        const isActive = activeIdx === i;
        const isHovered = hoveredIdx === i;

        return (
          <motion.button
            key={link.name}
            ref={(el) => (btnRefs.current[i] = el)}
            variants={{
              hidden: { x: -25, opacity: 0 },
              visible: {
                x: 0,
                opacity: 1,
                transition: { type: "spring", stiffness: 200, damping: 22 },
              },
            }}
            onMouseEnter={() => {
              setPillVisible(true);
              setHoveredIdx(i);
              moveTo(i);
            }}
            onMouseLeave={() => {
              setHoveredIdx(null);
              if (activeIdx !== null) moveTo(activeIdx);
              else setPillVisible(false);
            }}
            onClick={() => {
              setActiveIdx(i);
              moveTo(i);
              onNavigate(link.href);
            }}
            className="group relative z-10 px-4 py-2 text-sm font-bold tracking-tight uppercase
              transition-colors duration-150"
            style={{ color: isHovered || isActive ? "var(--color-text)" : "var(--color-muted)" }}
          >
            {/* per-letter bounce & underline */}
            <span className="relative inline-flex overflow-hidden pb-1">
              {link.name.split("").map((ch, ci) => (
                <motion.span
                  key={ci}
                  className="inline-block"
                  animate={isHovered ? { y: [0, -4, 0] } : { y: 0 }}
                  transition={{ delay: ci * 0.03, duration: 0.34, ease: "easeInOut" }}
                >
                  {ch}
                </motion.span>
              ))}
              <span className="absolute bottom-0 left-0 w-full h-[2px] bg-accent origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out" />
            </span>

            {/* active accent dot */}
            {isActive && (
              <motion.span
                layoutId="nav-dot"
                className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
              />
            )}
          </motion.button>
        );
      })}
    </motion.div>
  );
}

// ─── Main Navbar ──────────────────────────────────────────────────────────────
export function LandingNavbar({
  hideLogin = false,
  hideJoinNow = false,
}: {
  hideLogin?: boolean;
  hideJoinNow?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isLoggedIn, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => { setIsMenuOpen(false); }, [location.pathname]);

  // delayed scroll-to after cross-page navigation
  useEffect(() => {
    const s = location.state as { scrollTo?: string } | null;
    if (!s?.scrollTo) return;
    const id = s.scrollTo;
    const t = setTimeout(() => {
      document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
      navigate(location.pathname, { replace: true, state: {} });
    }, 130);
    return () => clearTimeout(t);
  }, [location]);

  const navLinks = [
    { name: "Features", href: "#features" },
    { name: "CLI", href: "/cli" },
    { name: "Extension", href: "/extension" },
    { name: "Pricing", href: "/pricing" },
    { name: "FAQ", href: "/faq" },
    { name: "About", href: "/about" },
  ];

  const handleScrollTo = (href: string) => {
    setIsMenuOpen(false);
    if (href.startsWith("#")) {
      if (location.pathname !== "/") {
        navigate("/", { state: { scrollTo: href } });
        return;
      }
      document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(href);
    }
  };

  const glass =
    scrolled || isMenuOpen
      ? "bg-bg/75 backdrop-blur-2xl border-border/60 shadow-[0_1px_48px_rgba(0,0,0,0.4)]"
      : "bg-transparent border-transparent";

  return (
    <motion.nav
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: 0.15,
            delayChildren: 0.2,
            staggerDirection: 1, // Left to Right stagger
          },
        },
      }}
      className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 border-b ${glass}`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between py-2.5">

        {/* ── Logo ── */}
        <motion.div
          variants={{
            hidden: { x: -40, opacity: 0 },
            visible: {
              x: 0,
              opacity: 1,
              transition: { type: "spring", stiffness: 200, damping: 22 },
            },
          }}
        >
          <Link
            to="/"
            className="block"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <AnimatedLogo />
          </Link>
        </motion.div>

        {/* ── Desktop ── */}
        <motion.div
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.1,
                staggerDirection: 1, // Left to Right within desktop group
              },
            },
          }}
          className="hidden lg:flex items-center gap-8"
        >
          <SliderNav links={navLinks} onNavigate={handleScrollTo} />

          <motion.div
            variants={{
              hidden: { scaleY: 0, opacity: 0 },
              visible: { scaleY: 1, opacity: 1 },
            }}
            className="h-6 w-px bg-border"
          />

          <motion.div
            className="flex items-center gap-3"
            variants={{
              hidden: { x: -30, opacity: 0 },
              visible: {
                x: 0,
                opacity: 1,
                transition: { type: "spring", stiffness: 200, damping: 22 },
              },
            }}
          >
            <ThemeToggle />

            {isLoggedIn ? (
              <div className="flex items-center gap-3">
                <Link to="/dashboard">
                  <PremiumButton>
                    Dashboard
                  </PremiumButton>
                </Link>
                <AuthButton label="Log out" onClick={logout} />
              </div>
            ) : (
              <div className="flex items-center gap-3 ml-2">
                {!hideLogin && (
                  <Link to="/login">
                    <AuthButton label="Log in" />
                  </Link>
                )}
                {!hideJoinNow && (
                  <Link to="/signup">
                    <PremiumButton variant="secondary">
                      Join Now
                    </PremiumButton>
                  </Link>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* ── Mobile Toggle ── */}
        <motion.div
          variants={{
            hidden: { x: -30, opacity: 0 },
            visible: {
              x: 0,
              opacity: 1,
              transition: { type: "spring", stiffness: 200, damping: 22 },
            },
          }}
        >
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={() => setIsMenuOpen((v) => !v)}
            className="lg:hidden p-2 text-muted hover:text-text rounded-lg hover:bg-white/5 transition-colors"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isMenuOpen ? "x" : "m"}
                initial={{ rotate: -90, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 90, opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.2 }}
                className="block"
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </motion.div>
      </div>

      {/* ── Mobile Menu ── */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            key="mob"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden border-b border-border bg-bg/95 backdrop-blur-2xl"
          >
            <motion.div
              className="px-8 py-8 flex flex-col gap-1"
              initial="hidden"
              animate="show"
              variants={{
                show: { transition: { staggerChildren: 0.08, delayChildren: 0.06 } },
                hidden: {},
              }}
            >
              {navLinks.map((link, i) => (
                <motion.div
                  key={link.name}
                  variants={{
                    hidden: { x: -30, opacity: 0 },
                    show: { x: 0, opacity: 1, transition: { ease: [0.22, 1, 0.36, 1], duration: 0.42 } },
                  }}
                >
                  <button
                    onClick={() => handleScrollTo(link.href)}
                    className="group w-full flex items-center gap-4 py-3.5
                      border-b border-white/5 last:border-0"
                  >
                    <span className="text-accent/35 font-mono text-xs tabular-nums select-none">
                      0{i + 1}
                    </span>
                    <span className="relative text-2xl font-head font-800 uppercase tracking-tighter
                      text-muted group-hover:text-text transition-colors inline-flex gap-0 pb-1">
                      {link.name.split("").map((ch, ci) => (
                        <motion.span
                          key={ci}
                          className="inline-block"
                          whileHover={{ y: -4, color: "var(--accent)" }}
                          transition={{ delay: ci * 0.025, type: "spring", stiffness: 420 }}
                        >
                          {ch}
                        </motion.span>
                      ))}
                      <span className="absolute bottom-0 left-0 w-full h-[2px] bg-accent origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out" />
                    </span>
                    <ArrowRight className="ml-auto w-4 h-4 text-white/20 group-hover:text-accent
                      group-hover:translate-x-1 transition-all" />
                  </button>
                </motion.div>
              ))}

              <motion.div
                className="pt-6 flex flex-col gap-3"
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { delay: 0.36, duration: 0.4 } },
                }}
              >
                {isLoggedIn ? (
                  <>
                    <Link to="/dashboard" onClick={() => setIsMenuOpen(false)}>
                      <PremiumButton className="w-full !py-4 justify-center">
                        Dashboard
                      </PremiumButton>
                    </Link>
                    <button
                      onClick={() => { logout(); setIsMenuOpen(false); }}
                      className="w-full py-4 rounded-2xl border border-white/10 text-muted font-bold
                        hover:bg-white/5 transition-colors"
                    >
                      Log out
                    </button>
                  </>
                ) : (
                  <>
                    {!hideLogin && (
                      <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                        <AuthButton label="Log in" />
                      </Link>
                    )}
                    {!hideJoinNow && (
                      <Link to="/signup" onClick={() => setIsMenuOpen(false)}>
                        <PremiumButton variant="secondary" className="w-full !py-4 justify-center">
                          Join Now
                        </PremiumButton>
                      </Link>
                    )}
                  </>
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}