import type { Address, AdminActor, Role, User } from "../../types";
import { recordActivitySync } from "./activity";
import { ensureSeeded } from "./seed";
import {
  readStorage,
  sha256Hex,
  simulateLatency,
  STORAGE_KEYS,
  writeStorageStrict
} from "./storage";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_RE = /^\d{10}$/;

function normalizeUserRecord(u: Partial<User>): User {
  return {
    id: u.id || `user-${Date.now()}`,
    name: u.name || "Member",
    email: u.email || "",
    mobile: u.mobile || "",
    passwordHash: u.passwordHash || "",
    role: u.role === "admin" ? "admin" : "customer",
    blocked: Boolean(u.blocked),
    createdAt: u.createdAt || new Date().toISOString(),
    addresses: Array.isArray(u.addresses) ? u.addresses : []
  };
}

export function normalizeMobileDigits(value: string): string | null {
  const cleaned = value.trim().replace(/[\s()-]/g, "");
  const withoutPrefix = cleaned.startsWith("+91")
    ? cleaned.slice(3)
    : cleaned.length === 12 && cleaned.startsWith("91")
      ? cleaned.slice(2)
      : cleaned;
  return MOBILE_RE.test(withoutPrefix) ? withoutPrefix : null;
}

export function readUsersSync(): User[] {
  const raw = readStorage<Partial<User>[]>(STORAGE_KEYS.USERS, []);
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeUserRecord);
}

export async function listUsers(): Promise<User[]> {
  await ensureSeeded();
  await simulateLatency(170);
  return readUsersSync();
}

export async function getUserById(id: string): Promise<User | null> {
  await ensureSeeded();
  await simulateLatency(150);
  const users = readUsersSync();
  return users.find((u) => u.id === id) || null;
}

export async function findUserByIdentifier(identifier: string): Promise<User | null> {
  await ensureSeeded();
  const users = readUsersSync();
  const trimmed = identifier.trim();
  if (EMAIL_RE.test(trimmed)) {
    const lower = trimmed.toLowerCase();
    return users.find((u) => u.email.toLowerCase() === lower) || null;
  }
  const mobile = normalizeMobileDigits(trimmed);
  if (mobile) {
    return users.find((u) => u.mobile === mobile) || null;
  }
  return null;
}

export async function createUserRecord(user: User): Promise<User> {
  await ensureSeeded();
  const users = readUsersSync();
  writeStorageStrict(STORAGE_KEYS.USERS, [...users, normalizeUserRecord(user)]);
  return user;
}

export async function updateUserProfile(
  userId: string,
  patch: { name?: string; mobile?: string; password?: string; addresses?: Address[] }
): Promise<User> {
  await ensureSeeded();
  await simulateLatency(180);

  const users = readUsersSync();
  const target = users.find((u) => u.id === userId);
  if (!target) throw new Error("User not found.");

  let nextMobile = target.mobile;
  if (patch.mobile !== undefined) {
    const normalized = normalizeMobileDigits(patch.mobile);
    if (!normalized) throw new Error("Enter a valid 10-digit Indian mobile number.");
    const mobileTaken = users.some((u) => u.id !== userId && u.mobile === normalized);
    if (mobileTaken) throw new Error("Mobile number is already linked to another account.");
    nextMobile = normalized;
  }

  let nextHash = target.passwordHash;
  if (patch.password !== undefined) {
    nextHash = await sha256Hex(patch.password);
  }

  const updated: User = {
    ...target,
    name: patch.name !== undefined ? patch.name.trim() : target.name,
    mobile: nextMobile,
    passwordHash: nextHash,
    addresses: patch.addresses !== undefined ? patch.addresses : target.addresses
  };

  writeStorageStrict(
    STORAGE_KEYS.USERS,
    users.map((u) => (u.id === userId ? updated : u))
  );

  // Sync current session if updating own profile
  const session = readStorage<{ id: string } | null>(STORAGE_KEYS.SESSION, null);
  if (session && session.id === userId) {
    writeStorageStrict(STORAGE_KEYS.SESSION, {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      mobile: updated.mobile,
      role: updated.role
    });
  }

  return updated;
}

export async function saveAddressForUser(userId: string, address: Address): Promise<User> {
  await ensureSeeded();
  const users = readUsersSync();
  const target = users.find((u) => u.id === userId);
  if (!target) throw new Error("User not found.");

  const existingIdx = target.addresses.findIndex(
    (a) =>
      a.id === address.id ||
      (a.line1.trim().toLowerCase() === address.line1.trim().toLowerCase() &&
        a.pincode === address.pincode)
  );

  let nextAddresses: Address[];
  if (existingIdx !== -1) {
    nextAddresses = target.addresses.map((a, idx) =>
      idx === existingIdx
        ? { ...address, id: a.id }
        : address.isDefault
          ? { ...a, isDefault: false }
          : a
    );
  } else {
    const cleaned = address.isDefault
      ? target.addresses.map((a) => ({ ...a, isDefault: false }))
      : target.addresses;
    nextAddresses = [
      ...cleaned,
      { ...address, isDefault: address.isDefault || cleaned.length === 0 }
    ];
  }

  const updated: User = { ...target, addresses: nextAddresses };
  writeStorageStrict(
    STORAGE_KEYS.USERS,
    users.map((u) => (u.id === userId ? updated : u))
  );
  return updated;
}

export async function setUserBlocked(
  userId: string,
  blocked: boolean,
  actor: AdminActor
): Promise<User> {
  await ensureSeeded();
  await simulateLatency(180);

  if (userId === actor.id && blocked) {
    throw new Error("You cannot block your own admin account.");
  }

  const users = readUsersSync();
  const target = users.find((u) => u.id === userId);
  if (!target) throw new Error("Customer not found.");

  if (target.role === "admin" && blocked) {
    const activeAdmins = users.filter((u) => u.role === "admin" && !u.blocked);
    if (activeAdmins.length <= 1) {
      throw new Error("At least one active admin account is required.");
    }
  }

  const updated: User = { ...target, blocked };
  writeStorageStrict(
    STORAGE_KEYS.USERS,
    users.map((u) => (u.id === userId ? updated : u))
  );
  recordActivitySync(
    actor,
    blocked ? "Blocked user" : "Unblocked user",
    "user",
    userId,
    `${target.name} (${target.email})`
  );
  return updated;
}

export async function setUserRole(
  userId: string,
  role: Role,
  actor: AdminActor
): Promise<User> {
  await ensureSeeded();
  await simulateLatency(180);

  if (userId === actor.id && role !== "admin") {
    throw new Error("You cannot demote your own admin account.");
  }

  const users = readUsersSync();
  const target = users.find((u) => u.id === userId);
  if (!target) throw new Error("User not found.");

  if (target.role === "admin" && role !== "admin") {
    const activeAdmins = users.filter((u) => u.role === "admin" && !u.blocked);
    if (activeAdmins.length <= 1) {
      throw new Error("Cannot demote the last admin.");
    }
  }

  const updated: User = { ...target, role };
  writeStorageStrict(
    STORAGE_KEYS.USERS,
    users.map((u) => (u.id === userId ? updated : u))
  );
  recordActivitySync(
    actor,
    role === "admin" ? "Promoted user to admin" : "Demoted admin to customer",
    "user",
    userId,
    `${target.name} (${target.email})`
  );
  return updated;
}

export async function adminResetUserPassword(
  userId: string,
  actor: AdminActor
): Promise<string> {
  await ensureSeeded();
  await simulateLatency(200);

  const users = readUsersSync();
  const target = users.find((u) => u.id === userId);
  if (!target) throw new Error("User not found.");

  const tempPassword = `Mc${Math.floor(100000 + Math.random() * 899999)}`;
  const passwordHash = await sha256Hex(tempPassword);
  const updated: User = { ...target, passwordHash };

  writeStorageStrict(
    STORAGE_KEYS.USERS,
    users.map((u) => (u.id === userId ? updated : u))
  );
  recordActivitySync(
    actor,
    "Reset user password",
    "user",
    userId,
    `Temporary password generated for ${target.email}`
  );
  return tempPassword;
}
