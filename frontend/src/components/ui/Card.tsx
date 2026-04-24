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
        "relative bg-card border border-[rgba(255,255,255,0.06)]",
        "rounded-xl overflow-hidden transition-colors duration-200",
        hover && "hover:border-[rgba(255,255,255,0.12)]",
        onClick && "cursor-pointer",
        className
      )}
      style={{ isolation: "isolate" }}
    >
      {glow && isHovered && (
        <div
          className="absolute pointer-events-none
                     transition-opacity duration-300"
          style={{
            background: `radial-gradient(300px circle at
              ${glowPos.x}px ${glowPos.y}px,
              rgba(99,102,241,0.08), transparent 70%)`,
            inset: 0,
            zIndex: 0,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}
