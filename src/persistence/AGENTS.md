# src/persistence — Yerel kayıt ve zarf migrasyonu (yerel kurallar)

Bu katman IndexedDB/yuva/zarf sorumluluğunun tek sahibidir (ARCHITECTURE §3 `persistence`).

- **Zarf tek yazma yönü:** okuma eskiden yeniye `ENVELOPE_MIGRATIONS` matrisine satır
  eklenerek; yazma daima güncel `VERSION`. Yeni sürüm = matrise satır + `VERSION` artışı +
  birim testinde pozitif/negatif vaka + INTERFACES kayıt bölümü + CHANGELOG girdisi.
- **Sim durumu burada değil:** `state` gövdesinin doğrulaması/hydrate'i
  `sim/stateCodec.ts`'tir; bu katman yalnız zarf biçimini, 5 MiB boyutunu ve yuva
  kimliği allowlist'ini (`isSaveSlotId`) denetler. `state` içeriğine dokunulmaz.
- **Yuvalar:** `autosave` + `slot-1..3` (`SAVE_SLOT_IDS`). Yuva eklendiğinde ui'daki
  `SLOT_ORDER`/`SLOT_LABELS` birlikte güncellenir; kayma `citySave.test.ts` drift testiyle
  yakalanır.
- **Determinizm sınırı:** `Date.now()` yalnız zarf `savedAt` alanına yazılır; sim durumuna
  ve hash'e girmez (sim yasağı `src/sim` içindir).
- **Katman:** yalnız DOM/standart API; `core`/`sim-api` dışında import yok; ui/render
  tarafından import edilebilir, bu modül onları import edemez.
- **Doğrulama:** `npx vitest run tests/unit/citySave.test.ts` + tam zincirde `npm run e2e`
  (save.spec yuva akışı).
