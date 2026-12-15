import { useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function AccountPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "My Account — MARTIN CORTIS";
  }, []);

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <section className="bg-newsprint py-14 sm:py-20 px-4 sm:px-6 lg:px-10">
      <div className="max-w-md mx-auto bg-newsprint border border-ruleLine rounded p-6 sm:p-8 space-y-5">
        <div>
          <span className="text-[11px] uppercase tracking-[0.2em] text-rust font-semibold">
            MEMBER LEDGER
          </span>
          <h1 className="font-serif text-3xl text-ink mt-1">
            Hello, {user.name}
          </h1>
          <p className="text-xs text-inkMuted mt-1">
            Signed in to your Martin Cortis rider &amp; member ledger.
          </p>
        </div>

        <div className="p-4 rounded border border-ruleLine bg-newsprintWarm/60 space-y-1.5 text-xs">
          {user.email && (
            <p className="text-ink">
              <span className="text-inkMuted">Email:</span> {user.email}
            </p>
          )}
          {user.mobile && (
            <p className="text-ink">
              <span className="text-inkMuted">Mobile:</span> +91 {user.mobile}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-3 rounded bg-rust hover:bg-rustHover text-newsprint text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer"
          >
            Log out
          </button>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="text-xs text-inkMuted hover:text-ink underline underline-offset-4"
          >
            Back to collection
          </Link>
        </div>
      </div>
    </section>
  );
}
