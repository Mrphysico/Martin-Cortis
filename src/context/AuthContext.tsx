import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode
} from "react";
import {
  getStoredSession,
  loginRequest,
  logoutRequest,
  otpLoginRequest,
  signupRequest,
  type AuthUser,
  type LoginPayload,
  type SignupPayload
} from "../lib/auth";

interface AuthContextValue {
  user: AuthUser | null;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  loginWithOtp: (identifier: string) => Promise<AuthUser>;
  signup: (payload: SignupPayload) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredSession());

  const login = useCallback(async (payload: LoginPayload) => {
    const session = await loginRequest(payload);
    setUser(session);
    return session;
  }, []);

  const loginWithOtp = useCallback(async (identifier: string) => {
    const session = await otpLoginRequest(identifier);
    setUser(session);
    return session;
  }, []);

  const signup = useCallback(async (payload: SignupPayload) => {
    const session = await signupRequest(payload);
    setUser(session);
    return session;
  }, []);

  const logout = useCallback(() => {
    logoutRequest();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, login, loginWithOtp, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
