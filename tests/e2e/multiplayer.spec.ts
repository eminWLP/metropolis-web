import { expect, test } from "@playwright/test";
import { createGameServer, type GameServer } from "../../src/server/gameServer";

let host: GameServer;
let serverUrl: string;
let roomCode = "";

test.beforeAll(async () => {
  host = createGameServer({ port: 0, autoTick: false, seed: 42 });
  const port = await host.listen();
  serverUrl = `ws://127.0.0.1:${port}/multiplayer`;
});

test.afterAll(async () => host.close());

test("iki browser aynı odaya bağlanır ve sunucu tick'ini birlikte işler", async ({ browser }) => {
  const first = await browser.newPage();
  const second = await browser.newPage();
  await first.goto("/");
  await second.goto("/");
  const firstPanel = first.getByRole("region", { name: "Çevrimiçi oda" });
  const secondPanel = second.getByRole("region", { name: "Çevrimiçi oda" });

  await expect(firstPanel.getByLabel("Oyun sunucusu WebSocket adresi")).toHaveValue("ws://localhost:8787/multiplayer");
  await firstPanel.getByLabel("Oyun sunucusu WebSocket adresi").fill(serverUrl);
  await firstPanel.getByRole("button", { name: "Oda kur" }).click();
  await expect(firstPanel.getByRole("status")).toContainText("kod", { timeout: 10000 });
  roomCode = (await firstPanel.getByLabel("Oda kodu").inputValue()).trim();
  expect(roomCode).not.toBe("");

  await secondPanel.getByLabel("Oyun sunucusu WebSocket adresi").fill(serverUrl);
  await secondPanel.getByLabel("Oda kodu").fill(roomCode);
  await secondPanel.getByRole("button", { name: "Odaya katıl" }).click();
  await expect(secondPanel.getByRole("status")).toContainText("kod", { timeout: 10000 });
  await expect(firstPanel.getByRole("status")).toContainText("diğer oyuncu bağlandı", { timeout: 5000 });

  await first.keyboard.press("1");
  await expect(first.locator(".hud-block")).toContainText("hız ×1", { timeout: 5000 });
  host.advanceRoom(roomCode, 1);
  await expect(first.locator(".hud-block")).toContainText("tick 1", { timeout: 5000 });
  await expect(second.locator(".hud-block")).toContainText("tick 1", { timeout: 5000 });
  await expect(firstPanel.getByRole("status")).toContainText("eşit tick 1", { timeout: 5000 });
  await expect(secondPanel.getByRole("status")).toContainText("eşit tick 1", { timeout: 5000 });

  await first.close();
  await second.close();
});
