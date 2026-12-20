import { Entry, EntryRecord, Repository } from "BaseTypes";
import useLocalStorage from "Services/useLocalStorageCompat";

/** Generate an ID in browsers with Web Crypto, with a collision-resistant fallback for older contexts. */
export function uuidv4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
      const random = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
      return (character === "x" ? random : (random & 3) | 8).toString(16);
    });
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/** Validate persisted records before exposing them to the UI. Invalid rows are ignored, not fatal. */
export function normalizeEntryRecord<T>(value: unknown): EntryRecord<T> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const normalized: EntryRecord<T> = {};
  Object.entries(value as Record<string, unknown>).forEach(([key, candidate]) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return;
    const entry = candidate as Partial<Entry<T>>;
    if (typeof entry.id !== "string" || !entry.id || !("value" in entry)) return;
    normalized[key] = { id: entry.id, value: entry.value as T };
  });
  return normalized;
}

export function updateEntryRecord<T>(
  record: EntryRecord<T>,
  id: string,
  setter: (value: T) => T
): EntryRecord<T> {
  const current = record[id];
  if (!current) return record;
  return { ...record, [id]: { id, value: setter(current.value) } };
}

export function deleteEntryRecord<T>(record: EntryRecord<T>, id: string): EntryRecord<T> {
  if (!record[id]) return record;
  const next = { ...record };
  delete next[id];
  return next;
}

export function createRepository<T>(key: string) {
  function useRepository(): Repository<T> {
    const [stateRepo, setStateRepo] = useLocalStorage<EntryRecord<T>>(key, {});

    function saveNew(newVal: T) {
      const newId = uuidv4();
      setStateRepo((repo) => ({
        ...normalizeEntryRecord<T>(repo),
        [newId]: { id: newId, value: newVal },
      }));
      return newId;
    }

    function update(id: string, setter: (c: T) => T) {
      setStateRepo((repo) => updateEntryRecord(normalizeEntryRecord<T>(repo), id, setter));
    }

    function deleteEntry(entry: Entry<T>) {
      setStateRepo((repo) => deleteEntryRecord(normalizeEntryRecord<T>(repo), entry.id));
    }

    function getEntries() {
      return Object.values(normalizeEntryRecord<T>(stateRepo));
    }

    function getEntry(id: string) {
      return normalizeEntryRecord<T>(stateRepo)[id]?.value;
    }

    function reload() {
      try {
        const raw = localStorage.getItem(key);
        setStateRepo(normalizeEntryRecord<T>(raw ? JSON.parse(raw) : {}));
      } catch {
        // Keep the in-memory copy if storage is unavailable or contains malformed JSON.
      }
    }

    return { saveNew, update, deleteEntry, getEntries, getEntry, reload };
  }
  return useRepository;
}

export function toDict<T, K extends string>(arr: T[], keySelector: (elt: T) => K): Record<K, T> {
  const res = {} as Record<K, T>;
  arr.forEach((elt) => { res[keySelector(elt)] = elt; });
  return res;
}
