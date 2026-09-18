import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { Shield, Menu, X, ArrowRight, ArrowUpRight, LayoutDashboard, Zap } from "lucide-react";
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
      const tl = gsap.timeline({ delay: 0.1 });

      gsap.set(shieldRef.current, {
        scale: 0.8,
        opacity: 0,
        rotate: -20,
      });

      gsap.set(textRef.current, {
        x: -16,
        opacity: 0,
      });

      tl.to(shieldRef.current, {
        scale: 1,
        opacity: 1,
        rotate: 0,
        duration: 0.5,
        ease: "back.out(1.7)",
      })
      .to(textRef.current, {
        x: 0,
        opacity: 1,
        duration: 0.45,
        ease: "power2.out",
      }, "-=0.15");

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
          border border-accent/40 relative z-20 shrink-0"
      >
        <Shield className="w-5 h-5 text-accent drop-shadow-[0_0_8px_rgba(var(--accent-rgb),0.5)]" />
      </motion.div>

      <div className="overflow-hidden">
        <div
          ref={textRef}
          className="text-xl font-head font-900 tracking-tighter text-text flex relative z-10 whitespace-nowrap"
        >
          <span>Shield</span>
          <span className="text-accent italic ml-0.5">Sentinel</span>
        </div>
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
          className={`inline-block transition-colors duration-200 ${
            activeColor && hovered && i % 3 === 0 ? "text-accent" : ""
          }`}
          animate={hovered ? { y: [0, -5, 0] } : { y: 0 }}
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

// ─── Unique Animated Navbar Button (Unified Design Language) ──────────────────
function NavbarAuthButton({
  label,
  variant = "primary",
  onClick,
  icon,
  className = "",
}: {
  label: string;
  variant?: "primary" | "secondary";
  onClick?: () => void;
  icon?: React.ReactNode;
  className?: string;
}) {
  const isPrimary = variant === "primary";
  const mag = useMagnetic(0.3);

  return (
    <motion.button
      ref={mag.ref as React.Ref<HTMLButtonElement>}
      style={{ x: mag.sx, y: mag.sy }}
      onMouseMove={mag.onMove}
      onMouseLeave={mag.onLeave}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative group inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider overflow-hidden select-none whitespace-nowrap flex-nowrap transition-all duration-300 ${
        isPrimary
          ? "bg-gradient-to-r from-accent via-[#e62020] to-accent text-white shadow-[0_0_18px_rgba(var(--accent-rgb),0.35)] hover:shadow-[0_0_28px_rgba(var(--accent-rgb),0.6)] border border-white/25"
          : "bg-surface/70 backdrop-blur-md border border-border text-text hover:border-accent/50 hover:bg-accent/10 hover:text-accent shadow-sm"
      } ${className}`}
    >
      {/* Moving light beam / shimmer sweep across the button */}
      <span className="absolute inset-0 w-[200%] -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

      {/* Subtle pulse border highlight for primary */}
      {isPrimary && (
        <span className="absolute inset-0 rounded-full border border-white/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      )}

      {/* Label text - strictly whitespace-nowrap */}
      <span className="relative z-10 whitespace-nowrap">{label}</span>

      {/* Animated icon */}
      <span className="relative z-10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5">
        {icon ? (
          icon
        ) : isPrimary ? (
          <ArrowUpRight className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform duration-300" />
        ) : (
          <ArrowRight className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 transition-opacity duration-300" />
        )}
      </span>
    </motion.button>
  );
}

// ─── Sliding-pill nav with letter bounce on hover ─────────────────────────────
function SliderNav({
  links,
  currentPath,
  onNavigate,
}: {
  links: { name: string; href: string }[];
  currentPath: string;
  onNavigate: (href: string) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const activeIdx = links.findIndex((l) => {
    if (l.href.startsWith("#")) {
      return currentPath === "/" && window.location.hash === l.href;
    }
    return currentPath === l.href;
  });

  const pillX = useMotionValue(0);
  const pillW = useMotionValue(0);
  const springX = useSpring(pillX, { stiffness: 380, damping: 32 });
  const springW = useSpring(pillW, { stiffness: 380, damping: 32 });
  const [pillVisible, setPillVisible] = useState(false);

  const moveTo = (idx: number) => {
    const el = linkRefs.current[idx];
    const container = containerRef.current;
    if (!el || !container) return;
    const b = el.getBoundingClientRect();
    const c = container.getBoundingClientRect();
    pillX.set(b.left - c.left);
    pillW.set(b.width);
  };

  useEffect(() => {
    if (activeIdx !== -1 && linkRefs.current[activeIdx]) {
      moveTo(activeIdx);
      setPillVisible(true);
    } else {
      setPillVisible(false);
    }
  }, [activeIdx, currentPath]);

  return (
    <div
      ref={containerRef}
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
          <Link
            key={link.name}
            to={link.href.startsWith("#") ? `/${link.href}` : link.href}
            ref={(el) => (linkRefs.current[i] = el)}
            onMouseEnter={() => {
              setPillVisible(true);
              setHoveredIdx(i);
              moveTo(i);
            }}
            onMouseLeave={() => {
              setHoveredIdx(null);
              if (activeIdx !== -1) moveTo(activeIdx);
              else setPillVisible(false);
            }}
            onClick={(e) => {
              if (link.href.startsWith("#")) {
                e.preventDefault();
                onNavigate(link.href);
              }
            }}
            className="group relative z-10 px-3 xl:px-4 py-2 text-xs xl:text-sm font-bold tracking-tight uppercase transition-colors duration-150 inline-block"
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
          </Link>
        );
      })}
    </div>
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
            staggerDirection: 1,
          },
        },
      }}
      className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 border-b ${glass}`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between flex-nowrap py-2.5">

        {/* ── Logo ── */}
        <div className="shrink-0">
          <Link
            to="/"
            className="block"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <AnimatedLogo />
          </Link>
        </div>

        {/* ── Desktop ── */}
        <motion.div
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.1,
                staggerDirection: 1,
              },
            },
          }}
          className="hidden lg:flex items-center gap-4 xl:gap-8"
        >
          <SliderNav links={navLinks} currentPath={location.pathname} onNavigate={handleScrollTo} />

          <motion.div
            variants={{
              hidden: { scaleY: 0, opacity: 0 },
              visible: { scaleY: 1, opacity: 1 },
            }}
            className="h-6 w-px bg-border shrink-0"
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
            <div className="shrink-0 flex items-center">
              <ThemeToggle />
            </div>

            {isLoggedIn ? (
              <div className="w-[230px] shrink-0 flex items-center justify-end gap-2.5 ml-2 whitespace-nowrap">
                <Link to="/dashboard">
                  <NavbarAuthButton
                    label="Dashboard"
                    variant="primary"
                    icon={<LayoutDashboard className="w-3.5 h-3.5" />}
                  />
                </Link>
                <NavbarAuthButton label="Log out" variant="secondary" onClick={logout} />
              </div>
            ) : (
              <div className="w-[230px] shrink-0 flex items-center justify-end gap-2.5 ml-2 whitespace-nowrap">
                {!(hideLogin || location.pathname === "/login") && (
                  <Link to="/login">
                    <NavbarAuthButton label="Log in" variant="secondary" />
                  </Link>
                )}
                {!(hideJoinNow || location.pathname === "/signup") && (
                  <Link to="/signup">
                    <NavbarAuthButton label="Join Now" variant="primary" />
                  </Link>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>

        {/* ── Mobile Toggle ── */}
        <div className="lg:hidden shrink-0 flex items-center gap-3">
          <ThemeToggle />
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={() => setIsMenuOpen((v) => !v)}
            className="p-2 text-muted hover:text-text rounded-lg hover:bg-white/5 transition-colors"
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
        </div>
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
                  <Link
                    to={link.href.startsWith("#") ? `/${link.href}` : link.href}
                    onClick={(e) => {
                      if (link.href.startsWith("#")) {
                        e.preventDefault();
                        handleScrollTo(link.href);
                      } else {
                        setIsMenuOpen(false);
                      }
                    }}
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
                  </Link>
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
                      <NavbarAuthButton
                        label="Dashboard"
                        variant="primary"
                        icon={<LayoutDashboard className="w-4 h-4" />}
                        className="w-full !py-3.5"
                      />
                    </Link>
                    <NavbarAuthButton
                      label="Log out"
                      variant="secondary"
                      onClick={() => { logout(); setIsMenuOpen(false); }}
                      className="w-full !py-3.5"
                    />
                  </>
                ) : (
                  <>
                    {!hideLogin && (
                      <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                        <NavbarAuthButton label="Log in" variant="secondary" className="w-full !py-3.5" />
                      </Link>
                    )}
                    {!hideJoinNow && (
                      <Link to="/signup" onClick={() => setIsMenuOpen(false)}>
                        <NavbarAuthButton label="Join Now" variant="primary" className="w-full !py-3.5" />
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