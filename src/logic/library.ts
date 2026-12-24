import { CATEGORIES, type Category, type Exercise } from '../types';

export interface LibraryFilter {
  query: string;
  category: Category | null;
  target: string | null;
}

const ORDER = new Map(CATEGORIES.map((c, i) => [c.id, i]));

/** Search name, cue and target areas; every word must match somewhere. Sorted by category, then name. */
export function filterExercises(all: Exercise[], f: LibraryFilter): Exercise[] {
  const words = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  return all
    .filter((e) => !f.category || e.category === f.category)
    .filter((e) => !f.target || e.targets.includes(f.target))
    .filter((e) => {
      if (!words.length) return true;
      const hay = `${e.name} ${e.cue} ${e.targets.join(' ')} ${e.category}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => (ORDER.get(a.category) ?? 0) - (ORDER.get(b.category) ?? 0) || a.name.localeCompare(b.name));
}

/** Whether following "harder version" links from one exercise arrives at another (or they are the same). */
export function leadsTo(from: string, to: string, all: Exercise[]): boolean {
  const next = new Map(all.map((e) => [e.id, e.nextId]));
  const seen = new Set<string>();
  for (let cur: string | undefined = from; cur && !seen.has(cur); cur = next.get(cur)) {
    if (cur === to) return true;
    seen.add(cur);
  }
  return false;
}

/** The whole progression an exercise belongs to, easiest first. */
export function progressionChain(id: string, all: Exercise[]): Exercise[] {
  const byId = new Map(all.map((e) => [e.id, e]));
  const prevOf = new Map<string, string>();
  for (const e of all) if (e.nextId) prevOf.set(e.nextId, e.id);

  let start = id;
  const seen = new Set<string>([start]);
  while (prevOf.has(start) && !seen.has(prevOf.get(start)!)) {
    start = prevOf.get(start)!;
    seen.add(start);
  }
  const chain: Exercise[] = [];
  const walked = new Set<string>();
  let cur: string | undefined = start;
  while (cur && byId.has(cur) && !walked.has(cur)) {
    walked.add(cur);
    chain.push(byId.get(cur)!);
    cur = byId.get(cur)!.nextId;
  }
  return chain;
}
