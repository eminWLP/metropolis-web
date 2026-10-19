const DATABASE_NAME = "metropolis-city-save";
const STORE_NAME = "saves";
const SAVE_ID = "autosave";
const FORMAT = "metropolis-city-save";
const VERSION = 1;
const MAX_SAVE_BYTES = 5 * 1024 * 1024;

export interface CitySaveFile {
  readonly format: typeof FORMAT;
  readonly version: typeof VERSION;
  readonly state: string;
}

export async function readCitySave(): Promise<string | null> {
  const database = await openDatabase();
  try {
    const value = await requestValue<unknown>(database, "readonly", (store) => store.get(SAVE_ID));
    if (value === undefined) return null;
    return parseCitySave(JSON.stringify(value)).state;
  } finally { database.close(); }
}

export async function writeCitySave(state: string): Promise<void> {
  validateStateSize(state);
  const database = await openDatabase();
  try {
    await requestValue<IDBValidKey>(database, "readwrite", (store) => store.put({ format: FORMAT, version: VERSION, state } satisfies CitySaveFile, SAVE_ID));
  } finally { database.close(); }
}

export async function clearCitySave(): Promise<void> {
  const database = await openDatabase();
  try { await requestValue<undefined>(database, "readwrite", (store) => store.delete(SAVE_ID)); }
  finally { database.close(); }
}

export function parseCitySave(raw: string): CitySaveFile {
  if (new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES + 256) throw new Error("Kayıt 5 MB sınırını aşıyor");
  let value: unknown;
  try { value = JSON.parse(raw) as unknown; }
  catch { throw new Error("Kayıt dosyası geçerli JSON değil"); }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("Kayıt dosyası biçimi geçersiz");
  const record = value as Record<string, unknown>;
  if (record.format !== FORMAT || record.version !== VERSION || typeof record.state !== "string") {
    throw new Error("Kayıt biçimi desteklenmiyor");
  }
  validateStateSize(record.state);
  return { format: FORMAT, version: VERSION, state: record.state };
}

export function downloadCitySave(state: string): void {
  const file = new Blob([JSON.stringify({ format: FORMAT, version: VERSION, state } satisfies CitySaveFile, null, 2)], {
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
