import type { Days } from './types';

/** Days from the cloud, plus the ones on this device that haven't reached it yet. */
export function mergeDays(cloud: Days, device: Days, pending: Iterable<string>): Days {
  const all = { ...cloud };
  for (const k of pending) if (device[k]) all[k] = device[k];
  return all;
}
