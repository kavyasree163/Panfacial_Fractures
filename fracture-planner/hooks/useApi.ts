import { useAuth } from "@/context/AuthContext";

// In development, point to local API server. Set EXPO_PUBLIC_API_URL in .env to override.
const DEFAULT_API = "http://localhost:3000/api";

export function useApi() {
  const { token } = useAuth();
  const BASE = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API;

  async function apiFetch(path: string, options: RequestInit = {}) {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: "Request failed" }));
      throw new Error(err.message || "Request failed");
    }
    return res.json();
  }

  return { apiFetch, BASE, token };
}
