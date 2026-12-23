export function resolveStorageHook(moduleValue: unknown): Function {
  let candidate = moduleValue;
  const seen = new Set<unknown>();
  while (candidate !== null && typeof candidate === "object" && !seen.has(candidate)) {
    seen.add(candidate);
    const exports = candidate as Record<string, unknown>;
    candidate = exports.default ?? exports.useLocalStorage;
  }
  if (typeof candidate !== "function") {
    throw new TypeError("Unable to resolve use-local-storage hook export");
  }
  return candidate;
}
