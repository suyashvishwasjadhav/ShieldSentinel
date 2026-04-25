import { motion, AnimatePresence } from "framer-motion";
import { useState, ReactNode } from "react";

interface TooltipProps {
  content: string;
  children: ReactNode;
  delay?: number;
}

export function Tooltip({ content, children, delay = 0 }: TooltipProps) {
  const [show, setShow] = useState(false);

  return (
    <div 
      className="relative inline-block w-full"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            transition={{ duration: 0.1, delay }}
            className="absolute z-[100] left-0 bottom-full mb-2 
                       px-3 py-1.5 bg-card border border-[rgba(255,255,255,0.1)] 
                       rounded-lg shadow-xl whitespace-nowrap pointer-events-none"
          >
            <p className="text-[11px] font-mono text-text">{content}</p>
            <div className="absolute top-full left-4 -translate-y-1/2 w-2 h-2 
                            bg-card border-r border-b border-[rgba(255,255,255,0.1)] 
                            rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
