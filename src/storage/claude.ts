import type { CarConfig, Day, Days } from '../core/types';
import { isDateKey } from '../core/dates';
import type { CloudStore } from './types';

/* Minimal typing of the database Claude artifacts expose on window.claude. */
interface Snapshot<T> {
  exists: boolean;
  data(): T;
}
interface QuerySnapshot<T> {
  empty: boolean;
  metadata: { fromCache: boolean };
  docs: { id: string; data(): T }[];
}
interface DocRef<T> {
  set(v: T): Promise<void>;
  delete(): Promise<void>;
  onSnapshot(next: (s: Snapshot<T>) => void, error: () => void): void;
}
interface ArtifactDb {
  doc<T>(path: string): DocRef<T>;
  collection<T>(path: string): { onSnapshot(next: (s: QuerySnapshot<T>) => void, error: () => void): void };
}
interface ArtifactUser {
  id(): Promise<string>;
}
declare global {
  interface Window {
    claude?: { use(name: 'db'): Promise<ArtifactDb>; use(name: 'user'): Promise<ArtifactUser> };
  }
}

/**
 * Connects to the artifact database when the app runs inside Claude.
 * Each driver's data lives under data/users/<id>/ (config + dias/YYYY-MM-DD).
 * Returns null anywhere else (a normal browser), and the app uses only localStorage.
 */
export async function connectClaudeStore(): Promise<CloudStore | null> {
  const claude = window.claude;
  if (!claude) return null;
  let db: ArtifactDb | undefined;
  let uid: string | null = null;
  try {
    const [d, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    db = d;
    uid = user ? await user.id() : null;
  } catch {
    return null;
  }
  if (!db || !uid) return null;
  const base = `data/users/${uid}/`;
  const database = db;

  // Config writes are serialized: if one is in flight, the latest value is sent after it.
  let busy = false;
  let pending: CarConfig | null = null;
  async function saveConfig(cfg: CarConfig): Promise<void> {
    if (busy) {
      pending = cfg;
      return;
    }
    busy = true;
    try {
      await database.doc<CarConfig>(base + 'config').set(cfg);
    } catch {
      /* offline: localStorage still has it */
    }
    busy = false;
    if (pending) {
      const next = pending;
      pending = null;
      await saveConfig(next);
    }
  }

  return {
    saveConfig,
    async saveDay(key: string, day: Day) {
      await database.doc<Day>(`${base}dias/${key}`).set(day);
    },
    async deleteDay(key: string) {
      await database.doc<Day>(`${base}dias/${key}`).delete();
    },
    watch({ onConfig, onDays }) {
      database.doc<CarConfig>(base + 'config').onSnapshot(
        (s) => {
          if (!s.exists) return;
          const v = s.data();
          if (v && v.id) onConfig({ ...v });
        },
        () => {},
      );
      database.collection<Day>(base + 'dias').onSnapshot(
        (s) => {
          if (s.metadata.fromCache && s.empty) return;
          const days: Days = {};
          s.docs.forEach((d) => {
            if (isDateKey(d.id)) days[d.id] = { ...d.data() };
          });
          onDays(days);
        },
        () => {},
      );
    },
  };
}
