
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import { signOut } from "next-auth/react";
import API from "@/services/api";

interface User {
  _id: string;
  username: string;
  email?: string;
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => void;
  authenticateWithToken: (token: string) => Promise<void>;
}

interface AuthSession {
  connectxToken?: string;
  connectxUser?: User;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      try {
        const sessionResponse = await fetch("/api/auth/session", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!sessionResponse.ok) {
          throw new Error("Unable to retrieve authentication session.");
        }

        const session =
          (await sessionResponse.json()) as AuthSession | null;

        if (!session?.connectxToken) {
          localStorage.removeItem("connectx_token");
          if (active) setUser(null);
          return;
        }

        localStorage.setItem("connectx_token", session.connectxToken);

        const response = await API.get("/users/me");

        if (active) {
          setUser(response.data.user);
        }
      } catch (error) {
        console.error("Authentication check failed:", error);
        localStorage.removeItem("connectx_token");

        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, []);

  const authenticateWithToken = async (token: string) => {
    localStorage.setItem("connectx_token", token);

    try {
      const response = await API.get("/users/me");
      setUser(response.data.user);
    } catch (error) {
      localStorage.removeItem("connectx_token");
      setUser(null);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem("connectx_token");
    setUser(null);
    void signOut({ redirect: true, callbackUrl: "/login" });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        logout,
        authenticateWithToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
