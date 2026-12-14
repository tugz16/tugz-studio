import type { SiteConfig } from "@/types";

export type Path = (string | number)[];
export type History = { past: SiteConfig[]; present: SiteConfig; future: SiteConfig[]; last: { key: string; at: number } };
export type Action =
  | { type: "set"; path: Path; value: unknown; at: number }
  | { type: "replace"; site: SiteConfig }
  | { type: "load"; site: SiteConfig }
  | { type: "undo" }
  | { type: "redo" };

const LIMIT = 100;
const none = { key: "", at: 0 };

/** Copies only the objects along the path, so untouched parts keep their identity. */
export function setIn<T>(obj: T, [k, ...rest]: Path, value: unknown): T {
  if (k === undefined) return value as T;
  const copy = (Array.isArray(obj) ? [...obj] : { ...obj }) as Record<string | number, unknown>;
  copy[k] = setIn(copy[k], rest, value);
  return copy as T;
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export const startHistory = (site: SiteConfig): History => ({ past: [], present: site, future: [], last: none });

export function reducer(h: History, a: Action): History {
  const push = (site: SiteConfig, last = none): History => ({ past: [...h.past, h.present].slice(-LIMIT), present: site, future: [], last });
  switch (a.type) {
    case "set": {
      const present = setIn(h.present, a.path, a.value);
      const key = a.path.join(".");
      // Typing in one field is a single undo step until there is a pause.
      if (key === h.last.key && a.at - h.last.at < 900) return { ...h, present, future: [], last: { key, at: a.at } };
      return push(present, { key, at: a.at });
    }
    case "replace": return push(a.site);
    case "load": return startHistory(a.site);
    case "undo": return h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future], last: none } : h;
    case "redo": return h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), last: none } : h;
  }
}
