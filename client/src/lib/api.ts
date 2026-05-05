import axios from "axios";
import { AUTH_TOKEN_COOKIE, getCookie } from "./cookies";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach token from cookie for every request
api.interceptors.request.use((config) => {
  const token = getCookie(AUTH_TOKEN_COOKIE);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
