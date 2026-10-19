/** Yuvanın panele gelen görünüm verisi; ham değer uygulama sınırında allowlist'ten geçer. */
export interface SaveSlotState {
  readonly value: string;
  readonly present: boolean;
  readonly corrupt: boolean;
  readonly savedAt: number | null;
}

export interface SavePanelOptions {
  readonly save: (slotValue: string) => Promise<void>;
  readonly loadSlot: (slotValue: string) => Promise<void>;
  readonly exportSave: () => void;
  readonly importSave: (file: File) => Promise<void>;
  readonly canSave: () => boolean;
  readonly listSlots: () => Promise<readonly SaveSlotState[]>;
}

/** Yuva adları bu katmanın metnidir; sıra persistence SAVE_SLOT_IDS ile drift testine bağlıdır. */
export const SLOT_ORDER = ["autosave", "slot-1", "slot-2", "slot-3"] as const;
export const SLOT_LABELS: Readonly<Record<string, string>> = {
  autosave: "Otomatik kayıt",
  "slot-1": "Yuva 1",
  "slot-2": "Yuva 2",
  "slot-3": "Yuva 3"
};
const AUTOSAVE_VALUE = "autosave";

/** Yerel şehir kayıt paneli: yuva seçimi, kaydet/yükle ve dosya akışı; içerik sim katmanında doğrulanır. */
export function createSavePanel(parent: HTMLElement, options: SavePanelOptions): HTMLElement {
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "Şehir kaydı");
  panel.style.cssText = "position:absolute;right:12px;bottom:12px;z-index:25;display:grid;grid-template-columns:repeat(4,auto);gap:6px;padding:8px;background:rgba(10,14,26,.92);border:1px solid rgba(140,170,220,.35);border-radius:8px";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  status.style.cssText = "grid-column:1/-1;color:#d8e6ff;font:12px/1.4 system-ui";
  status.textContent = "Yerel şehir otomatik kaydedilir";
  const slotSelect = document.createElement("select");
  slotSelect.setAttribute("aria-label", "Kayıt yuvası");
  slotSelect.style.cssText = "grid-column:1/-1;min-height:30px;padding:4px 6px;background:#20354f;color:#eff6ff;border:1px solid #6680a1;border-radius:5px;font:12px system-ui";
  for (const value of SLOT_ORDER) slotSelect.append(option(value, labelOf(value)));
  const save = button("Şimdi kaydet");
  const load = button("Yuvadan yükle");
  const exportButton = button("Dosyaya aktar");
  const importButton = button("Dosyadan yükle");
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.hidden = true;
  save.addEventListener("click", () => run(async () => {
    const value = slotSelect.value;
    await options.save(value);
    refreshSlots();
    return value === AUTOSAVE_VALUE ? "Şehir bu tarayıcıya kaydedildi" : `Şehir ${labelOf(value)}'e kaydedildi`;
  }));
  load.addEventListener("click", () => run(async () => {
    await options.loadSlot(slotSelect.value);
    return "Şehir yüklendi";
  }));
  exportButton.addEventListener("click", () => run(() => { options.exportSave(); return "Şehir dosyaya aktarıldı"; }));
  importButton.addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (file !== undefined) void run(async () => { await options.importSave(file); return "Şehir yüklendi"; });
    input.value = "";
  });
  panel.append(status, slotSelect, save, load, exportButton, importButton, input);
  parent.appendChild(panel);
  refreshSlots();

  async function run(action: () => string | Promise<string>): Promise<void> {
    const disabled = !options.canSave();
    if (disabled) { status.textContent = "Önce çevrimiçi odadan ayrıl"; return; }
    save.disabled = true;
    load.disabled = true;
    exportButton.disabled = true;
    importButton.disabled = true;
    slotSelect.disabled = true;
    try { status.textContent = await action(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : "Kayıt işlemi başarısız"; }
    finally {
      save.disabled = false;
      load.disabled = false;
      exportButton.disabled = false;
      importButton.disabled = false;
      slotSelect.disabled = false;
    }
  }

  /** Yuva listesini (boş/bozuk/saat) yeniler; hata durumunda mevcut seçim korunur. */
  function refreshSlots(): void {
    void options.listSlots().then((states) => {
      const selected = slotSelect.value;
      slotSelect.replaceChildren(...states.map((state) => option(state.value, labelFor(state))));
      slotSelect.value = selected;
    }).catch((error: unknown) => {
      status.textContent = error instanceof Error ? error.message : "Kayıt yuvaları okunamadı";
    });
  }
  return panel;
}

function labelOf(value: string): string {
  return SLOT_LABELS[value] ?? value;
}

function labelFor(state: SaveSlotState): string {
  const base = labelOf(state.value);
  if (!state.present) return `${base} (boş)`;
  if (state.corrupt) return `${base} (bozuk)`;
  if (state.savedAt === null) return `${base} · önceki sürüm`;
  return `${base} · ${new Date(state.savedAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`;
}

function option(value: string, label: string): HTMLOptionElement {
  const element = document.createElement("option");
  element.value = value;
  element.textContent = label;
  return element;
}

function button(label: string): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.style.cssText = "min-height:34px;padding:6px 9px;background:#20354f;color:#eff6ff;border:1px solid #6680a1;border-radius:5px;cursor:pointer;font:12px system-ui";
  return element;
}
