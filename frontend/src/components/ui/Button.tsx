import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { forwardRef } from "react";

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" |
            "ghost" | "outline";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    variant = "primary",
    size = "md",
    loading = false,
    icon,
    iconPosition = "left",
    children,
    className,
    disabled,
    ...props
  }, ref) => {

    const base = "inline-flex items-center justify-center gap-2 " +
      "font-body font-medium rounded-lg transition-all " +
      "duration-200 cursor-pointer select-none " +
      "focus:outline-none focus:ring-2 focus:ring-accent " +
      "focus:ring-offset-2 focus:ring-offset-bg " +
      "disabled:opacity-50 disabled:cursor-not-allowed";

    const variants = {
      primary:   "bg-accent hover:bg-accent-hover text-white " +
                 "shadow-accent hover:shadow-accent-lg",
      secondary: "bg-card hover:bg-card-hover text-text " +
                 "border border-[rgba(255,255,255,0.08)] " +
                 "hover:border-[rgba(255,255,255,0.15)]",
      danger:    "bg-danger/10 hover:bg-danger/20 " +
                 "text-danger border border-danger/30",
      ghost:     "hover:bg-card text-muted hover:text-text",
      outline:   "border border-accent/40 text-accent " +
                 "hover:bg-accent/10",
    };

    const sizes = {
      xs: "px-2.5 py-1 text-[11px]",
      sm: "px-3 py-1.5 text-sm",
      md: "px-4 py-2 text-sm",
      lg: "px-6 py-3 text-base",
    };

    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: disabled || loading ? 1 : 1.01 }}
        whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
        className={clsx(base, variants[variant],
                        sizes[size], className)}
        disabled={disabled || loading}
        {...(props as any)}
      >
        {loading && (
          <Loader2 className="w-4 h-4 animate-spin" />
        )}
        {!loading && icon && iconPosition === "left" && icon}
        {children}
        {!loading && icon && iconPosition === "right" && icon}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
