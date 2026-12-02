import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  WRONG_STORE_ACCOUNT_ERROR,
  enterDemoSession,
  getAuthState,
  signInAdmin,
  signOutAdmin,
  subscribeAuthChanges,
  type AuthState,
} from "@/services/authService";

interface AuthContextValue {
  authState: AuthState;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthState>;
  signOut: () => Promise<void>;
  enterDemo: () => AuthState;
}

const initialAuthState: AuthState = {
  authenticated: false,
  email: "",
  userId: null,
  mode: isSupabaseConfigured ? "supabase" : "demo",
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(initialAuthState);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void getAuthState()
      .then((state) => {
        if (!active) return;
        setAuthState(state);
        if (state.unauthorizedStore) {
          toast.error(WRONG_STORE_ACCOUNT_ERROR, { id: "wrong-store-account" });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = subscribeAuthChanges((state) => {
      if (!active) return;
      setAuthState(state);
      setLoading(false);
      if (state.unauthorizedStore) {
        toast.error(WRONG_STORE_ACCOUNT_ERROR, { id: "wrong-store-account" });
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await signInAdmin(email, password);
    setAuthState(next);
    setLoading(false);
    return next;
  }, []);

  const signOut = useCallback(async () => {
    await signOutAdmin();
    setAuthState({
      authenticated: false,
      email: "",
      userId: null,
      mode: isSupabaseConfigured ? "supabase" : "demo",
    });
  }, []);

  const enterDemo = useCallback(() => {
    const next = enterDemoSession();
    setAuthState(next);
    setLoading(false);
    return next;
  }, []);

  return (
    <AuthContext.Provider value={{ authState, loading, signIn, signOut, enterDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser utilizado dentro de um AuthProvider.");
  }
  return ctx;
}
