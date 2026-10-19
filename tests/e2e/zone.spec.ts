import { expect, test, type Page } from "@playwright/test";

/**
 * M4 E2E: zon akışı — yol-cepsiz zon ret alır (no_road_access), yol-cepli
 * zon kuyruğa girer, Tab ile zon aracına geçilir (FR-ZONE-001, FR-ROAD-005).
 * NOT: canvasta perspektif nedeniyle hücre eşleme görüntüye bağımlıdır;
 * ret/kabul metinleri küçük sürüklemelerle stabil tutulur.
 */

/** Tab döngüsünü panellerin odağazincirine ezdirmeyecek şekilde hedef araca
 *  ilerletir: girdi/select odaklı basış araç ilerletmez (NFR-A11Y yazma
 *  yalıtımı), bu yüzden basış sayısı sabit değil döngüye bağlıdır.
 *  Ariyet sınırlı: arabaşka tur (TOOL_LADDER) uzunluğu 18'dir. */
async function tabToTool(page: Page, label: string, maxPresses = 30): Promise<void> {
  for (let press = 0; press < maxPresses; press++) {
    const tool = (await page.locator(".hud-tool").textContent()) ?? "";
    if (tool.includes(label)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab döngüsü ${maxPresses} basışta "${label}" aracına ulaşamadı`);
}

test("yol-cepsiz zon ret alır; yol-cepli zon kuyruğa girer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hud-hint")).toContainText("sol çizim", { timeout: 15000 });

  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;

  // 1) Yol yokken zon: Tab döngüsüyle konut düşük aracına ulaşılır.
  await tabToTool(page, "konut düşük");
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

  // 3) Tab döngüsüyle konut düşük; yol-cepli kısa marquee (yol satırı ±1 içinde).
  // Yarış disiplini: zon komutu enqueue anında sim'in ÖNCÜ frontage kontrolünden
  // geçer — yol komutu hâlâ kuyruktaysa ret döner. Bu yüzden önce ghost ipucu
  // retten çıkana dek (yol icra olana dek) yoklanır, sonra çizilir.
  await tabToTool(page, "konut düşük");
  await expect(page.locator(".hud-tool")).toContainText("konut düşük", { timeout: 5000 });

  const deadline = Date.now() + 10000;
  for (;;) {
    await page.mouse.move(cx + 2, cy);
    await page.mouse.move(cx, cy); // 2 px sallayarak pointermove'u tazele
    const hint = (await page.locator(".hud-hint").textContent()) ?? "";
    // Taze önizleme dengelesi: ret ipucu "… — ret: yol-cepi yok", kabul ipucu
    // "… hücre (yol-cepi olmayan hücre ret alır)" — ayırt edici karine "yol-cepi yok".
    if (hint.includes("konut düşük") && !hint.includes("yol-cepi yok")) break;
    if (Date.now() > deadline) break;
    await page.waitForTimeout(250);
  }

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
