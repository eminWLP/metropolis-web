import { expect, test, type Page } from "@playwright/test";

/**
 * Faz 1 Adım 4 — erişilebilirlik ve dar ekran E2E (TESTING §5, NFR-A11Y-001):
 * (1) TAB ile tüm etkileşimli kontroller gezilir, sıra mantıklıdır, odak halkası
 *     görünürdür; (2) Enter/Space odaklı denetimi etkinleştirir; (3) girdi
 *     alanlarında yazma oyun kısayollarına karışmaz; (4) prefers-reduced-motion
 *     altında animasyon/geçiş süresi 0'dır; (5) 1280×720 kadrajda paneller
 *     taşmaz ve örtüşmez (onboarding dahil).
 * Klavye kısayolu EKLENMEZ (FR-UI-005 M9+); yalnız gezinme/odak davranışı ölçülür.
 */

const BOOT_HINT = "sol çizim";

/** Sekme döngüsüyle beklenen odak sırası (DOM sırası: şehir → rehber → bilgi → çevrimiçi → kayıt). */
const EXPECTED_FOCUS_ORDER: readonly string[] = [
  "Şehir durumu",
  "Rehberi atla",
  "Elektrik",
  "Su",
  "Arazi değeri",
  "Kapat",
  "Oyun sunucusu WebSocket adresi",
  "Oda kodu",
  "Oda kur",
  "Odaya katıl",
  "Devam et",
  "Yerel moda geç",
  "Kayıt yuvası",
  "Şimdi kaydet",
  "Yuvadan yükle",
  "Dosyaya aktar",
  "Dosyadan yükle"
];

interface FocusProbe {
  readonly name: string;
  readonly outlineStyle: string;
  readonly outlineWidth: string;
}

async function boot(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText(BOOT_HINT, { timeout: 15000 });
}

test("TAB tüm etkileşimli kontrolleri sırayla dolaşır ve odak halkası görünür", async ({ page }) => {
  await boot(page);

  const visited: string[] = [];
  const missingOutline: string[] = [];
  // 40 sınırı: 17 denetim + sarmalayarak devam eden turlar; sonsuz döngüye izin vermez.
  for (let step = 0; step < 40; step++) {
    await page.keyboard.press("Tab");
    const probe = await page.evaluate((): FocusProbe | null => {
      const element = document.activeElement;
      if (element === null || element === document.body) return null;
      const style = getComputedStyle(element);
      return {
        name: (element.getAttribute("aria-label") ?? element.textContent ?? "").trim(),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth
      };
    });
    if (probe === null) continue; // odak tarayıcı arayüzüne çıkmış olabilir
    visited.push(probe.name);
    if (probe.outlineStyle === "none" || probe.outlineWidth === "0px") missingOutline.push(probe.name);
  }

  const visitedText = visited.join(" | ");
  let cursor = 0;
  for (const expected of EXPECTED_FOCUS_ORDER) {
    const index = visited.findIndex((name, position) => position >= cursor && name.includes(expected));
    expect(index, `"${expected}" odak sırasında görünmedi; görülen: ${visitedText}`).toBeGreaterThan(-1);
    cursor = index + 1;
  }
  expect(missingOutline, `odak halkasız: ${missingOutline.join(" | ")}`).toEqual([]);
});

test("Enter ve Space odaklı denetimleri etkinleştirir; rehber kapanınca odak kaybolmaz", async ({ page }) => {
  await boot(page);

  // Enter: Şehir durumu başlığı yerleşik details/summary ile açılır.
  // Gelişim bölümü de ayını sınıfı taşır; ilk başlık şehir durumudur.
  await page.locator(".explain-header").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Talep", { exact: true })).toBeVisible();

  // Space: hız kısayolu odaklı düğmeyi devralmaz; bilgi görünümü düğmesi çalışır.
  const infoPanel = page.getByRole("region", { name: "Bilgi görünümleri" });
  const powerButton = infoPanel.getByRole("button", { name: "Elektrik" });
  await powerButton.focus();
  await page.keyboard.press("Space");
  await expect(powerButton).toHaveAttribute("aria-pressed", "true");
  await expect(infoPanel.getByRole("status")).not.toHaveText("Bir görünüm seç");

  // Enter: rehber atılır; odak kaldırılan düğümde kalmaz. Tarayıcı kaldırım
  // noktasından gezinmeye sürer (kanıt: Tab, kaldırılan düğümü izleyen canlı
  // denetime iner — hedef etiket DOM ucuna göre değişebilir; tür üzerinden
  // odaklanılabilir denetime inme doğrulanır).
  await page.getByRole("button", { name: "Rehberi atla" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Başlangıç rehberi" })).toHaveCount(0);
  await page.keyboard.press("Tab");
  const nextTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
  expect(["BUTTON", "SUMMARY", "A", "INPUT", "SELECT", "TEXTAREA"]).toContain(nextTag);
});

test("girdi alanlarında yazma oyun kısayollarına karışmaz; Tab orada da gezinir", async ({ page }) => {
  await boot(page);

  const address = page.getByLabel("Oyun sunucusu WebSocket adresi");
  const toolBefore = (await page.locator(".hud-tool").textContent()) ?? "";
  const speedBefore = ((await page.locator(".hud-block").textContent()) ?? "").match(/hız ×\d+/)?.[0] ?? "";

  await address.click();
  // Araç (g, z) ve hız (3) tuşlarına basarak yazılır; girdi bağlamı devralınmamalı.
  await page.keyboard.type("g3z");
  await expect(address).toHaveValue(/g3z/);
  await expect(page.locator(".hud-tool")).toHaveText(toolBefore);
  const speedAfter = ((await page.locator(".hud-block").textContent()) ?? "").match(/hız ×\d+/)?.[0] ?? "";
  expect(speedAfter).toBe(speedBefore);

  // Girdide Tab, araç döngüsünü değil doğal odak gezinmesini yürütür.
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Oda kodu")).toBeFocused();
});

test("prefers-reduced-motion altında animasyon ve geçiş süresi 0 saniye", async ({ page }) => {
  await boot(page);

  const panel = page.locator('section[aria-label="Şehir kaydı"]');
  await panel.evaluate((element) => {
    element.style.transitionDuration = "0.4s";
    element.style.animationDuration = "0.4s";
  });

  // Kural olmadan satır içi süre görünür (eksenin canlı kanıtı).
  expect(await panel.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe("0.4s");

  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await panel.evaluate((element) => getComputedStyle(element).transitionDuration)).toBe("0s");
  expect(await panel.evaluate((element) => getComputedStyle(element).animationDuration)).toBe("0s");
});

test.describe("1280×720 kadraj", () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test("tüm paneller kadraj içinde kalır ve birbirini örtmez", async ({ page }) => {
    await boot(page);

    const panels: readonly { readonly name: string; readonly selector: string; readonly up: number }[] = [
      // HUD: .hud-block → mount → stilli kabuk (konum, dolgu ve çerçeve kabuktadır).
      { name: "HUD", selector: ".hud-block", up: 2 },
      { name: "Şehir durumu", selector: ".explain-panel", up: 0 },
      { name: "Başlangıç rehberi", selector: 'section[aria-label="Başlangıç rehberi"]', up: 0 },
      { name: "Bilgi görünümleri", selector: 'section[aria-label="Bilgi görünümleri"]', up: 0 },
      { name: "Çevrimiçi oda", selector: 'section[aria-label="Çevrimiçi oda"]', up: 0 },
      { name: "Şehir kaydı", selector: 'section[aria-label="Şehir kaydı"]', up: 0 }
    ];

    const boxes = await page.evaluate((entries) => entries.map((entry) => {
      let target: Element | null = document.querySelector(entry.selector);
      if (target === null) throw new Error(`panel bulunamadı: ${entry.selector}`);
      for (let level = 0; level < entry.up && target !== null; level++) target = target.parentElement;
      if (target === null) throw new Error(`üst element eksik: ${entry.selector}`);
      const rect = target.getBoundingClientRect();
      return { name: entry.name, x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    }), panels.map(({ name, selector, up }) => ({ name, selector, up })));

    for (const box of boxes) {
      expect(box.width, `${box.name} görünür değil`).toBeGreaterThan(0);
      expect(box.x, `${box.name} sol kenarı kadraj dışında`).toBeGreaterThanOrEqual(0);
      expect(box.y, `${box.name} üst kenarı kadraj dışında`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${box.name} sağ kenarı taşmış`).toBeLessThanOrEqual(1280.5);
      expect(box.y + box.height, `${box.name} alt kenarı taşmış`).toBeLessThanOrEqual(720.5);
    }

    for (let first = 0; first < boxes.length; first++) {
      for (let second = first + 1; second < boxes.length; second++) {
        const a = boxes[first]!;
        const b = boxes[second]!;
        const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        const detail = `${a.name} [${Math.round(a.x)},${Math.round(a.y)},${Math.round(a.width)}×${Math.round(a.height)}] ↔ ` +
          `${b.name} [${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.width)}×${Math.round(b.height)}]`;
        expect(overlapX <= 0 || overlapY <= 0, `${detail} örtüşüyor`).toBe(true);
      }
    }
  });
});
