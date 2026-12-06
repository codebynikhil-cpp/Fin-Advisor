import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { clearStoredAuthToken, getCurrentUser, getStoredAuthToken, logout as logoutRequest } from "@/lib/api";

interface AuthContextValue {
  user: { email: string; name: string } | null;
  loading: boolean;
  setAuthUser: (nextUser: { email: string; name: string } | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      if (!isMounted) {
        return;
      }

      const token = getStoredAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      const currentUser = await getCurrentUser().catch(() => null);
      if (!currentUser) {
        clearStoredAuthToken();
      }

      setUser(currentUser);
      setLoading(false);
    };

    bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      setAuthUser: (nextUser: { email: string; name: string } | null) => {
        setUser(nextUser);
      },
      signOut: async () => {
        await logoutRequest().catch(() => undefined);
        clearStoredAuthToken();
        setUser(null);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
