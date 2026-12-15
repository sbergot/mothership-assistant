export interface PortraitRecord {
  id: string;
  name: string;
  folder: string;
  relativePath: string;
  mimeType: string;
  size: number;
  importedAt: number;
  fingerprint: string;
  blob: Blob;
}

export interface PortraitImportResult {
  added: number;
  duplicates: number;
  unsupported: number;
  failed: number;
}

const DATABASE_NAME = "mothership-portrait-library";
const DATABASE_VERSION = 1;
const STORE_NAME = "portraits";
const MAX_WIDTH = 512;
const MAX_HEIGHT = 640;
const SUPPORTED_IMAGE_MIME_TYPES = new Set(["image/avif", "image/bmp", "image/gif", "image/jpeg", "image/png", "image/webp"]);

let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser does not support a local portrait library."));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("fingerprint", "fingerprint", { unique: true });
        store.createIndex("name", "name", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      databasePromise = undefined;
      reject(request.error ?? new Error("Could not open the portrait library."));
    };
    request.onblocked = () => {
      databasePromise = undefined;
      reject(new Error("The portrait library is busy in another tab. Close the other tab and try again."));
    };
  });
  return databasePromise;
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `portrait-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function getRelativePath(file: File): string {
  return (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
}

function getFingerprint(file: File): string {
  return `${getRelativePath(file).toLowerCase()}|${file.size}|${file.lastModified}`;
}

function isSupportedImage(file: File): boolean {
  return SUPPORTED_IMAGE_MIME_TYPES.has(file.type.toLowerCase()) || /\.(avif|bmp|gif|jpe?g|png|webp)$/i.test(file.name);
}

async function optimizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);

    const preferredType = file.type === "image/png" ? "image/png" : "image/webp";
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, preferredType, preferredType === "image/png" ? undefined : 0.88);
    });
    if (blob) return blob;
    const fallback = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!fallback) throw new Error("Could not optimize this image.");
    return fallback;
  } finally {
    bitmap.close();
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Portrait library request failed."));
  });
}

export async function listPortraits(): Promise<PortraitRecord[]> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, "readonly");
  const records = await requestResult(transaction.objectStore(STORE_NAME).getAll() as IDBRequest<PortraitRecord[]>);
  return records.sort((a, b) => a.name.localeCompare(b.name));
}

export async function importPortraitFiles(
  files: File[],
  onProgress?: (processed: number, total: number) => void
): Promise<PortraitImportResult> {
  const database = await openDatabase();
  const existing = await listPortraits();
  const fingerprints = new Set(existing.map((portrait) => portrait.fingerprint));
  const records: PortraitRecord[] = [];
  const imageFiles = files.filter(isSupportedImage);
  const result: PortraitImportResult = { added: 0, duplicates: 0, unsupported: files.length - imageFiles.length, failed: 0 };

  for (let index = 0; index < imageFiles.length; index += 1) {
    const file = imageFiles[index];
    const fingerprint = getFingerprint(file);
    if (fingerprints.has(fingerprint)) {
      result.duplicates += 1;
      onProgress?.(index + 1, imageFiles.length);
      continue;
    }
    try {
      const blob = await optimizeImage(file);
      const relativePath = getRelativePath(file);
      const pathParts = relativePath.split(/[\\/]/).filter(Boolean);
      records.push({
        id: makeId(),
        name: file.name.replace(/\.[^.]+$/, ""),
        folder: pathParts.length > 1 ? pathParts[pathParts.length - 2] : "Imported",
        relativePath,
        mimeType: blob.type || file.type || "image/jpeg",
        size: blob.size,
        importedAt: Date.now(),
        fingerprint,
        blob,
      });
      fingerprints.add(fingerprint);
      result.added += 1;
    } catch {
      result.failed += 1;
    }
    onProgress?.(index + 1, imageFiles.length);
  }

  if (records.length) {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      records.forEach((record) => store.put(record));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Could not save portraits."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Portrait import was interrupted."));
    });
  }
  return result;
}

export async function deletePortrait(id: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, "readwrite");
  await requestResult(transaction.objectStore(STORE_NAME).delete(id));
}

export async function getPortraitDataUrl(id: string): Promise<string> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, "readonly");
  const record = await requestResult(transaction.objectStore(STORE_NAME).get(id) as IDBRequest<PortraitRecord | undefined>);
  if (!record) throw new Error("This portrait is no longer in the library.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the selected portrait."));
    reader.readAsDataURL(record.blob);
  });
}

export function formatPortraitSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
