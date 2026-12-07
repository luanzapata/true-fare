import { afterEach, describe, expect, it } from 'vitest';
import { connectClaudeStore } from '../src/storage/claude';

/** Fake of the artifact database: records writes and lets tests push snapshots. */
function fakeClaude(uid = 'u1') {
  const writes: [string, unknown][] = [];
  const listeners: Record<string, (s: unknown) => void> = {};
  const db = {
    doc: (path: string) => ({
      set: async (v: unknown) => void writes.push([path, v]),
      onSnapshot: (next: (s: unknown) => void) => void (listeners[path] = next),
    }),
    collection: (path: string) => ({ onSnapshot: (next: (s: unknown) => void) => void (listeners[path] = next) }),
  };
  const user = { id: async () => uid };
  return { claude: { use: async (n: string) => (n === 'db' ? db : user) }, writes, listeners };
}

const g = globalThis as unknown as { window?: unknown };
afterEach(() => delete g.window);

describe('Claude artifact store', () => {
  it('is skipped outside Claude', async () => {
    g.window = {};
    expect(await connectClaudeStore()).toBeNull();
  });

  it("saves under the driver's own folder", async () => {
    const f = fakeClaude();
    g.window = { claude: f.claude };
    const s = (await connectClaudeStore())!;
    await s.saveDay('2026-12-07', { uG: 10 });
    expect(f.writes).toEqual([['data/users/u1/dias/2026-12-07', { uG: 10 }]]);
  });

  it('receives days from other devices, ignoring bad keys', async () => {
    const f = fakeClaude();
    g.window = { claude: f.claude };
    const s = (await connectClaudeStore())!;
    let got: unknown = null;
    s.watch({ onConfig: () => {}, onDays: (d) => (got = d) });
    f.listeners['data/users/u1/dias']({
      empty: false,
      metadata: { fromCache: false },
      docs: [
        { id: '2026-12-07', data: () => ({ uG: 5 }) },
        { id: 'lixo', data: () => ({}) },
      ],
    });
    expect(got).toEqual({ '2026-12-07': { uG: 5 } });
  });
});
