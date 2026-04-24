import { motion } from "framer-motion";
import { Shield, Sun, Moon } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  
  const isDark = theme === "dark";

  return (
    <motion.button
      onClick={toggleTheme}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-border shadow-sm overflow-hidden group transition-colors hover:border-accent/40 hover:bg-accent-dim"
    >
      <motion.div
        className="absolute inset-0 flex items-center justify-center text-accent"
        initial={false}
        animate={{
          scale: isDark ? 1 : 0,
          opacity: isDark ? 1 : 0,
          rotate: isDark ? 0 : -90,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        {/* Dark Mode Icon - Shield/Moon blend concept or simple Shield */}
        <Shield className="w-5 h-5 fill-accent/20" />
      </motion.div>

      <motion.div
        className="absolute inset-0 flex items-center justify-center text-accent"
        initial={false}
        animate={{
          scale: isDark ? 0 : 1,
          opacity: isDark ? 0 : 1,
          rotate: isDark ? 90 : 0,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        {/* Light Mode Icon - Sun */}
        <Sun className="w-5 h-5" />
      </motion.div>
    </motion.button>
  );
}
