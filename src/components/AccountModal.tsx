import { useState, type FormEvent } from "react";
import { useStore } from "../context/StoreContext";

export function AccountModal() {
  const { isAccountOpen, closeAccountModal } = useStore();
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      id="account-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeAccountModal();
        }
      }}
      className={`overlay-backdrop${
        isAccountOpen ? " is-open" : ""
      } fixed inset-0 z-50 bg-ink/55 flex items-center justify-center p-4`}
    >
      <div className="w-full max-w-md bg-newsprint rounded border border-ruleLine p-6 sm:p-7 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-ruleLine pb-3">
          <h3 id="account-modal-title" className="font-serif text-2xl text-ink">
            Rider &amp; Member Ledger
          </h3>
          <button
            id="close-account-btn"
            type="button"
            onClick={closeAccountModal}
            className="text-lg text-inkMuted hover:text-ink cursor-pointer"
          >
            &times;
          </button>
        </div>
        <p className="text-xs text-inkMuted leading-relaxed">
          Sign in with your mobile number or email to track your 24-hour dispatch or request a 7-day size exchange.
        </p>
        <form id="account-form" onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Email or +91 Mobile Number"
            className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
          />
          <button
            type="submit"
            className="w-full py-3 rounded bg-rust hover:bg-rustHover text-newsprint text-xs uppercase tracking-wider font-medium cursor-pointer"
          >
            Send One-Time Code
          </button>
        </form>
        <p
          id="account-feedback"
          className={`${
            submitted ? "" : "hidden "
          }text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded`}
        >
          Verification code sent. Check your messages to access past orders.
        </p>
      </div>
    </div>
  );
}
