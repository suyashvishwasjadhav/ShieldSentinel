import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import App from "./App";
import { ErrorBoundary } from "./components/shared/ErrorBoundary";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "disabled-google-client-id";

ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
).render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <ThemeProvider>
            <AuthProvider>
              <ErrorBoundary>
                <App />
                <SpeedInsights />
                <Toaster
                  position="bottom-right"
                  toastOptions={{
                    style: {
                      background: "var(--surface)",
                      color: "var(--text)",
                      border: "1px solid rgba(var(--accent-rgb), 0.2)",
                      fontFamily: "Inter, sans-serif",
                      fontSize: "14px",
                    },
                    success: {
                      iconTheme: {
                        primary: "var(--accent)",
                        secondary: "var(--surface)",
                      },
                      duration: 3000,
                    },
                    error: {
                      iconTheme: {
                        primary: "var(--danger)",
                        secondary: "var(--surface)",
                      },
                      duration: 4000,
                    },
                  }}
                />
              </ErrorBoundary>
            </AuthProvider>
          </ThemeProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  </React.StrictMode>
);
