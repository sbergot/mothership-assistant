import assert from "node:assert/strict";
import { resolveStorageHook } from "../src/Services/resolveStorageHook.ts";
const hook = () => ["saved", () => {}];
for (const value of [hook, {default: hook}, {default: {default: hook}}, {useLocalStorage: hook}, {default: {useLocalStorage: hook}}]) {
  assert.equal(resolveStorageHook(value), hook);
  assert.equal(resolveStorageHook(value)()[0], "saved");
}
assert.throws(() => resolveStorageHook({}), TypeError);
const cyclic = {}; cyclic.default = cyclic;
assert.throws(() => resolveStorageHook(cyclic), TypeError);
console.log("Storage export compatibility: 7 cases passed");
