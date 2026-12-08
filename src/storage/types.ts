import type { CarConfig, Day, Days } from '../core/types';

/**
 * Where the driver's car setup and saved days live.
 * The app always keeps a copy on the device (LocalStore) and, when it runs
 * inside Claude, also syncs with the artifact's database (CloudStore).
 */
export interface Store {
  saveConfig(cfg: CarConfig): Promise<void>;
  saveDay(key: string, day: Day): Promise<void>;
  deleteDay(key: string): Promise<void>;
}

/** Store kept on this device. Reads are synchronous so the first screen draws instantly. */
export interface LocalStore extends Store {
  loadConfig(): CarConfig | null;
  loadDays(): Days;
  /** Replaces every saved day (cloud copy, backup, car change). False when the device can't save. */
  saveDays(days: Days): boolean;
}

/** Store that syncs across devices and pushes changes made elsewhere. */
export interface CloudStore extends Store {
  watch(handlers: { onConfig(cfg: CarConfig): void; onDays(days: Days): void }): void;
}
