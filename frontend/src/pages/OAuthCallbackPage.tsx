import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthShell } from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";

export function OAuthCallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    completeOAuthLogin()
      .then((session) => {
        if (!active) return;
        if (!session) {
          navigate(
            "/login?oauth_error=Social%20login%20could%20not%20be%20completed.",
            { replace: true }
          );
          return;
        }
        navigate(session?.role === "admin" ? "/admin" : "/", { replace: true });
      })
      .catch(() => {
        if (!active) return;
        navigate(
          "/login?oauth_error=Social%20login%20could%20not%20be%20completed.",
          { replace: true }
        );
      });
    return () => {
      active = false;
    };
  }, [completeOAuthLogin, navigate]);

  return (
    <AuthShell>
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-rust font-semibold">
          MEMBER LEDGER
        </p>
        <p className="text-sm text-ink">Completing your social login…</p>
      </div>
    </AuthShell>
  );
}
