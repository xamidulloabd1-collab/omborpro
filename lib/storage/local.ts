const PREFIX = 'omborpro:';

export const local = {
  get<T>(key: string, fallback?: T): T | undefined {
    if (typeof window === 'undefined') return fallback;
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v ? (JSON.parse(v) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {}
  },
  remove(key: string) {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(PREFIX + key);
  },
};
