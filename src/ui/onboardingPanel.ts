import { SERVICE_HEALTH, SERVICE_PLANT } from "../sim-api/commands";

export interface OnboardingSnapshot {
  readonly roads: Uint8Array;
  readonly zones: Uint8Array;
  readonly serviceCells: Uint8Array;
}

interface GuideStep {
  readonly title: string;
  readonly instruction: string;
  readonly reason: string;
}

const STEPS: readonly GuideStep[] = [
  { title: "1 / 5 · İlk sokağını çiz", instruction: "K tuşuna basılı tutup haritada sürükle. Sokak, yapıların erişim hattını oluşturur.", reason: "Yol bağlantısı olmayan hücrelere zon veya hizmet yerleştirilemez." },
  { title: "2 / 5 · Konut alanı ayır", instruction: "Tab ile konut aracına geç; yolun bitişiğindeki hücreleri sürükleyerek boya.", reason: "Konut zonları, talep ve büyüme koşulları sağlandığında hanelerin yerleşeceği alanı belirler." },
  { title: "3 / 5 · Elektrik santrali kur", instruction: "G tuşuna basıp yol cephesi olan boş bir hücreye tıkla.", reason: "Santral, elektrik şebekesini etkinleştirir; binalar yol ağı ve kapsama üzerinden bağlanır." },
  { title: "4 / 5 · Sağlık hizmeti ekle", instruction: "H tuşuna basıp yol cephesi olan boş bir hücreye tıkla.", reason: "Sağlık, konutların değerlendirdiği hizmet erişimi etkenlerinden biridir." },
  { title: "5 / 5 · Şehir durumunu incele", instruction: "Sağ üstteki Şehir durumu başlığına tıkla; nüfus, hane, iş ve mutluluk nedenlerini incele.", reason: "Durum paneli büyümeyi ve mutluluk puanını oluşturan etkenleri açıklar." }
];

const DISMISSED_KEY = "metropolis.guide.dismissed.v1";
const OBSERVED_KEY = "metropolis.guide.city-status.v1";

/** İlk şehir akışını gerçek sim snapshot'larına bağlar; sim durumuna yazmaz. */
export function createOnboardingPanel(parent: HTMLElement): {
  update(snapshot: OnboardingSnapshot): void;
  observeCityStatus(): void;
} {
  const panel = document.createElement("section");
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "Başlangıç rehberi");
  panel.style.cssText = "position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:25;width:min(390px,calc(100% - 620px));min-width:300px;box-sizing:border-box;padding:12px;background:rgba(10,14,26,.94);color:#d8e6ff;border:1px solid rgba(140,170,220,.45);border-radius:8px;font:13px/1.45 system-ui;pointer-events:auto";
  const title = document.createElement("strong");
  const instruction = document.createElement("p");
  const reason = document.createElement("p");
  reason.style.cssText = "margin:8px 0;color:#b9c9df";
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px";
  const progress = document.createElement("span");
  progress.setAttribute("aria-live", "polite");
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "Rehberi atla";
  skip.style.cssText = "padding:6px 9px;background:#20354f;color:#eff6ff;border:1px solid #6680a1;border-radius:4px;cursor:pointer";
  actions.append(progress, skip);
  panel.append(title, instruction, reason, actions);
  parent.appendChild(panel);

  let dismissed = readFlag(DISMISSED_KEY);
  let observed = readFlag(OBSERVED_KEY);
  let latest: OnboardingSnapshot | null = null;
  skip.addEventListener("click", () => {
    dismissed = true;
    writeFlag(DISMISSED_KEY);
    panel.remove();
  });

  function render(): void {
    if (dismissed) {
      panel.remove();
      return;
    }
    if (latest === null) return;
    const step = currentStep(latest, observed);
    if (step === STEPS.length) {
      dismissed = true;
      writeFlag(DISMISSED_KEY);
      panel.remove();
      return;
    }
    const item = STEPS[step];
    if (item === undefined) return;
    title.textContent = item.title;
    instruction.textContent = item.instruction;
    reason.textContent = `Neden? ${item.reason}`;
    progress.textContent = `${step + 1} / ${STEPS.length}`;
  }

  return {
    update(snapshot): void { latest = snapshot; render(); },
    observeCityStatus(): void {
      if (observed) return;
      observed = true;
      writeFlag(OBSERVED_KEY);
      render();
    }
  };
}

function currentStep(snapshot: OnboardingSnapshot, observed: boolean): number {
  if (!snapshot.roads.some((kind) => kind > 0)) return 0;
  if (!snapshot.zones.some((kind) => kind > 0)) return 1;
  if (!snapshot.serviceCells.includes(SERVICE_PLANT)) return 2;
  if (!snapshot.serviceCells.includes(SERVICE_HEALTH)) return 3;
  return observed ? 5 : 4;
}

function readFlag(key: string): boolean {
  try { return window.localStorage.getItem(key) === "1"; }
  catch { return false; }
}

function writeFlag(key: string): void {
  try { window.localStorage.setItem(key, "1"); }
  catch { /* Gizlilik kipinde rehber yine bu oturumda çalışır. */ }
}
