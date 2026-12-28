import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';

type DraftableKey = Exclude<CollectionKey, 'awards'>;

/** All entries in a collection, minus drafts. */
export async function getPublished<C extends DraftableKey>(
  collection: C,
): Promise<CollectionEntry<C>[]> {
  const entries = await getCollection(collection);
  return entries.filter((entry) => !(entry.data as { draft: boolean }).draft);
}

/** True when the entry's Markdown body has any content worth rendering. */
export const hasBody = (entry: { body?: string }): boolean => Boolean(entry.body?.trim());

export interface YearGroup<T> {
  year: number;
  items: T[];
}

/** Groups items by year, newest year first, keeping the given order within a year. */
export function groupByYear<T>(items: T[], getYear: (item: T) => number): YearGroup<T>[] {
  const groups = new Map<number, T[]>();
  for (const item of items) {
    const year = getYear(item);
    const group = groups.get(year);
    if (group) group.push(item);
    else groups.set(year, [item]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, groupItems]) => ({ year, items: groupItems }));
}

/** Sort key for "YYYY" or "YYYY-MM" values, with "now" after everything. */
export function dateKey(value: string): number {
  if (value === 'now') return Number.POSITIVE_INFINITY;
  const [year, month = '0'] = value.split('-');
  return Number(year) * 100 + Number(month);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Nov 2025" for "2025-11". "2025" and "now" have no month and stay as they are. */
function formatDate(value: string): string {
  const [year, month] = value.split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : value;
}

/**
 * "Nov 2025 — Feb 2026" or "Feb 2026 — now". Each end is as precise as its
 * value, so year-only values give "2022 — 2024". Both ends keep their year,
 * "Feb 2023 — Nov 2023", and equal ends show once: "Feb 2023" or "2023".
 */
export function formatRange(start: string, end: string): string {
  const from = formatDate(start);
  const to = formatDate(end);
  return from === to ? from : `${from} — ${to}`;
}

/** Caps the entrance stagger so long pages don't wait for content below the fold. */
export const staggerIndex = (index: number): number => Math.min(index, 12);
