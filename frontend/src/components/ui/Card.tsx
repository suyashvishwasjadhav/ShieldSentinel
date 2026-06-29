import { motion } from "framer-motion";
import { clsx } from "clsx";
import { useRef, useState } from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
  onClick?: () => void;
  hover?: boolean;
}

export function Card({
  children,
  className,
  glow = false,
  onClick,
  hover = false,
}: CardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [glowPos, setGlowPos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!glow || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setGlowPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <motion.div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={hover ? { y: -2 } : {}}
      className={clsx(
        // Base — works for both themes; CSS overrides take effect in light mode
        "relative bg-card rounded-xl overflow-hidden transition-all duration-200",
        // Dark theme border (visible white edge on dark bg)
        "border border-[var(--glass-border,rgba(255,255,255,0.06))]",
        hover && "hover:border-[var(--border-hover)]",
        onClick && "cursor-pointer",
        className
      )}
      style={{
        isolation: "isolate",
        boxShadow: "var(--glass-shadow, none)",
      }}
    >
      {glow && isHovered && (
        <div
          className="absolute pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(300px circle at ${glowPos.x}px ${glowPos.y}px, rgba(219,21,21,0.07), transparent 70%)`,
            inset: 0,
            zIndex: 0,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
