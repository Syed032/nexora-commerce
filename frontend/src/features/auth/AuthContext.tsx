import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren
} from "react";
import { api, clearAuthStorage, getAuth, setAuth as storeAuth } from "../../api/client";
import type { AuthPayload, User } from "../../api/types";

type AuthContextValue = {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isReady: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [auth, setAuthState] = useState<AuthPayload | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const storedAuth = getAuth();
    const initializeAuth = async () => {
      if (storedAuth) {
        setAuthState(storedAuth);
        setIsReady(true);
        return;
      }

      const refreshed = await api.refresh().catch(() => null);
      if (refreshed) {
        persist({
          token: refreshed.token,
          expiresAtUtc: refreshed.expiresAtUtc,
          user: refreshed.user
        });
      }

      setIsReady(true);
    };

    void initializeAuth();
  }, []);

  const persist = (payload: AuthPayload) => {
    storeAuth(payload);
    setAuthState(payload);
  };

  const clearAuth = async () => {
    await api.logout().catch(() => undefined);

    storeAuth(null);
    clearAuthStorage();
    setAuthState(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user: auth?.user ?? null,
      token: auth?.token ?? null,
      isAuthenticated: Boolean(auth?.token),
      isReady,
      login: async (email, password) => {
        const response = await api.login(email, password);
        persist({
          token: response.token,
          expiresAtUtc: response.expiresAtUtc,
          user: response.user
        });
        return response.user;
      },
      register: async (fullName, email, password) => {
        const response = await api.register(fullName, email, password);
        persist({
          token: response.token,
          expiresAtUtc: response.expiresAtUtc,
          user: response.user
        });
        return response.user;
      },
      updateUser: (user) => {
        if (!auth) {
          return;
        }

        persist({
          ...auth,
          user
        });
      },
      logout: clearAuth
    }),
    [auth, isReady]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}
