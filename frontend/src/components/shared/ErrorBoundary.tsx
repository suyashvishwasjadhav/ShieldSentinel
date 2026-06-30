import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Navbar } from "../post_login/Navbar";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  autoReloading: boolean;
}

/** Errors that indicate a stale JS chunk — new deploy replaced the file hashes */
const STALE_CHUNK_RE =
  /failed to fetch dynamically imported module|importing a module script failed|is not a valid javascript mime type|unexpected token '<'|error loading chunk/i;

function hardReload() {
  // Append a cache-buster so the browser fetches a fresh index.html
  const url = new URL(window.location.href);
  url.searchParams.set("_cb", Date.now().toString());
  window.location.replace(url.toString());
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    autoReloading: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);

    // Automatically hard-reload on stale-chunk / MIME-type errors
    if (error?.message && STALE_CHUNK_RE.test(error.message)) {
      this.setState({ autoReloading: true });
      // Give the browser 800ms to paint the "reloading…" state, then hard reload
      setTimeout(hardReload, 800);
    }
  }

  public render() {
    if (!this.state.hasError) return this.props.children;

    const isStaleChunk =
      this.state.error?.message &&
      STALE_CHUNK_RE.test(this.state.error.message);

    if (this.state.autoReloading || isStaleChunk) {
      // Silent auto-recovery screen — no scary red error shown
      return (
        <div
          className="min-h-screen flex flex-col items-center justify-center gap-4"
          style={{ background: "var(--bg)" }}
        >
          <div className="w-10 h-10 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <p className="text-sm text-muted font-medium">
            New version available — refreshing…
          </p>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-bg">
        <Navbar />
        <div className="pt-32 max-w-xl mx-auto px-4 text-center">
          <div className="bg-card border border-[rgba(255,255,255,0.08)] rounded-3xl p-12 shadow-card">
            <div className="w-16 h-16 bg-danger/10 border border-danger/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-danger" />
            </div>
            <h1 className="text-xl font-head font-bold text-text mb-2">
              Something went wrong
            </h1>
            <p className="text-muted mb-8 text-sm leading-relaxed">
              An unexpected error occurred while rendering this page.
              Try refreshing — if the issue persists, please contact support.
            </p>
            <button
              onClick={hardReload}
              className="w-full py-3 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-all flex items-center justify-center gap-2"
            >
              <RefreshCcw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      </div>
    );
  }
}
