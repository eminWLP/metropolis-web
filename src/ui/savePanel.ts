export interface SavePanelOptions {
  readonly save: () => void;
  readonly exportSave: () => void;
  readonly importSave: (file: File) => Promise<void>;
  readonly canSave: () => boolean;
}

/** Yerel şehir kayıt düğmeleri; dosya içeriği sim hydrate katmanında doğrulanır. */
export function createSavePanel(parent: HTMLElement, options: SavePanelOptions): HTMLElement {
  const panel = document.createElement("section");
  panel.setAttribute("aria-label", "Şehir kaydı");
  panel.style.cssText = "position:absolute;right:12px;bottom:12px;z-index:25;display:grid;grid-template-columns:repeat(3,auto);gap:6px;padding:8px;background:rgba(10,14,26,.92);border:1px solid rgba(140,170,220,.35);border-radius:8px";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  status.style.cssText = "grid-column:1/-1;color:#d8e6ff;font:12px/1.4 system-ui";
  status.textContent = "Yerel şehir otomatik kaydedilir";
  const save = button("Şimdi kaydet");
  const exportButton = button("Dosyaya aktar");
  const importButton = button("Dosyadan yükle");
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.hidden = true;
  save.addEventListener("click", () => run(() => { options.save(); return "Şehir bu tarayıcıya kaydedildi"; }));
  exportButton.addEventListener("click", () => run(() => { options.exportSave(); return "Şehir dosyaya aktarıldı"; }));
  importButton.addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (file !== undefined) void run(async () => { await options.importSave(file); return "Şehir yüklendi"; });
    input.value = "";
  });
  panel.append(save, exportButton, importButton, status, input);
  parent.appendChild(panel);

  async function run(action: () => string | Promise<string>): Promise<void> {
    const disabled = !options.canSave();
    if (disabled) { status.textContent = "Önce çevrimiçi odadan ayrıl"; return; }
    save.disabled = true;
    exportButton.disabled = true;
    importButton.disabled = true;
    try { status.textContent = await action(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : "Kayıt işlemi başarısız"; }
    finally { save.disabled = false; exportButton.disabled = false; importButton.disabled = false; }
  }
  return panel;
}

function button(label: string): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.style.cssText = "min-height:34px;padding:6px 9px;background:#20354f;color:#eff6ff;border:1px solid #6680a1;border-radius:5px;cursor:pointer;font:12px system-ui";
  return element;
}
