// Front-end demo authentication module backed by src/lib/db/users.ts.
// Demo only: must be replaced by a real backend authentication API in production.

import {
  createUserRecord,
  ensureSeeded,
  findUserByIdentifier,
  normalizeMobileDigits,
  readUsersSync,
  sha256Hex,
  simulateLatency,
  STORAGE_KEYS,
  writeStorageStrict
} from "./db";
import { removeStorage, readStorage } from "./db/storage";
import type { AuthSession, User } from "../types";

export type { AuthSession as AuthUser };

export interface LoginPayload {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignupPayload {
  name: string;
  email: string;
  mobile: string;
  password: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export function normalizeIndianMobile(value: string): string | null {
  return normalizeMobileDigits(value);
}

export function validateIdentifier(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email or 10-digit mobile number.";
  if (isValidEmail(trimmed) || normalizeIndianMobile(trimmed) !== null) {
    return null;
  }
  return "Enter a valid email or 10-digit +91 mobile number.";
}

export function validatePassword(value: string): string | null {
  if (!value) return "Enter a password.";
  if (value.length < 8 || !/\d/.test(value)) {
    return "Password must be at least 8 characters and include a number.";
  }
  return null;
}

function toSessionUser(record: User): AuthSession {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    mobile: record.mobile,
    role: record.role
  };
}

export function getStoredSession(): AuthSession | null {
  const parsed = readStorage<Partial<AuthSession> | null>(STORAGE_KEYS.SESSION, null);
  if (!parsed || typeof parsed.id !== "string" || typeof parsed.name !== "string") {
    return null;
  }
  const users = readUsersSync();
  const matched = users.find((u) => u.id === parsed.id);
  if (matched) {
    if (matched.blocked) {
      removeStorage(STORAGE_KEYS.SESSION);
      return null;
    }
    return toSessionUser(matched);
  }
  return {
    id: parsed.id,
    name: parsed.name,
    email: parsed.email || "",
    mobile: parsed.mobile || "",
    role: parsed.role === "admin" ? "admin" : "customer"
  };
}

export async function loginRequest(payload: LoginPayload): Promise<AuthSession> {
  await ensureSeeded();
  await simulateLatency(350);

  const matched = await findUserByIdentifier(payload.identifier);
  if (!matched) {
    throw new Error("Incorrect email/mobile or password.");
  }

  if (matched.blocked) {
    throw new Error("Your account has been suspended. Contact support.");
  }

  const candidateHash = await sha256Hex(payload.password);
  if (candidateHash !== matched.passwordHash) {
    throw new Error("Incorrect email/mobile or password.");
  }

  const sessionUser = toSessionUser(matched);
  writeStorageStrict(STORAGE_KEYS.SESSION, sessionUser);
  return sessionUser;
}

export async function otpLoginRequest(identifier: string): Promise<AuthSession> {
  await ensureSeeded();
  await simulateLatency(350);

  const matched = await findUserByIdentifier(identifier);
  if (matched) {
    if (matched.blocked) {
      throw new Error("Your account has been suspended. Contact support.");
    }
    const sessionUser = toSessionUser(matched);
    writeStorageStrict(STORAGE_KEYS.SESSION, sessionUser);
    return sessionUser;
  }

  const trimmed = identifier.trim();
  const mobile = normalizeIndianMobile(trimmed) || "";
  const email = isValidEmail(trimmed) ? trimmed.toLowerCase() : "";
  const passwordHash = await sha256Hex(`otp-${Date.now()}-${Math.random()}`);
  const created: User = {
    id: `user-${Date.now()}`,
    name: email ? email.split("@")[0] : "Member",
    email,
    mobile,
    passwordHash,
    role: "customer",
    blocked: false,
    createdAt: new Date().toISOString(),
    addresses: []
  };

  await createUserRecord(created);
  const sessionUser = toSessionUser(created);
  writeStorageStrict(STORAGE_KEYS.SESSION, sessionUser);
  return sessionUser;
}

export async function signupRequest(payload: SignupPayload): Promise<AuthSession> {
  await ensureSeeded();
  await simulateLatency(350);

  const users = readUsersSync();
  const normalizedEmail = payload.email.trim().toLowerCase();
  const normalizedMobile = normalizeIndianMobile(payload.mobile);
  if (!normalizedMobile) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  const duplicate = users.some(
    (u) =>
      (u.email && u.email.toLowerCase() === normalizedEmail) ||
      (u.mobile && u.mobile === normalizedMobile)
  );
  if (duplicate) {
    throw new Error("An account with this email or mobile number already exists.");
  }

  const passwordHash = await sha256Hex(payload.password);
  const newUser: User = {
    id:
      typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `user-${Date.now()}`,
    name: payload.name.trim(),
    email: normalizedEmail,
    mobile: normalizedMobile,
    passwordHash,
    role: "customer",
    blocked: false,
    createdAt: new Date().toISOString(),
    addresses: []
  };

  await createUserRecord(newUser);
  const sessionUser = toSessionUser(newUser);
  writeStorageStrict(STORAGE_KEYS.SESSION, sessionUser);
  return sessionUser;
}

export function logoutRequest(): void {
  removeStorage(STORAGE_KEYS.SESSION);
}
