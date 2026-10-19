import { expect, test } from "@playwright/test";
import { Buffer } from "node:buffer";

const DATABASE = "metropolis-city-save";
const STORE = "saves";
const SAVE_ID = "autosave";

test("şehir kaydı yüklemeden sonra tick ve durumu korur", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });
  await page.getByRole("button", { name: "Şimdi kaydet" }).click();
  await expect(page.getByRole("status").last()).toHaveText("Şehir bu tarayıcıya kaydedildi");

  await page.evaluate(async ({ databaseName, storeName, saveId }) => {
    const openDatabase = (name: string, store: string): Promise<IDBDatabase> => new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(store);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const db = await openDatabase(databaseName, storeName);
    const envelope = await new Promise<unknown>((resolve, reject) => {
      const request = db.transaction(storeName, "readonly").objectStore(storeName).get(saveId);
      request.onsuccess = () => resolve(request.result as unknown);
      request.onerror = () => reject(request.error);
    }) as { state: string } | undefined;
    if (envelope === undefined) throw new Error("otomatik kayıt bulunamadı");
    const state = JSON.parse(envelope.state) as { tick: number; speed: number };
    state.tick = 900;
    state.speed = 0;
    envelope.state = JSON.stringify(state);
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).put(envelope, saveId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  }, { databaseName: DATABASE, storeName: STORE, saveId: SAVE_ID });

  await page.reload();
  await expect(page.locator(".hud-block")).toContainText("tick 900", { timeout: 15000 });
  await expect(page.getByText(/Şehir durumu · Nüfus/)).toBeVisible();
});

test("bozuk kayıt sim doğrulamasında reddedilir ve yeni şehir açılır", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });
  await page.evaluate(async ({ databaseName, storeName, saveId }) => {
    const openDatabase = (name: string, store: string): Promise<IDBDatabase> => new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(store);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const db = await openDatabase(databaseName, storeName);
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).put({ format: "metropolis-city-save", version: 1, state: "{" }, saveId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  }, { databaseName: DATABASE, storeName: STORE, saveId: SAVE_ID });

  await page.reload();
  await expect(page.locator(".hud-block")).toContainText("tick 0", { timeout: 15000 });
  await expect(page.locator(".hud-hint")).toContainText("kayıt yüklenemedi; yeni şehir açıldı", { timeout: 5000 });
});

test("geçersiz dosya içe aktarma mevcut otomatik kaydın üstüne yazmaz", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });
  await page.getByRole("button", { name: "Şimdi kaydet" }).click();
  await expect(page.getByRole("status").last()).toHaveText("Şehir bu tarayıcıya kaydedildi");
  const previousSave = await page.evaluate(async ({ databaseName, storeName, saveId }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const stored = await new Promise<{ state: string }>((resolve, reject) => {
      const request = db.transaction(storeName, "readonly").objectStore(storeName).get(saveId);
      request.onsuccess = () => resolve(request.result as { state: string });
      request.onerror = () => reject(request.error);
    });
    db.close();
    return stored.state;
  }, { databaseName: DATABASE, storeName: STORE, saveId: SAVE_ID });

  await page.locator('input[type="file"]').setInputFiles({
    name: "bozuk-sehir.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "metropolis-city-save", version: 1, state: "{" }))
  });
  await expect(page.getByRole("status").last()).toContainText("Kayıt geçersiz", { timeout: 10000 });
  const retainedSave = await page.evaluate(async ({ databaseName, storeName, saveId }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const stored = await new Promise<{ state: string }>((resolve, reject) => {
      const request = db.transaction(storeName, "readonly").objectStore(storeName).get(saveId);
      request.onsuccess = () => resolve(request.result as { state: string });
      request.onerror = () => reject(request.error);
    });
    db.close();
    return stored.state;
  }, { databaseName: DATABASE, storeName: STORE, saveId: SAVE_ID });
  expect(retainedSave).toBe(previousSave);
});

test("kayıt yuvaları ayrı saklanır ve yuvadan yükleme şehri geri getirir", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });

  // Varsayılan yuva otomatik kayıttır; bilinçli seçimle Yuva 1'e kayıt ikiye ayrışır.
  await page.getByRole("button", { name: "Şimdi kaydet" }).click();
  await expect(page.getByRole("status").last()).toHaveText("Şehir bu tarayıcıya kaydedildi");
  await page.getByLabel("Kayıt yuvası").selectOption("slot-1");
  await page.getByRole("button", { name: "Şimdi kaydet" }).click();
  await expect(page.getByRole("status").last()).toHaveText("Şehir Yuva 1'e kaydedildi");

  const keys = await page.evaluate(async ({ databaseName, storeName }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const stored = await new Promise<string[]>((resolve, reject) => {
      const request = db.transaction(storeName, "readonly").objectStore(storeName).getAllKeys();
      request.onsuccess = () => resolve(request.result as string[]);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return stored;
  }, { databaseName: DATABASE, storeName: STORE });
  expect(keys).toContain("autosave");
  expect(keys).toContain("slot-1");

  // Otomatik kaydı tick 900 + duraklatılmış bük: yalnız o yuva yeniden yüklenir.
  await page.evaluate(async ({ databaseName, storeName, saveId }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const envelope = await new Promise<{ state: string }>((resolve, reject) => {
      const request = db.transaction(storeName, "readonly").objectStore(storeName).get(saveId);
      request.onsuccess = () => resolve(request.result as { state: string });
      request.onerror = () => reject(request.error);
    });
    const state = JSON.parse(envelope.state) as { tick: number; speed: number };
    state.tick = 900;
    state.speed = 0;
    envelope.state = JSON.stringify(state);
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).put(envelope, saveId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  }, { databaseName: DATABASE, storeName: STORE, saveId: SAVE_ID });
  await page.reload();
  await expect(page.locator(".hud-block")).toContainText("tick 900", { timeout: 15000 });

  // Yuva 1'den yükle: sayfa yeniden başlar (seçim sıfırlanır) ve tick 900 kaybolur.
  await page.getByLabel("Kayıt yuvası").selectOption("slot-1");
  await page.getByRole("button", { name: "Yuvadan yükle" }).click();
  await expect(page.getByLabel("Kayıt yuvası")).toHaveValue("autosave", { timeout: 15000 });
  await expect(page.locator(".hud-block")).toContainText(/tick \d+/, { timeout: 15000 });
  await expect(page.locator(".hud-block")).not.toContainText("tick 900");
});
