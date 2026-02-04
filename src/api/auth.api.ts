  import api, { setAuthToken } from "../api/api";
  import axios from "axios";
  import type { User } from "./user.api";

  /* ----------------------------- Types ------------------------------- */

  export interface LoginPayload {
    email: string;   // email (admin) | phone (mobile app later)
    password: string;
  }

  interface AuthResponse {
    token?: string;
    user: User;
  }

  /* ----------------------------- Token ------------------------------- */

  const TOKEN_KEY = "r45_holidays_auth_token";

  export function setToken(token: string | null) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      setAuthToken(token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setAuthToken(null);
    }
  }

  export function getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  export function clearToken() {
    setToken(null);
  }

  /* ----------------------------- API Calls ------------------------------- */

  export async function login(payload: LoginPayload): Promise<User> {
    try {
      const res = await api.post<AuthResponse>("/auth/login", payload);
      const { token, user } = res.data;

      if (token) setToken(token);
      return user;
    } catch (err) {
      if (axios.isAxiosError(err)) {
        throw new Error(
          err.response?.data?.message || "Login failed"
        );
      }
      throw err;
    }
  }

  export async function logout(): Promise<void> {
    clearToken();
  }

  export default {
    login,
    logout,
    setToken,
    getToken,
    clearToken,
  };
