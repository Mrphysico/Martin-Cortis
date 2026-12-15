import type { ActivityLog, AdminActor } from "../../types";
import { ensureSeeded } from "./seed";
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorage } from "./storage";

const MAX_ACTIVITY_ENTRIES = 500;

export function recordActivitySync(
  actor: AdminActor,
  action: string,
  entity: ActivityLog["entity"],
  entityId?: string,
  detail?: string
): ActivityLog {
  const current = readStorage<ActivityLog[]>(STORAGE_KEYS.ACTIVITY, []);
  const entry: ActivityLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    adminId: actor.id,
    adminName: actor.name,
    action,
    entity,
    entityId,
    detail
  };
  const next = [entry, ...(Array.isArray(current) ? current : [])].slice(
    0,
    MAX_ACTIVITY_ENTRIES
  );
  writeStorage(STORAGE_KEYS.ACTIVITY, next);
  return entry;
}

export async function listActivity(): Promise<ActivityLog[]> {
  await ensureSeeded();
  await simulateLatency(160);
  const items = readStorage<ActivityLog[]>(STORAGE_KEYS.ACTIVITY, []);
  return Array.isArray(items) ? items : [];
}

export async function appendActivity(
  actor: AdminActor,
  action: string,
  entity: ActivityLog["entity"],
  entityId?: string,
  detail?: string
): Promise<ActivityLog> {
  await ensureSeeded();
  await simulateLatency(150);
  return recordActivitySync(actor, action, entity, entityId, detail);
}
