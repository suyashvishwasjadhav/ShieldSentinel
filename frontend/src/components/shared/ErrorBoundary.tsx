import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Navbar } from "../post_login/Navbar";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    // Automatically recover from chunk load and dynamic import failures when a new deployment replaces asset files
    const isChunkFailure = /failed to fetch dynamically imported module|importing a module script failed/i;
    if (error?.message && isChunkFailure.test(error.message)) {
      window.location.reload();
    }
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bg">
          <Navbar />
          <div className="pt-32 max-w-xl mx-auto px-4 text-center">
            <div className="bg-card border border-[rgba(255,255,255,0.08)] rounded-3xl p-12 shadow-card">
              <div className="w-16 h-16 bg-danger/10 border border-danger/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-8 h-8 text-danger" />
              </div>
              <h1 className="text-xl font-head font-bold text-text mb-2">Something went wrong</h1>
              <p className="text-muted mb-8 text-sm leading-relaxed">
                An unexpected error occurred while rendering this page. This could be due to a theme mismatch or a temporary network issue.
              </p>
              <div className="bg-surface/50 border border-[rgba(255,255,255,0.06)] rounded-xl p-3 mb-8 text-left overflow-auto max-h-32">
                 <p className="text-xs font-mono text-danger">
                   {this.state.error?.message || "Unknown error"}
                 </p>
              </div>
              <button
                onClick={() => window.location.reload()}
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

    return this.props.children;
  }
}
