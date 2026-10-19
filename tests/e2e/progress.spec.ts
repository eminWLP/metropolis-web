import { expect, test } from "@playwright/test";

// Faz 1 Adım 3 e2e: Gelişim bölümü (FR-PROG-001) + takip edilen vatandaş
// paneli (FR-CIT-002, C15). Kanıt disiplini: bu spec CI/sahip oturumda
// çalıştırılır; bileşen iddiaları DOM birim testiyle değil burada sınanır.
// Vatandaş seçimi için otomatik kayıt boş şehirde hane içermez; kayıt
// zarfına stateCodec doğrulamasından geçen tek hane enjekte edilir
// (zones byte + bina demeti + hane demeti eşleşmelidir).

test("şehir paneli Gelişin bölümünü kilitli koşul metniyle gösterir", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("region", { name: "Şehir durumu ve nedenleri" });
  await expect(panel.getByText(/Şehir durumu · Nüfus 0 · Kasa/)).toBeVisible({ timeout: 15000 });
  await panel.getByText(/Şehir durumu · Nüfus 0 · Kasa/).click();
  await expect(page.getByText("Gelişim", { exact: true })).toBeVisible();
  // Boş şehirde üç ölçüt de kilitli; koşul metni summary'de basılı kalır (§13).
  await expect(page.getByText("Nüfus · — · 0% · En az 100 nüfus (0/100)")).toBeVisible();
  await expect(page.getByText(/Hizmet kapsaması · — .*henüz konut yok/)).toBeVisible();
  await expect(page.getByText(/Bütçe istikrarı · — .*En az 3 dönem/)).toBeVisible();
});

test("vatandaş paneli boş durum metnini ve select'i gösterir", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("region", { name: "Takip edilen vatandaş" });
  await expect(panel.getByRole("combobox", { name: "Takip edilen vatandaş" })).toBeVisible({ timeout: 15000 });
  await expect(panel.getByText("Vatandaş seçilmedi — listeden bir hane seçin")).toBeVisible();
});

test("select ile hane seçilince gün satırları ve olasılık satırları çıkar", async ({ page }) => {
  // Tek haneli, duraklatılmış bir şehir zarfı hazırla: bina zon haritasıyla
  // ve hane bina doluluğuyla uyuşmak zorunda (stateCodec doğrulaması).
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });
  await page.evaluate(async () => {
    const zones = new Uint8Array(32 * 32);
    zones[37] = 1; // ZONE_RD
    let binary = "";
    for (const byte of zones) binary += String.fromCharCode(byte);
    const state = {
      seed: 7,
      tick: 6300, // gün 7 (0 tabanlı); gün satırları son 7 günü kapsar
      speed: 0,
      applied: 0,
      zones: btoa(binary),
      buildings: [[1, 37, 1, 1, 1, 1, 0, 0]],
      nextBuildingId: 2,
      households: [[1, 1, 0, 900, 3]],
      nextHouseholdId: 2,
      pending: [],
      events: []
    };
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("metropolis-city-save", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("saves");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("saves", "readwrite");
      transaction.objectStore("saves").put(
        { format: "metropolis-city-save", version: 2, state: JSON.stringify(state), savedAt: Date.now() },
        "autosave"
      );
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  });

  await page.reload();
  const panel = page.getByRole("region", { name: "Takip edilen vatandaş" });
  const select = panel.getByRole("combobox", { name: "Takip edilen vatandaş" });
  await expect(select.locator("option")).not.toHaveCount(1, { timeout: 15000 });
  await select.selectOption("1");
  await expect(panel.getByText(/Hane 1 · Bina 1 · Doğum günü 0/)).toBeVisible();
  await expect(panel.getByText(/Bugün \(gün 8\): (çalış|okul|ev)/)).toBeVisible();
  await expect(panel.getByText(/Gün \d+: (çalış|okul|ev)/).first()).toBeVisible();
  await expect(panel.getByText("iş olasılığı: 0.60 × 100 = 60")).toBeVisible();
});
