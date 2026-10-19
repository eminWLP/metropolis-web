import { expect, test, type Page } from "@playwright/test";

// M5 e2e: hizmet/altyapı araç akışı — klavye kısayolu ile araç, yol-cepli
// yerleşim, dolu hücre ret'i ve HUD altyapı çip satırı.
// Yarış disiplinleri: (1) yol komutu kuyruğa girdiği an değil SIM'in icra
// ettiği snapshot döndüğünde hücreler yol olur → ipucu durumu yoklanır;
// (2) perspektif hücre eşleme 20-40 px'i 1-4 satıra yayar → sabit ofset
// yerine aday hücre taranır (ghost "hazır" ipucu isabeti kanıttır).

async function hintOf(page: Page): Promise<string> {
  return (await page.locator(".hud-hint").textContent()) ?? "";
}

async function canvasCenter(page: Page): Promise<{ cx: number; cy: number }> {
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  return { cx: box!.x + box!.width / 2, cy: box!.y + box!.height / 2 };
}

async function drawCenterRoad(page: Page, cx: number, cy: number): Promise<void> {
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 42, cy);
  await page.mouse.move(cx + 84, cy);
  await page.mouse.up();
  await expect(page.locator(".hud-hint")).toContainText("komut kuyruğa alındı: sokak", { timeout: 5000 });
}

/** Aday ofsetleri ghost ipucuyla tarar; "hazır" isabetinde tıklayıp kuyruk ipucunu doğrular. */
async function scanAndPlace(page: Page, cx: number, cy: number, ready: string, queued: string): Promise<void> {
  const candidates: readonly [number, number][] = [
    [0, -16], [0, -28], [0, 16], [0, 28], [-16, -16], [16, -16], [-16, 16], [16, 16]
  ];
  const deadline = Date.now() + 10000;
  for (;;) {
    for (const [dx, dy] of candidates) {
      await page.mouse.move(cx + dx, cy + dy);
      if ((await hintOf(page)).includes(ready)) {
        await page.mouse.down();
        await page.mouse.up();
        await expect(page.locator(".hud-hint")).toContainText(queued, { timeout: 5000 });
        return;
      }
    }
    if (Date.now() > deadline) break; // yol icrası gecikse de aday bitmezse expect raporlasın
    await page.waitForTimeout(250);
  }
  throw new Error(`yerleşim adayı bulunamadı; son ipucu: ${await hintOf(page)}`);
}

test("altyapı çip satırı açılışta kendi görseline sahiptir", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-infra")).toContainText("altyapı: santral 0", { timeout: 15000 });
});

test("şehir paneli M6 nüfus, talep ve mutluluk metriklerini gösterir", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Şehir durumu ve nedenleri" })).toBeVisible();
  await expect(page.getByText(/Şehir durumu · Nüfus 0 · Kasa/)).toBeVisible();
  await page.getByText(/Şehir durumu · Nüfus 0 · Kasa/).click();
  await expect(page.getByText("Talep", { exact: true })).toBeVisible();
  await expect(page.getByText(/Mutluluk/).first()).toBeVisible();
});

test("elektrik görünümü üretici yokken kısıt varmış gibi boyamaz", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("region", { name: "Bilgi görünümleri" });
  await panel.getByRole("button", { name: "Elektrik" }).click();
  await expect(panel.getByRole("status")).toHaveText("Santral yok; simde elektrik kısıtı uygulanmıyor");
});

test("arazi değeri görünümü puan aralıklarını ve açıklamasını gösterir", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("region", { name: "Bilgi görünümleri" });
  await panel.getByRole("button", { name: "Arazi değeri" }).click();
  await expect(panel.getByRole("status")).toHaveText("Arazi değeri 25–100 · yol, altyapı ve hizmet yakınlığı");
  await expect(panel.getByText("0–19: çok düşük")).toBeVisible();
  await expect(panel.getByText("80–100: çok yüksek")).toBeVisible();
});

test("G ile santral aracı; yol-cepli boş hücrede yerleşim kuyruğa girer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });
  const { cx, cy } = await canvasCenter(page);
  await drawCenterRoad(page, cx, cy);

  await page.keyboard.press("g");
  await expect(page.locator(".hud-tool")).toContainText("santral", { timeout: 5000 });

  await scanAndPlace(page, cx, cy, "elektrik santralı: 1 hücre hazır", "komut kuyruğa alındı: elektrik santralı");
  await expect(page.locator(".hud-infra")).toContainText("santral 1", { timeout: 10000 });
  const panel = page.getByRole("region", { name: "Bilgi görünümleri" });
  await panel.getByRole("button", { name: "Elektrik" }).click();
  await expect(panel.getByRole("status")).toHaveText("Elektrik görünümü açık · turkuaz: bağlı");
});

test("yol hücresine hizmet yerleşimi ret alır", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });
  const { cx, cy } = await canvasCenter(page);
  await drawCenterRoad(page, cx, cy);

  await page.keyboard.press("p"); // polis istasyonu
  await expect(page.locator(".hud-tool")).toContainText("polis", { timeout: 5000 });

  // Merkez hücre yol olur olmaz (icra) ret ipucu gelmelidir.
  const want = "hizmet ret: yol taşıyor";
  const deadline = Date.now() + 10000;
  for (;;) {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.up();
    if ((await hintOf(page)).includes(want)) break;
    if (Date.now() > deadline) break;
    await page.waitForTimeout(350);
  }
  await expect(page.locator(".hud-hint")).toContainText(want, { timeout: 5000 });
});
