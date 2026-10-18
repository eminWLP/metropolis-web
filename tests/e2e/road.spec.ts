import { expect, test } from "@playwright/test";

// İlk E2E (M3 kapanış sonrası): sahne açılır, HUD canlı, fareyle yol çizilir ve
// komut kuyruğundaki ipucu görünür. Metinler HUD veri satırlarından okunur.

test("sahne açılır ve HUD canlıdır", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-block")).toContainText("sim adım");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveCount(1);
});

test("fareyle yol çizimi komutu kuyruğa girer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });

  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;

  // Tek hücrelik beyaz gölge: hafif kaydırarak başla (harita merkezine denk gelmesin).
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 42, cy);
  await page.mouse.move(cx + 84, cy);
  await page.mouse.up();

  await expect(page.locator(".hud-hint")).toContainText("komut kuyruğa alındı: sokak", { timeout: 5000 });
});

test("B tuşu aracı caddeye kaydırır", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-tool")).toContainText("sokak", { timeout: 15000 });
  await page.keyboard.press("b");
  await expect(page.locator(".hud-tool")).toContainText("cadde", { timeout: 5000 });
});
