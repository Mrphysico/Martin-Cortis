import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthShell } from "../components/AuthShell";
import { beginOAuthLogin, validateIdentifier } from "../lib/auth";
import type { AuthSession } from "../types";

interface LocationState {
  from?: { pathname?: string; search?: string; hash?: string } | string;
}

function resolveRedirectTarget(state: LocationState | null): string {
  const raw = state?.from;
  const path =
    typeof raw === "string"
      ? raw
      : raw?.pathname
        ? `${raw.pathname}${raw.search || ""}${raw.hash || ""}`
        : "/";
  if (!path || path === "/login" || path === "/signup") {
    return "/";
  }
  return path;
}

export function LoginPage() {
  const { user, login, requestOtp, loginWithOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [identifierTouched, setIdentifierTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // One-Time Code flow
  const [otpVisible, setOtpVisible] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpTouched, setOtpTouched] = useState(false);

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);
  const oauthError = new URLSearchParams(location.search).get("oauth_error");

  useEffect(() => {
    document.title = "Log In — MARTIN CORTIS";
  }, []);

  useEffect(() => {
    if (oauthError) {
      setFormError(oauthError);
    }
  }, [oauthError]);

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;
  }

  const identifierError =
    identifierTouched || submitted ? validateIdentifier(identifier) : null;
  const passwordError =
    passwordTouched || submitted
      ? !password
        ? "Enter your password."
        : null
      : null;
  const otpError =
    otpTouched && otpVisible && !/^\d{6}$/.test(otpCode.trim())
      ? "Enter the 6-digit verification code."
      : null;

  const redirectAfterAuth = (session: AuthSession) => {
    if (session.role === "admin") {
      navigate("/admin", { replace: true });
      return;
    }
    const target = resolveRedirectTarget(location.state as LocationState | null);
    navigate(target, { replace: true });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);
    setResetMessage(null);

    const idErr = validateIdentifier(identifier);
    const pwErr = !password ? "Enter your password." : null;

    if (idErr) {
      identifierRef.current?.focus();
      return;
    }
    if (pwErr) {
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await login({ identifier, password, rememberMe });
      redirectAfterAuth(session);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Incorrect email/mobile or password."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenOtp = async () => {
    setFormError(null);
    setResetMessage(null);
    setIdentifierTouched(true);
    const idErr = validateIdentifier(identifier);
    if (idErr) {
      identifierRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    try {
      await requestOtp(identifier);
      setOtpVisible(true);
      window.setTimeout(() => otpRef.current?.focus(), 0);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not send verification code."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpTouched(true);
    setFormError(null);
    const idErr = validateIdentifier(identifier);
    if (idErr) {
      setIdentifierTouched(true);
      identifierRef.current?.focus();
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      otpRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const session = await loginWithOtp(identifier, otpCode.trim());
      redirectAfterAuth(session);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not verify one-time code."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="space-y-5">
        <div>
          <span className="text-[11px] uppercase tracking-[0.2em] text-rust font-semibold">
            MEMBER LEDGER
          </span>
          <h1 className="font-serif text-3xl text-ink mt-1">Welcome back</h1>
          <p className="text-xs text-inkMuted mt-1 leading-relaxed">
            Sign in with your email or +91 mobile number to track dispatches or request a 7-day size exchange.
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="text-xs text-[#8A3912] bg-[#F7EAD9] border border-[#DFC09C] p-2.5 rounded"
          >
            {formError}
          </div>
        )}

        {resetMessage && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded">
            {resetMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-identifier" className="block text-xs font-medium text-ink mb-1.5">
              Email or +91 mobile number
            </label>
            <input
              ref={identifierRef}
              id="login-identifier"
              type="text"
              autoComplete="email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              onBlur={() => setIdentifierTouched(true)}
              placeholder="name@example.com or +91 9876543210"
              aria-invalid={Boolean(identifierError)}
              aria-describedby={identifierError ? "login-identifier-error" : undefined}
              className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
            />
            {identifierError && (
              <p id="login-identifier-error" className="mt-1 text-xs text-[#8A3912]">
                {identifierError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-ink mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                ref={passwordRef}
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setPasswordTouched(true)}
                placeholder="Enter your password"
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "login-password-error" : undefined}
                className="w-full px-3.5 py-2.5 pr-14 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-inkMuted hover:text-ink cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            {passwordError && (
              <p id="login-password-error" className="mt-1 text-xs text-[#8A3912]">
                {passwordError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor="login-remember" className="inline-flex items-center gap-2 cursor-pointer select-none text-ink">
              <input
                id="login-remember"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-[#B54A1C] rounded cursor-pointer"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setResetMessage("Reset link sent if the account exists");
              }}
              className="text-rust underline underline-offset-4 cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded bg-rust hover:bg-rustHover text-newsprint text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Log In
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-ruleLine" />
          <span className="px-3 text-[11px] uppercase tracking-wider text-inkMuted">or</span>
          <div className="flex-grow border-t border-ruleLine" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => beginOAuthLogin("google")}
            disabled={isSubmitting}
            className="w-full py-2.5 rounded border border-ruleLine hover:border-ink text-xs font-medium text-ink transition-colors cursor-pointer disabled:opacity-50"
          >
            <span aria-hidden="true" className="mr-2 font-semibold text-[#4285F4]">
              G
            </span>
            Continue with Google
          </button>
          <button
            type="button"
            onClick={() => beginOAuthLogin("facebook")}
            disabled={isSubmitting}
            className="w-full py-2.5 rounded border border-ruleLine hover:border-ink text-xs font-medium text-ink transition-colors cursor-pointer disabled:opacity-50"
          >
            <span aria-hidden="true" className="mr-2 font-bold text-[#1877F2]">
              f
            </span>
            Continue with Facebook
          </button>
        </div>

        <button
          type="button"
          onClick={handleOpenOtp}
          disabled={isSubmitting}
          className="w-full py-2.5 rounded border border-ruleLine hover:border-ink text-xs font-medium text-ink transition-colors cursor-pointer disabled:opacity-50"
        >
          Continue with One-Time Code
        </button>

        {otpVisible && (
          <div className="p-4 rounded border border-ruleLine bg-newsprintWarm/50 space-y-3">
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded">
              Verification code sent to {identifier.trim()}. Enter the 6-digit code below.
            </p>
            <div>
              <label htmlFor="login-otp" className="block text-xs font-medium text-ink mb-1.5">
                One-Time Code (6 digits)
              </label>
              <input
                ref={otpRef}
                id="login-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                onBlur={() => setOtpTouched(true)}
                placeholder="123456"
                aria-invalid={Boolean(otpError)}
                aria-describedby={otpError ? "login-otp-error" : undefined}
                className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
              />
              {otpError && (
                <p id="login-otp-error" className="mt-1 text-xs text-[#8A3912]">
                  {otpError}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={isSubmitting}
              className="w-full py-2.5 rounded bg-ink text-newsprint text-xs uppercase tracking-wider font-medium cursor-pointer disabled:opacity-50"
            >
              Verify Code
            </button>
          </div>
        )}

        <p className="text-xs text-center text-inkMuted pt-1">
          New to Martin Cortis?{" "}
          <Link
            to="/signup"
            state={location.state}
            className="font-semibold text-ink hover:text-rust underline underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
