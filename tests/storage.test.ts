import { describe, expect, it } from 'vitest';
import { createLocalStore } from '../src/storage/local';
import type { CarConfig } from '../src/core/types';

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}

const cfg: CarConfig = { id: 'onix', nm: 'Chevrolet Onix', kmG: 13.3, kmE: 9.2, comb: 'g', pr: {} };

describe('local store', () => {
  it('starts empty', () => {
    const s = createLocalStore(memory());
    expect(s.loadDays()).toEqual({});
    expect(s.loadConfig()).toBeNull();
  });

  it('saves and reads config and days', async () => {
    const kv = memory();
    const s = createLocalStore(kv);
    await s.saveConfig(cfg);
    await s.saveDay('2026-12-07', { uG: 100 });
    await s.saveDay('2026-12-08', { nG: 50 });
    const again = createLocalStore(kv);
    expect(again.loadConfig()).toEqual(cfg);
    expect(again.loadDays()).toEqual({ '2026-12-07': { uG: 100 }, '2026-12-08': { nG: 50 } });
  });

  it('keeps the storage keys of the first version', async () => {
    const kv = memory();
    await createLocalStore(kv).saveDay('2026-12-07', { uG: 1 });
    await createLocalStore(kv).saveConfig(cfg);
    expect([...kv.m.keys()].sort()).toEqual(['gl4_cfg', 'gl4_dias']);
  });

  it('ignores a config without a chosen car', async () => {
    const kv = memory();
    await createLocalStore(kv).saveConfig({ ...cfg, id: null });
    expect(createLocalStore(kv).loadConfig()).toBeNull();
  });

  it('survives corrupted data and blocked storage', () => {
    const broken = { getItem: () => '{not json', setItem: () => { throw new Error('full'); } };
    const s = createLocalStore(broken);
    expect(s.loadDays()).toEqual({});
    expect(() => s.saveDays({})).not.toThrow();
  });
});
