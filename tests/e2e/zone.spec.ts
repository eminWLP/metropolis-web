import { expect, test } from "@playwright/test";

/**
 * M4 E2E: zon akışı — yol-cepsiz zon ret alır (no_road_access), yol-cepli
 * zon kuyruğa girer, Tab ile zon aracına geçilir (FR-ZONE-001, FR-ROAD-005).
 * NOT: canvasta perspektif nedeniyle hücre eşleme görüntüye bağımlıdır;
 * ret/kabul metinleri küçük sürüklemelerle stabil tutulur.
 */

test("yol-cepsiz zon ret alır; yol-cepli zon kuyruğa girer", async ({ page }) => {
  await page.goto("/");

  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;

  // 1) Yol yokken zon: Tab ile sokak → cadde → sil → konut düşük (3 kez)
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(page.locator(".hud-tool")).toContainText("konut düşük", { timeout: 5000 });

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 30, cy);
  await page.mouse.up();
  await expect(page.locator(".hud-hint")).toContainText("ret: no_road_access", { timeout: 5000 });

  // 2) K ile sokak aracına dön; yol çiz (merkezden sağa)
  await page.keyboard.press("k");
  await expect(page.locator(".hud-tool")).toContainText("sokak", { timeout: 5000 });

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 42, cy);
  await page.mouse.move(cx + 84, cy);
  await page.mouse.up();
  await expect(page.locator(".hud-hint")).toContainText("komut kuyruğa alındı: sokak", { timeout: 5000 });

  // 3) Tab ×3 ile konut düşük; yol-cepli kısa marquee (yol satırı ±1 içinde)
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(page.locator(".hud-tool")).toContainText("konut düşük", { timeout: 5000 });

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 20, cy);
  await page.mouse.up();
  await expect(page.locator(".hud-hint")).toContainText("komut kuyruğa alındı: konut düşük", { timeout: 5000 });
});

test("Z tuşu yıkım aracına geçer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-tool")).toContainText("sokak", { timeout: 15000 });
  await page.keyboard.press("z");
  await expect(page.locator(".hud-tool")).toContainText("yıkım", { timeout: 5000 });
});
