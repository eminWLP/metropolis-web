const DATABASE_NAME = "metropolis-city-save";
const STORE_NAME = "saves";
const FORMAT = "metropolis-city-save";
const VERSION = 2;
const MAX_SAVE_BYTES = 5 * 1024 * 1024;

/** Kullanılabilir kayıt yuvaları: otomatik kayıt + üç manuel yuva. */
export type SaveSlotId = "autosave" | "slot-1" | "slot-2" | "slot-3";
export const AUTOSAVE_SLOT: SaveSlotId = "autosave";
export const SAVE_SLOT_IDS: readonly SaveSlotId[] = ["autosave", "slot-1", "slot-2", "slot-3"];

export interface CitySaveFile {
  readonly format: typeof FORMAT;
  readonly version: typeof VERSION;
  readonly state: string;
  /** Epoch ms; v1 kayıtlarında alan yoktur — migrasyon null üretir. */
  readonly savedAt: number | null;
}

export interface CitySaveEntry {
  readonly id: SaveSlotId;
  readonly present: boolean;
  readonly savedAt: number | null;
  readonly corrupt: boolean;
}

/** DOM'dan gelen yuva değeri güvenilmez girdidir; uygulama sınırında allowlist ile daraltılır. */
export function isSaveSlotId(value: string): value is SaveSlotId {
  return (SAVE_SLOT_IDS as readonly string[]).includes(value);
}

/**
 * Zarf sürüm matrisi: her desteklenen sürüm güncel sürüme (2) taşınır.
 * Okuma yönü eskiden yeniye tek satırlık genişletilir; yazma yönü daima güncel sürümdür.
 */
const ENVELOPE_MIGRATIONS: Readonly<Record<number, (record: Record<string, unknown>) => CitySaveFile>> = {
  1: (record) => ({ format: FORMAT, version: VERSION, state: record.state as string, savedAt: null }),
  2: (record) => {
    if (typeof record.savedAt !== "number") throw new Error("Kayıt biçimi desteklenmiyor");
    return { format: FORMAT, version: VERSION, state: record.state as string, savedAt: record.savedAt };
  }
};

export function parseCitySave(raw: string): CitySaveFile {
  if (new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES + 256) throw new Error("Kayıt 5 MB sınırını aşıyor");
  let value: unknown;
  try { value = JSON.parse(raw) as unknown; }
  catch { throw new Error("Kayıt dosyası geçerli JSON değil"); }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("Kayıt dosyası biçimi geçersiz");
  const record = value as Record<string, unknown>;
  if (record.format !== FORMAT || typeof record.state !== "string" || typeof record.version !== "number") {
    throw new Error("Kayıt biçimi desteklenmiyor");
  }
  const migrate = ENVELOPE_MIGRATIONS[record.version];
  if (migrate === undefined) throw new Error(`Kayıt zarfı desteklenmiyor (sürüm ${String(record.version)})`);
  const file = migrate(record);
  validateStateSize(file.state);
  return file;
}

/** Depodaki ham değeri yuva listelemesi için sınıflandırır (bozuk zarf ayrımı dahil). */
export function describeSaveValue(value: unknown): { readonly savedAt: number | null; readonly corrupt: boolean } {
  const raw = JSON.stringify(value);
  if (raw === undefined) return { savedAt: null, corrupt: true };
  try { return { savedAt: parseCitySave(raw).savedAt, corrupt: false }; }
  catch { return { savedAt: null, corrupt: true }; }
}

export async function listCitySaves(): Promise<readonly CitySaveEntry[]> {
  const database = await openDatabase();
  try {
    const { keys, values } = await requestAll(database);
    return SAVE_SLOT_IDS.map((id) => {
      const index = keys.indexOf(id);
      if (index === -1) return { id, present: false, savedAt: null, corrupt: false };
      const info = describeSaveValue(values[index]);
      return { id, present: true, savedAt: info.savedAt, corrupt: info.corrupt };
    });
  } finally { database.close(); }
}

export async function readCitySave(slot: SaveSlotId = AUTOSAVE_SLOT): Promise<string | null> {
  const database = await openDatabase();
  try {
    const value = await requestValue<unknown>(database, "readonly", (store) => store.get(slot));
    if (value === undefined) return null;
    return parseCitySave(JSON.stringify(value)).state;
  } finally { database.close(); }
}

export async function writeCitySave(state: string, slot: SaveSlotId = AUTOSAVE_SLOT): Promise<void> {
  validateStateSize(state);
  const database = await openDatabase();
  try {
    const file = { format: FORMAT, version: VERSION, state, savedAt: Date.now() } satisfies CitySaveFile;
    await requestValue<IDBValidKey>(database, "readwrite", (store) => store.put(file, slot));
  } finally { database.close(); }
}

export async function clearCitySave(slot: SaveSlotId = AUTOSAVE_SLOT): Promise<void> {
  const database = await openDatabase();
  try { await requestValue<undefined>(database, "readwrite", (store) => store.delete(slot)); }
  finally { database.close(); }
}

export function downloadCitySave(state: string): void {
  const file = new Blob([JSON.stringify({ format: FORMAT, version: VERSION, state, savedAt: Date.now() } satisfies CitySaveFile, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `metropolis-sehir-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function validateStateSize(state: string): void {
  if (new TextEncoder().encode(state).byteLength > MAX_SAVE_BYTES) throw new Error("Şehir kaydı 5 MB sınırını aşıyor");
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Tarayıcı kayıt deposu açılamadı"));
    request.onblocked = () => reject(new Error("Kayıt deposu başka bir sekmede kilitli"));
  });
}

function requestValue<T>(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  requestOf: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    const request = requestOf(transaction.objectStore(STORE_NAME));
    let result: T | undefined;
    request.onsuccess = () => { result = request.result; };
    transaction.oncomplete = () => resolve(result as T);
    request.onerror = () => reject(new Error("Tarayıcı kayıt deposu isteği başarısız"));
    transaction.onabort = () => reject(new Error("Tarayıcı kayıt işlemi iptal edildi"));
    transaction.onerror = () => reject(new Error("Tarayıcı kayıt işlemi başarısız"));
  });
}

/** getAllKeys/getAll aynı işlemde aynı anahtar sırasını döndürür; yuva listesi bu çiftten kurulur. */
function requestAll(database: IDBDatabase): Promise<{ readonly keys: IDBValidKey[]; readonly values: unknown[] }> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const keysRequest = store.getAllKeys();
    const valuesRequest = store.getAll();
    let keys: IDBValidKey[] = [];
    let values: unknown[] = [];
    keysRequest.onsuccess = () => { keys = keysRequest.result; };
    valuesRequest.onsuccess = () => { values = valuesRequest.result; };
    transaction.oncomplete = () => resolve({ keys, values });
    transaction.onerror = () => reject(new Error("Tarayıcı kayıt deposu isteği başarısız"));
    transaction.onabort = () => reject(new Error("Tarayıcı kayıt işlemi iptal edildi"));
  });
}
