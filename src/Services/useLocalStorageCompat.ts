import * as storageModule from "use-local-storage";
import type { Dispatch, SetStateAction } from "react";
import { resolveStorageHook } from "./resolveStorageHook";

type StorageHook = <T>(key: string, initialValue: T) => [T, Dispatch<SetStateAction<T>>];

// Normalize ESM and CommonJS default-export wrappers without changing storage keys or data.
export default function useLocalStorageCompat<T>(key: string, initialValue: T): [T, Dispatch<SetStateAction<T>>] {
  const useStorage = resolveStorageHook(storageModule) as StorageHook;
  return useStorage(key, initialValue);
}
