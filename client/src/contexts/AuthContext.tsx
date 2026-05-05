import React, { createContext, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Cookies from "js-cookie";
import api from "@/lib/api";
import { initSocket, disconnectSocket } from "@/lib/socket";
import type { ApiResponse, ICheckAuthRes, ILoginRes, IUser } from "@/types";
import {
  AUTH_TOKEN_COOKIE,
  AUTH_USER_COOKIE,
  getCookie,
  setCookie,
} from "@/lib/cookies";
import { toast } from "sonner";
import { handleErrRes } from "@/utils/handleErrRes";

interface AuthContextValue {
  user: IUser | null;
  isAuthenticated: boolean;
  login: (data: { email: string; password: string }) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
  updateProfile: (data: {
    name: string;
    bio?: string;
    avatarFile?: File | null;
  }) => Promise<void>;
  onlineUsers: string[];
  error: string | null;
  isLoading?: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [token, setToken] = useState<string | null>(() =>
    getCookie(AUTH_TOKEN_COOKIE)
  );
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<IUser | null>(() => {
    try {
      const raw = getCookie(AUTH_USER_COOKIE);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let isActive = true;
    const restoreSession = async () => {
      if (!token) {
        if (isActive) setIsLoading(false);
        return;
      }
      const storedToken = getCookie(AUTH_TOKEN_COOKIE);
      const storedUser = (() => {
        try {
          const raw = getCookie(AUTH_USER_COOKIE);
          return raw ? JSON.parse(raw) : null;
        } catch {
          return null;
        }
      })();

      if (!storedToken) {
        if (isActive) setIsLoading(false);
        return;
      }

      if (isActive) {
        // setToken(storedToken);
        if (storedUser) {
          setUser(storedUser);
        }
      }

      try {
        const response = (
          await api.post<ApiResponse<ICheckAuthRes>>("/auth/check-auth")
        ).data;
        const currentUser = response.data?.user;

        if (!isActive) return;

        if (!response.data?.auth || !currentUser) {
          setUser(null);
          Cookies.remove(AUTH_TOKEN_COOKIE);
          Cookies.remove(AUTH_USER_COOKIE);
          disconnectSocket();
          return;
        }
        setCookie(AUTH_USER_COOKIE, JSON.stringify(currentUser), {});
        setUser(currentUser);
        const io = initSocket(currentUser._id);
        io.on("onlineUsers", (payload) => {
          setOnlineUsers(payload);
        });
      } catch {
        if (!isActive) return;
        setUser(null);
        Cookies.remove(AUTH_TOKEN_COOKIE);
        Cookies.remove(AUTH_USER_COOKIE);
        disconnectSocket();
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      isActive = false;
    };
  }, [token]);

  const loginMutation = useMutation({
    mutationFn: (payload: { email: string; password: string }) =>
      api.post<ApiResponse<ILoginRes>>("/auth/login", payload),
    onSuccess: (res) => {
      if (!res.data.success) {
        toast.error(res.data.message || "Login failed");
        return;
      }
      toast.success("Login successful");
      const token = res.data?.data?.token;
      const userData = res.data?.data?.user;
      if (token) setCookie(AUTH_TOKEN_COOKIE, token, { maxAgeDays: 7 });
      if (userData) {
        setCookie(AUTH_USER_COOKIE, JSON.stringify(userData), {
          maxAgeDays: 7,
        });
        setUser(userData);
      }
      if (userData?._id) initSocket(userData._id);
      window.location.href = "/";
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || "An error occurred during login");
      handleErrRes(err.response?.data);
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: { name: string; email: string; password: string }) =>
      api.post<ApiResponse<ILoginRes>>("/auth/register", payload),
    onSuccess: (res) => {
      if (!res.data.success) {
        toast.error(res.data.message || "Registration failed");
        return;
      }
      const token = res.data?.data?.token;
      const userData = res.data?.data?.user;
      if (token) setCookie(AUTH_TOKEN_COOKIE, token, { maxAgeDays: 7 });
      if (userData) {
        setCookie(AUTH_USER_COOKIE, JSON.stringify(userData), {
          maxAgeDays: 7,
        });
        setUser(userData);
      }
      if (userData?._id) initSocket(userData._id);
      toast.success("Registration successful");
      window.location.href = "/";
    },
    onError: (err: any) => {
      setError(
        err.response?.data?.message || "An error occurred during registration"
      );
      handleErrRes(err.response?.data);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => {
      clearSession();
      toast.success("Logged out successfully");
    },
    onError: () => {
      clearSession();
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (payload: {
      name: string;
      bio?: string;
      avatarFile?: File | null;
    }) => {
      const form = new FormData();
      form.append("name", payload.name);

      if (payload.bio !== undefined) {
        form.append("bio", payload.bio);
      }

      if (payload.avatarFile) {
        form.append("avatar", payload.avatarFile);
      }

      return api.put<ApiResponse<IUser>>("/users/profile", form, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
    },
    onSuccess: (res) => {
      if (!res.data.success || !res.data.data) {
        toast.error(res.data.message || "Failed to update profile");
        return;
      }

      setUser(res.data.data);
      setCookie(AUTH_USER_COOKIE, JSON.stringify(res.data.data), {
        maxAgeDays: 7,
      });

      toast.success("Profile updated successfully");
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || "Failed to update profile");
      handleErrRes(err.response?.data);
    },
  });

  const login = async (data: { email: string; password: string }) => {
    await loginMutation.mutateAsync(data);
  };

  const register = async (data: {
    name: string;
    email: string;
    password: string;
  }) => {
    await registerMutation.mutateAsync(data);
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
    window.location.href = "/login";
  };

  const updateProfile = async (data: {
    name: string;
    bio?: string;
    avatarFile?: File | null;
  }) => {
    await updateProfileMutation.mutateAsync(data);
  };

  const clearSession = () => {
    Cookies.remove(AUTH_TOKEN_COOKIE);
    Cookies.remove(AUTH_USER_COOKIE);
    setUser(null);
    setToken(null);
    setOnlineUsers([]);
    disconnectSocket();
  };

  const value: AuthContextValue = {
    user,
    isAuthenticated: !!user && !!getCookie(AUTH_TOKEN_COOKIE),
    login,
    register,
    logout,
    updateProfile,
    onlineUsers,
    error,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
