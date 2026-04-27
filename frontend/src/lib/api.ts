import axios from "axios";
import { auth } from "./auth";

const getBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL;
  
  // Smart fallback for production deployment
  if (typeof window !== "undefined" && window.location.hostname.includes("vercel.app")) {
    return "https://shieldsentinel-api-452794141095.us-central1.run.app";
  }
  
  return "http://localhost:8000";
};

export const API_URL = getBaseUrl();

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = auth.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      auth.logout();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  googleVerify: (credential: string) =>
    api.post("/auth/google/verify", { credential }),

  completeSignup: (
    google_id: string,
    password: string,
    confirm_password: string
  ) =>
    api.post("/auth/signup/complete", {
      google_id,
      password,
      confirm_password,
    }),

  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),

  logout: () =>
    api.post("/auth/logout"),

  me: () =>
    api.get("/auth/me"),

  checkPassword: (password: string) =>
    api.post("/auth/password/check", { password }),
};
