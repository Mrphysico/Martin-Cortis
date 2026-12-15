import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { validatePassword } from "../lib/auth";
import {
  getUserById,
  normalizeMobileDigits,
  sha256Hex,
  updateUserProfile
} from "../lib/db";
import type { Address, User } from "../types";

export function ProfilePage() {
  const { user, refreshSession } = useAuth();
  const [record, setRecord] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Add address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrName, setAddrName] = useState("");
  const [addrMobile, setAddrMobile] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrLine2, setAddrLine2] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrPincode, setAddrPincode] = useState("");
  const [addrErr, setAddrErr] = useState<string | null>(null);

  // Change password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = "My Profile — MARTIN CORTIS";
  }, []);

  useEffect(() => {
    if (!user) return;
    getUserById(user.id).then((res) => {
      if (!res) return;
      setRecord(res);
      setName(res.name);
      setMobile(res.mobile);
      setAddrName(res.name);
      setAddrMobile(res.mobile);
    });
  }, [user]);

  if (!user) return null;

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    if (!name.trim()) {
      setProfileErr("Name is required.");
      nameRef.current?.focus();
      return;
    }
    if (normalizeMobileDigits(mobile) === null) {
      setProfileErr("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateUserProfile(user.id, { name, mobile });
      setRecord(updated);
      refreshSession();
      setProfileMsg("Profile updated.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Could not update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAddrErr(null);
    if (!addrName.trim() || !addrLine1.trim() || !addrCity.trim() || !addrState.trim()) {
      setAddrErr("Please fill in all required address fields.");
      return;
    }
    const normMob = normalizeMobileDigits(addrMobile);
    if (!normMob) {
      setAddrErr("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!/^\d{6}$/.test(addrPincode.trim())) {
      setAddrErr("Enter a valid 6-digit pincode.");
      return;
    }

    const currentAddresses = record?.addresses || [];
    const newAddr: Address = {
      id: `addr-${Date.now()}`,
      fullName: addrName.trim(),
      mobile: normMob,
      line1: addrLine1.trim(),
      line2: addrLine2.trim() || undefined,
      city: addrCity.trim(),
      state: addrState.trim(),
      pincode: addrPincode.trim(),
      isDefault: currentAddresses.length === 0
    };

    const updated = await updateUserProfile(user.id, {
      addresses: [...currentAddresses, newAddr]
    });
    setRecord(updated);
    setAddrLine1("");
    setAddrLine2("");
    setAddrCity("");
    setAddrState("");
    setAddrPincode("");
    setShowAddrForm(false);
  };

  const handleSetDefaultAddress = async (id: string) => {
    if (!record) return;
    const next = record.addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    const updated = await updateUserProfile(user.id, { addresses: next });
    setRecord(updated);
  };

  const handleDeleteAddress = async (id: string) => {
    if (!record) return;
    const filtered = record.addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true };
    }
    const updated = await updateUserProfile(user.id, { addresses: filtered });
    setRecord(updated);
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwErr(null);
    setPwMsg(null);

    if (record?.passwordHash) {
      const currentHash = await sha256Hex(currentPassword);
      if (currentHash !== record.passwordHash) {
        setPwErr("Current password is incorrect.");
        return;
      }
    }

    const pwValidation = validatePassword(newPassword);
    if (pwValidation) {
      setPwErr(pwValidation);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwErr("New passwords do not match.");
      return;
    }

    setSavingPw(true);
    try {
      const updated = await updateUserProfile(user.id, { password: newPassword });
      setRecord(updated);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg("Password updated successfully.");
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-ruleLine">
        <div>
          <span className="text-[11px] uppercase tracking-[0.2em] text-rust font-semibold">
            MEMBER LEDGER &bull; PROFILE
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-ink mt-1">My Profile</h1>
        </div>
        <Link
          to="/account/orders"
          className="text-xs underline underline-offset-4 text-inkMuted hover:text-ink"
        >
          View My Orders &rarr;
        </Link>
      </div>

      {/* Personal Details */}
      <form
        onSubmit={handleSaveProfile}
        noValidate
        className="bg-newsprint border border-ruleLine rounded p-6 space-y-4"
      >
        <h2 className="font-serif text-2xl text-ink border-b border-ruleLine pb-3">
          Account Details
        </h2>
        {profileMsg && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded">
            {profileMsg}
          </p>
        )}
        {profileErr && (
          <div role="alert" className="text-xs text-[#8A3912] bg-[#F7EAD9] border border-[#DFC09C] p-2.5 rounded">
            {profileErr}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-ink mb-1.5">
              Full name
            </label>
            <input
              ref={nameRef}
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label htmlFor="prof-mobile" className="block text-xs font-medium text-ink mb-1.5">
              Mobile (+91)
            </label>
            <input
              id="prof-mobile"
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="prof-email" className="block text-xs font-medium text-ink mb-1.5">
              Email
            </label>
            <input
              id="prof-email"
              type="email"
              value={record?.email || user.email}
              disabled
              className="w-full px-3.5 py-2.5 rounded bg-newsprintDeep/50 border border-ruleLine text-xs text-inkMuted cursor-not-allowed"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="px-5 py-2.5 rounded bg-rust hover:bg-rustHover text-newsprint text-xs uppercase tracking-wider font-medium cursor-pointer disabled:opacity-50"
        >
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Saved Addresses */}
      <div className="bg-newsprint border border-ruleLine rounded p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-ruleLine pb-3">
          <h2 className="font-serif text-2xl text-ink">Saved Addresses</h2>
          <button
            type="button"
            onClick={() => setShowAddrForm((v) => !v)}
            className="text-xs text-rust underline underline-offset-4 cursor-pointer"
          >
            {showAddrForm ? "Cancel" : "+ Add Address"}
          </button>
        </div>

        {showAddrForm && (
          <form onSubmit={handleAddAddress} noValidate className="p-4 rounded border border-ruleLine bg-newsprintWarm/40 space-y-3">
            {addrErr && (
              <div role="alert" className="text-xs text-[#8A3912] bg-[#F7EAD9] border border-[#DFC09C] p-2.5 rounded">
                {addrErr}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full name"
                aria-label="Address full name"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                className="px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
              <input
                type="tel"
                placeholder="10-digit mobile"
                aria-label="Address mobile"
                value={addrMobile}
                onChange={(e) => setAddrMobile(e.target.value)}
                className="px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
              <input
                type="text"
                placeholder="Address line 1"
                aria-label="Address line 1"
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
              <input
                type="text"
                placeholder="Address line 2 (optional)"
                aria-label="Address line 2"
                value={addrLine2}
                onChange={(e) => setAddrLine2(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
              <input
                type="text"
                placeholder="City"
                aria-label="City"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
              <input
                type="text"
                placeholder="State"
                aria-label="State"
                value={addrState}
                onChange={(e) => setAddrState(e.target.value)}
                className="px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
              <input
                type="text"
                placeholder="6-digit Pincode"
                aria-label="Pincode"
                maxLength={6}
                value={addrPincode}
                onChange={(e) => setAddrPincode(e.target.value.replace(/\D/g, ""))}
                className="px-3 py-2 rounded bg-newsprint border border-ruleLine text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-ink text-newsprint text-xs font-medium cursor-pointer"
            >
              Save Address
            </button>
          </form>
        )}

        {!record || record.addresses.length === 0 ? (
          <p className="text-xs text-inkMuted">No saved addresses yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {record.addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-4 rounded border border-ruleLine text-xs space-y-1.5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{addr.fullName}</span>
                    {addr.isDefault && (
                      <span className="px-2 py-0.5 rounded bg-newsprintDeep text-[10px] uppercase tracking-wider font-medium">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-inkMuted">+91 {addr.mobile}</p>
                  <p className="text-inkMuted">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ""}
                  </p>
                  <p className="text-inkMuted">
                    {addr.city}, {addr.state} &ndash; {addr.pincode}
                  </p>
                </div>
                <div className="pt-2 flex items-center gap-3">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultAddress(addr.id)}
                      className="underline text-ink hover:text-rust cursor-pointer"
                    >
                      Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="underline text-inkMuted hover:text-rose-700 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        noValidate
        className="bg-newsprint border border-ruleLine rounded p-6 space-y-4"
      >
        <h2 className="font-serif text-2xl text-ink border-b border-ruleLine pb-3">
          Change Password
        </h2>
        {pwMsg && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded">
            {pwMsg}
          </p>
        )}
        {pwErr && (
          <div role="alert" className="text-xs text-[#8A3912] bg-[#F7EAD9] border border-[#DFC09C] p-2.5 rounded">
            {pwErr}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pw-current" className="block text-xs font-medium text-ink mb-1.5">
              Current password
            </label>
            <input
              id="pw-current"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="block text-xs font-medium text-ink mb-1.5">
              New password
            </label>
            <input
              id="pw-new"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars + number"
              className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="block text-xs font-medium text-ink mb-1.5">
              Confirm new password
            </label>
            <input
              id="pw-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-newsprintWarm/60 border border-ruleLine text-xs text-ink focus:outline-none focus:border-ink"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingPw}
          className="px-5 py-2.5 rounded bg-ink text-newsprint text-xs uppercase tracking-wider font-medium cursor-pointer disabled:opacity-50"
        >
          {savingPw ? "Updating..." : "Update Password"}
        </button>
      </form>
    </section>
  );
}
