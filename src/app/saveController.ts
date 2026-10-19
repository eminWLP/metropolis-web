import { TICKS_PER_DAY } from "../sim-api/config";
import { createSavePanel, type SaveSlotState } from "../ui/savePanel";
import { SimClient, type SimSnapshot } from "../worker/simClient";
import {
  AUTOSAVE_SLOT,
  clearCitySave,
  downloadCitySave,
  isSaveSlotId,
  listCitySaves,
  parseCitySave,
  readCitySave,
  writeCitySave,
  type SaveSlotId
} from "../persistence/citySave";

const MAX_FILE_BYTES = 5 * 1024 * 1024 + 256;

export interface CitySaveBoot {
  readonly snapshot: SimSnapshot;
  readonly hint: string;
}

/** Yerel autosave, başlangıç hydrate'i ve dosya akışının tek sorumluluk sınırı. */
export class CitySaveController {
  private lastAutoSaveDay = -1;

  constructor(private readonly client: SimClient) {}

  async initialize(seed: number): Promise<CitySaveBoot> {
    const initial = await this.client.init(seed);
    try {
      const savedState = await readCitySave();
      const snapshot = savedState === null ? initial : await this.client.sync(savedState);
      return { snapshot, hint: "" };
    } catch (error) {
      await clearCitySave().catch(() => undefined);
      const detail = error instanceof Error ? `: ${error.message}` : "";
      return { snapshot: initial, hint: `kayıt yüklenemedi; yeni şehir açıldı${detail}` };
    }
  }

  onSnapshot(snapshot: SimSnapshot, online: boolean, report: (message: string) => void): void {
    const day = Math.floor(snapshot.tick / TICKS_PER_DAY);
    if (online || day <= this.lastAutoSaveDay) return;
    this.lastAutoSaveDay = day;
    void writeCitySave(snapshot.json).catch((error: unknown) => {
      report(error instanceof Error ? `otomatik kayıt: ${error.message}` : "otomatik kayıt başarısız");
    });
  }

  mount(
    parent: HTMLElement,
    currentSnapshot: () => SimSnapshot | null,
    online: () => boolean
  ): void {
    createSavePanel(parent, {
      canSave: () => !online(),
      listSlots: async () => {
        const entries = await listCitySaves();
        return entries.map((entry): SaveSlotState => ({
          value: entry.id,
          present: entry.present,
          corrupt: entry.corrupt,
          savedAt: entry.savedAt
        }));
      },
      save: async (slotValue) => {
        const slot = this.requireSlot(slotValue);
        const snapshot = requireSnapshot(currentSnapshot());
        await writeCitySave(snapshot.json, slot);
        if (slot === AUTOSAVE_SLOT) this.lastAutoSaveDay = Math.floor(snapshot.tick / TICKS_PER_DAY);
      },
      loadSlot: async (slotValue) => {
        const slot = this.requireSlot(slotValue);
        const state = await readCitySave(slot);
        if (state === null) throw new Error("Seçili yuvada kayıt yok");
        await this.activateState(state);
      },
      exportSave: () => downloadCitySave(requireSnapshot(currentSnapshot()).json),
      importSave: (file) => this.importFile(file)
    });
  }

  /** DOM select değeri güvenilmez girdidir (SECURITY §9): yuva kimliği uygulama sınırında allowlist. */
  private requireSlot(value: string): SaveSlotId {
    if (!isSaveSlotId(value)) throw new Error("Geçersiz kayıt yuvası");
    return value;
  }

  /** Doğrulanmış durumu otomatik kayda geçirir ve oyunu yeniden başlatır (içe aktarma ile aynı yol). */
  private async activateState(state: string): Promise<void> {
    const validator = new SimClient();
    try {
      await validator.sync(state);
      await writeCitySave(state);
    } finally { validator.dispose(); }
    window.location.reload();
  }

  private async importFile(file: File): Promise<void> {
    if (file.size > MAX_FILE_BYTES) throw new Error("Kayıt dosyası 5 MB sınırını aşıyor");
    await this.activateState(parseCitySave(await file.text()).state);
  }
}

function requireSnapshot(snapshot: SimSnapshot | null): SimSnapshot {
  if (snapshot === null) throw new Error("Şehir henüz hazır değil");
  return snapshot;
}
