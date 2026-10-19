import { TICKS_PER_DAY } from "../sim-api/config";
import { createSavePanel } from "../ui/savePanel";
import { SimClient, type SimSnapshot } from "../worker/simClient";
import { clearCitySave, downloadCitySave, parseCitySave, readCitySave, writeCitySave } from "./citySave";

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
      save: async () => {
        const snapshot = requireSnapshot(currentSnapshot());
        await writeCitySave(snapshot.json);
        this.lastAutoSaveDay = Math.floor(snapshot.tick / TICKS_PER_DAY);
      },
      exportSave: () => downloadCitySave(requireSnapshot(currentSnapshot()).json),
      importSave: (file) => this.importFile(file)
    });
  }

  private async importFile(file: File): Promise<void> {
    if (file.size > MAX_FILE_BYTES) throw new Error("Kayıt dosyası 5 MB sınırını aşıyor");
    const parsed = parseCitySave(await file.text());
    const validator = new SimClient();
    try {
      await validator.sync(parsed.state);
      await writeCitySave(parsed.state);
    } finally { validator.dispose(); }
    window.location.reload();
  }
}

function requireSnapshot(snapshot: SimSnapshot | null): SimSnapshot {
  if (snapshot === null) throw new Error("Şehir henüz hazır değil");
  return snapshot;
}
