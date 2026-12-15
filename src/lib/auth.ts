// Front-end demo authentication module backed by localStorage and Web Crypto SHA-256.
// Demo only: must be replaced by a real backend authentication API in production.

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  createdAt: string;
}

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

const USERS_KEY = "mc_users";
const SESSION_KEY = "mc_session";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^\d{10}$/;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors cleanly
  }
}

function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors cleanly
  }
}

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

/** Extracts a 10-digit Indian mobile number, allowing optional +91 prefix and spaces/dashes. */
export function normalizeIndianMobile(value: string): string | null {
  const cleaned = value.trim().replace(/[\s()-]/g, "");
  const withoutPrefix = cleaned.startsWith("+91")
    ? cleaned.slice(3)
    : cleaned.length === 12 && cleaned.startsWith("91")
      ? cleaned.slice(2)
      : cleaned;
  return MOBILE_RE.test(withoutPrefix) ? withoutPrefix : null;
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

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toSessionUser(record: AuthUser): AuthUser {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    mobile: record.mobile
  };
}

function findUserByIdentifier(users: StoredUser[], identifier: string): StoredUser | undefined {
  const trimmed = identifier.trim();
  if (isValidEmail(trimmed)) {
    const emailLower = trimmed.toLowerCase();
    return users.find((u) => u.email.toLowerCase() === emailLower);
  }
  const mobile = normalizeIndianMobile(trimmed);
  if (mobile) {
    return users.find((u) => u.mobile === mobile);
  }
  return undefined;
}

export function getStoredSession(): AuthUser | null {
  const parsed = readJson<AuthUser | null>(SESSION_KEY, null);
  if (!parsed || typeof parsed.id !== "string" || typeof parsed.name !== "string") {
    return null;
  }
  return parsed;
}

export async function loginRequest(payload: LoginPayload): Promise<AuthUser> {
  await delay(600);

  const users = readJson<StoredUser[]>(USERS_KEY, []);
  const matched = findUserByIdentifier(users, payload.identifier);
  if (!matched) {
    throw new Error("Incorrect email/mobile or password.");
  }

  const candidateHash = await hashPassword(payload.password);
  if (candidateHash !== matched.passwordHash) {
    throw new Error("Incorrect email/mobile or password.");
  }

  const sessionUser = toSessionUser(matched);
  writeJson(SESSION_KEY, sessionUser);
  return sessionUser;
}

export async function otpLoginRequest(identifier: string): Promise<AuthUser> {
  await delay(600);

  const users = readJson<StoredUser[]>(USERS_KEY, []);
  const matched = findUserByIdentifier(users, identifier);
  if (matched) {
    const sessionUser = toSessionUser(matched);
    writeJson(SESSION_KEY, sessionUser);
    return sessionUser;
  }

  const trimmed = identifier.trim();
  const mobile = normalizeIndianMobile(trimmed) || "";
  const email = isValidEmail(trimmed) ? trimmed.toLowerCase() : "";
  const demoUser: AuthUser = {
    id: `otp-${Date.now()}`,
    name: email ? email.split("@")[0] : "Member",
    email,
    mobile
  };
  writeJson(SESSION_KEY, demoUser);
  return demoUser;
}

export async function signupRequest(payload: SignupPayload): Promise<AuthUser> {
  await delay(600);

  const users = readJson<StoredUser[]>(USERS_KEY, []);
  const normalizedEmail = payload.email.trim().toLowerCase();
  const normalizedMobile = normalizeIndianMobile(payload.mobile);
  if (!normalizedMobile) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }

  const duplicate = users.some(
    (u) =>
      u.email.toLowerCase() === normalizedEmail || u.mobile === normalizedMobile
  );
  if (duplicate) {
    throw new Error("An account with this email or mobile number already exists.");
  }

  const passwordHash = await hashPassword(payload.password);
  const newUser: StoredUser = {
    id:
      typeof window.crypto.randomUUID === "function"
        ? window.crypto.randomUUID()
        : `user-${Date.now()}`,
    name: payload.name.trim(),
    email: normalizedEmail,
    mobile: normalizedMobile,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  writeJson(USERS_KEY, [...users, newUser]);
  const sessionUser = toSessionUser(newUser);
  writeJson(SESSION_KEY, sessionUser);
  return sessionUser;
}

export function logoutRequest(): void {
  removeStorage(SESSION_KEY);
}
