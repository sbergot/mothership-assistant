import { describe, expect, test } from "vitest";
import { deleteEntryRecord, normalizeEntryRecord, updateEntryRecord, uuidv4 } from "./storageServices";

describe("repository persistence safeguards", () => {
  test("normalizes missing, malformed and legacy storage values without throwing", () => {
    expect(normalizeEntryRecord(null)).toEqual({});
    expect(normalizeEntryRecord("not an object")).toEqual({});
    expect(normalizeEntryRecord({ broken: null, noId: { value: 1 }, valid: { id: "valid", value: 2 } })).toEqual({
      valid: { id: "valid", value: 2 },
    });
  });

  test("updates an existing record immutably", () => {
    const source = { a: { id: "a", value: { count: 1 } } };
    const updated = updateEntryRecord(source, "a", (value) => ({ count: value.count + 1 }));
    expect(updated.a.value.count).toBe(2);
    expect(source.a.value.count).toBe(1);
  });

  test("ignores stale IDs rather than throwing during a delayed update", () => {
    const source = { a: { id: "a", value: 1 } };
    expect(updateEntryRecord(source, "deleted", (value) => value + 1)).toBe(source);
  });

  test("deletes only the requested record and safely ignores missing IDs", () => {
    const source = { a: { id: "a", value: 1 }, b: { id: "b", value: 2 } };
    expect(deleteEntryRecord(source, "a")).toEqual({ b: source.b });
    expect(deleteEntryRecord(source, "missing")).toBe(source);
  });

  test("creates unique-format IDs", () => {
    const first = uuidv4();
    const second = uuidv4();
    expect(first).toBeTruthy();
    expect(second).not.toBe(first);
  });
});
