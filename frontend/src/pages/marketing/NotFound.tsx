import { Link } from "react-router-dom";
import { Shield, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-bg flex items-center
                    justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="text-8xl font-head font-bold
                        text-[rgba(255,255,255,0.04)]
                        select-none mb-8">
          404
        </div>
        <Shield className="w-16 h-16 text-muted mx-auto mb-4" />
        <h1 className="text-2xl font-head font-bold text-text">
          Page not found
        </h1>
        <p className="text-muted mt-2 mb-8">
          The page you are looking for does not exist.
        </p>
        <Link to="/"
          className="inline-flex items-center gap-2
                     text-accent hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>
      </motion.div>
    </div>
  );
}
