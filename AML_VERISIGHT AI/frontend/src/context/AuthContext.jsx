import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem("verisight_token");
      const saved = localStorage.getItem("verisight_user");

      if (token && saved) {
        try {
          setUser(JSON.parse(saved));
          // Optionally verify token with backend here
        } catch {
          localStorage.removeItem("verisight_token");
          localStorage.removeItem("verisight_user");
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (username, password) => {
    try {
      const res = await api.post("/auth/login", { username, password });
      const data = res.data;

      const userData = {
        id: data.user_id,
        username: data.username,
        role: data.role,
        class_ids: data.class_ids
      };

      // Set storage BEFORE state to ensure sync
      localStorage.setItem("verisight_token", data.access_token);
      localStorage.setItem("verisight_user", JSON.stringify(userData));

      setUser(userData);
      return userData;
    } catch (err) {
      throw err;
    }
  };

  const signup = async (username, email, password) => {
    const res = await api.post("/auth/signup", { username, email, password });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("verisight_token");
    localStorage.removeItem("verisight_user");
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await api.get("/auth/me");
      const data = res.data;
      const userData = {
        id: data.id,
        username: data.username,
        role: data.role,
        class_ids: data.class_ids,
        class_names: data.class_names,
        email: data.email
      };
      localStorage.setItem("verisight_user", JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch {
      logout();
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signup, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
