import axios from "axios";

export const TOKEN_STORAGE_KEY = "cirs-token";

// In browser environments, if the user navigates via 127.0.0.1 (common in Firefox
// on Windows to avoid IPv6 ::1 loopback hangs), adapt the API base URL to match
// the active hostname so connections succeed instantly without IPv6 timeouts.
const resolveApiBaseUrl = () => {
  const configured = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api";
  if (typeof window !== "undefined" && window.location.hostname === "127.0.0.1") {
    return configured.replace("://localhost:", "://127.0.0.1:");
  }
  return configured;
};

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (typeof window !== "undefined" && window.location.hostname === "127.0.0.1") {
    if (config.baseURL && config.baseURL.includes("://localhost:")) {
      config.baseURL = config.baseURL.replace("://localhost:", "://127.0.0.1:");
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    return Promise.reject(error);
  }
);
