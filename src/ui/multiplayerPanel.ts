import type { MultiplayerStatus } from "../sim-api/networkProtocol";

export interface MultiplayerPanel {
  readonly element: HTMLElement;
  setStatus(status: MultiplayerStatus): void;
}

/** Metin düğümleriyle oluşturulan güvenli çevrimiçi oda kontrolleri. */
export function createMultiplayerPanel(
  parent: HTMLElement,
  serverUrl: string,
  createRoom: (url: string) => Promise<void>,
  joinRoom: (url: string, code: string) => Promise<void>,
  resumeRoom: (url: string) => Promise<void>,
  leaveRoom: () => Promise<void>
): MultiplayerPanel {
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "Çevrimiçi oda");
  // Üst konum HUD kutusunun altıdır: HUD 10 satır (~226px, #app üst kenarı
  // dahil) sürüp 190px'te Çevrimiçi oda paneliyle çakışıyordu (1280×720 kadraj testi).
  panel.style.cssText = "position:absolute;left:12px;top:250px;z-index:30;width:270px;padding:12px;background:rgba(10,14,26,.92);color:#d8e6ff;border:1px solid rgba(140,170,220,.35);border-radius:8px;font:13px/1.5 system-ui;";
  const title = document.createElement("strong");
  title.textContent = "Çevrimiçi şehir";
  panel.appendChild(title);

  const address = document.createElement("input");
  address.type = "url";
  address.value = serverUrl;
  address.setAttribute("aria-label", "Oyun sunucusu WebSocket adresi");
  address.placeholder = "wss://sunucu.example/multiplayer";
  address.style.cssText = inputStyle;
  panel.appendChild(address);

  const code = document.createElement("input");
  code.type = "text";
  code.maxLength = 32;
  code.autocomplete = "off";
  code.setAttribute("aria-label", "Oda kodu");
  code.placeholder = "Oda kodu";
  code.style.cssText = inputStyle;
  panel.appendChild(code);

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:6px";
  const create = button("Oda kur");
  const join = button("Odaya katıl");
  const resume = button("Devam et");
  const leave = button("Yerel moda geç");
  actions.append(create, join, resume, leave);
  panel.appendChild(actions);

  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.style.cssText = "margin:8px 0 0;color:#b9c9df;overflow-wrap:anywhere";
  status.textContent = "yerel şehir açık; çevrimiçi oyun için sunucuya bağlan";
  panel.appendChild(status);
  parent.appendChild(panel);

  create.addEventListener("click", () => run(() => createRoom(address.value)));
  join.addEventListener("click", () => run(() => joinRoom(address.value, code.value)));
  resume.addEventListener("click", () => run(() => resumeRoom(address.value)));
  leave.addEventListener("click", () => run(leaveRoom));
  return {
    element: panel,
    setStatus(next): void {
      status.textContent = next.roomCode === "" ? next.message : `${next.message} · kod ${next.roomCode}`;
      code.value = next.roomCode || code.value;
    }
  };

  async function run(action: () => Promise<void>): Promise<void> {
    create.disabled = true;
    join.disabled = true;
    resume.disabled = true;
    leave.disabled = true;
    status.textContent = "istek gönderiliyor";
    try { await action(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : "bağlantı kurulamadı"; }
    finally { create.disabled = false; join.disabled = false; resume.disabled = false; leave.disabled = false; }
  }
}

const inputStyle = "box-sizing:border-box;width:100%;margin:8px 0 0;padding:7px;background:#101827;color:#e8f0ff;border:1px solid #51627a;border-radius:4px";

function button(label: string): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.style.cssText = "flex:1;margin-top:8px;padding:7px;background:#20354f;color:#eff6ff;border:1px solid #6680a1;border-radius:4px;cursor:pointer";
  return element;
}
