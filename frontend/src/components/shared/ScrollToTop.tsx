import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  // Disable Safari / browser automatic scroll restoration on route changes
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  const scrollToTopNow = () => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }

    // Instantly reset window, html, and body scroll coordinates
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
    }
    const root = document.getElementById("root");
    if (root) {
      root.scrollTop = 0;
    }
  };

  // 1. Reset immediately before browser paint
  useLayoutEffect(() => {
    scrollToTopNow();
  }, [pathname, search]);

  // 2. Repeated staggered frames to guarantee top position across lazy-loaded route chunk paints in Safari
  useEffect(() => {
    scrollToTopNow();

    const rafId = requestAnimationFrame(() => {
      scrollToTopNow();
    });

    const t1 = setTimeout(scrollToTopNow, 50);
    const t2 = setTimeout(scrollToTopNow, 150);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pathname, search]);

  return null;
}
