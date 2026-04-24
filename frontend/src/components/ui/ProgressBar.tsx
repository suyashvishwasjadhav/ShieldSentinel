import { motion } from "framer-motion";
import { clsx } from "clsx";

interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  color?: "accent" | "success" | "danger" | "warning";
  showLabel?: boolean;
  animated?: boolean;
  height?: "sm" | "md" | "lg";
}

const COLORS = {
  accent:  "bg-accent",
  success: "bg-success",
  danger:  "bg-danger",
  warning: "bg-warning",
};

const HEIGHTS = {
  sm: "h-1",
  md: "h-2",
  lg: "h-3",
};

export function ProgressBar({
  value,
  max = 100,
  className,
  color = "accent",
  showLabel = false,
  animated = true,
  height = "md",
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={clsx("w-full", className)}>
      {showLabel && (
        <div className="flex justify-between mb-1">
          <span className="text-xs text-muted">Progress</span>
          <span className="text-xs text-text font-mono">
            {Math.round(pct)}%
          </span>
        </div>
      )}
      <div className={clsx(
        "w-full bg-surface rounded-full overflow-hidden",
        HEIGHTS[height],
      )}>
        <motion.div
          className={clsx(
            "h-full rounded-full",
            COLORS[color],
            animated && "relative overflow-hidden",
          )}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          {animated && pct > 0 && pct < 100 && (
            <div className="absolute inset-0 bg-gradient-to-r
                            from-transparent via-white/20
                            to-transparent animate-shimmer" />
          )}
        </motion.div>
      </div>
    </div>
  );
}
