/*
 * Typed access to the committed GLEIF snapshot written by scripts/fetch/gleif-stats.mjs.
 * The numbers are real; a snapshot older than three refresh intervals is labelled stale.
 */
import snapshotJson from '../../data/gleif-poland.json';
import { SNAPSHOT_REFRESH_DAYS } from './config';

export interface GleifSnapshot {
  source: string;
  sourceUrl: string;
  fetchedAt: string;
  goldenCopyPublishedAt: string;
  polishLeiTotal: number;
  polishLeiIssued: number;
  license: string;
}

export const gleifSnapshot: GleifSnapshot = snapshotJson;

export function isStale(snapshot: GleifSnapshot, now: number = Date.now()): boolean {
  const age = now - new Date(snapshot.fetchedAt).getTime();
  return age > SNAPSHOT_REFRESH_DAYS * 3 * 86_400_000;
}
