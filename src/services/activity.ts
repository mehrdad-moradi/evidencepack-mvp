import type { ActivityEntry } from '../types';
import { uid } from '../types';

/** Append-only activity log with a SHA-256 hash chain (tamper-evident). */

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function makeEntry(
  prev: ActivityEntry | undefined,
  actor: string,
  action: string,
  detail: string,
): Promise<ActivityEntry> {
  const timestamp = new Date().toISOString();
  const prevHash = prev?.hash ?? 'GENESIS';
  const hash = await sha256(`${prevHash}|${timestamp}|${actor}|${action}|${detail}`);
  return { id: uid('log'), timestamp, actor, action, detail, prevHash, hash };
}

/** Recompute the chain; returns index of first broken entry, or -1 if intact. */
export async function verifyChain(entries: ActivityEntry[]): Promise<number> {
  let prevHash = 'GENESIS';
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    if (e.prevHash !== prevHash) return i;
    const hash = await sha256(`${e.prevHash}|${e.timestamp}|${e.actor}|${e.action}|${e.detail}`);
    if (hash !== e.hash) return i;
    prevHash = e.hash;
  }
  return -1;
}
