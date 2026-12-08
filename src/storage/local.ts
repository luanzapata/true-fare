import type { CarConfig, Day, Days } from '../core/types';
import type { LocalStore } from './types';

// Key names kept from the first version so drivers don't lose saved data.
const DAYS_KEY = 'gl4_dias';
const CONFIG_KEY = 'gl4_cfg';
const DRAFT_KEY = 'gl4_rascunho';
const PENDING_KEY = 'gl4_pendentes';

type KV = Pick<Storage, 'getItem' | 'setItem'>;

function read<T>(kv: KV, key: string): T | null {
  try {
    return JSON.parse(kv.getItem(key) || 'null') as T | null;
  } catch {
    return null;
  }
}

function write(kv: KV, key: string, value: unknown): void {
  kv.setItem(key, JSON.stringify(value));
}

function tryWrite(kv: KV, key: string, value: unknown): boolean {
  try {
    write(kv, key, value);
    return true;
  } catch {
    // Storage full or blocked (private mode): the app keeps working in memory.
    return false;
  }
}

/** Saves everything in the browser's localStorage. */
export function createLocalStore(kv: KV = globalThis.localStorage): LocalStore {
  return {
    loadConfig() {
      const cfg = read<CarConfig>(kv, CONFIG_KEY);
      return cfg && cfg.id ? cfg : null;
    },
    loadDays() {
      const days = read<Days>(kv, DAYS_KEY);
      return days && typeof days === 'object' ? days : {};
    },
    saveDays(days) {
      return tryWrite(kv, DAYS_KEY, days);
    },
    loadDraft() {
      const draft = read<Day>(kv, DRAFT_KEY);
      return draft && typeof draft === 'object' ? draft : null;
    },
    saveDraft(draft) {
      tryWrite(kv, DRAFT_KEY, draft);
    },
    loadPending() {
      const keys = read<string[]>(kv, PENDING_KEY);
      return Array.isArray(keys) ? keys : [];
    },
    savePending(keys) {
      tryWrite(kv, PENDING_KEY, keys);
    },
    async saveConfig(cfg) {
      tryWrite(kv, CONFIG_KEY, cfg);
    },
    /** Rejects when the device can't save, so the driver is told. */
    async saveDay(key: string, day: Day) {
      const days = read<Days>(kv, DAYS_KEY) || {};
      days[key] = day;
      write(kv, DAYS_KEY, days);
    },
    async deleteDay(key: string) {
      const days = read<Days>(kv, DAYS_KEY) || {};
      delete days[key];
      write(kv, DAYS_KEY, days);
    },
  };
}
