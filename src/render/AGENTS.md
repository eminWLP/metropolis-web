# src/render — Render katmanı yerel kuralları

Visual katman; sim'den yalnız snapshot okur, asla doğrudan sim durumunu değiştirmez (ARCHITECTURE §3, D-007/D-011).

- **Turuncu boundary:** `sim` içi import yasak; tek istisna türetilmiş `sim/terrain.ts` (dependency-cruiser `app-no-sim-interior`/`surface-allowed-only` denetler). Snapshot alanları için `sim-api`.
- **three.js yalnız burada (ve `ui` değil):** `node_modules/three` dışında bağımlılık eklenmez; eklenecekse önce `ASSETS_LICENSES.md` + DECISIONS kaydı (AGENTS §7, D-018).
- **Kalite hattı (DESIGN_LANGUAGE):** sRGB + ACESFilmic; tek Güneş 2048 gölge; kare bütçesi 60 FPS @1920×1080 (D-014). Post zinciri (FXAA/SSAO/bloom) ölçümle devreye girer; ölçüsüz etkinleştirilmez.
- **Bellek:** geometri/materyal sahipliği net olmalı; lifecycle biten her BufferGeometry/Material dispose edilir (Metropol derseğinden: `disposeBuildingMesh` tarzı sınır vazgeçilmez).
- **Kamera:** matematiği orbitMath.ts'de testli tut; kontrolcü yalnız girdi bağlama (FR-CAM-001). Takılma riski taşıyan damping/sınır mantığı testten geçmeden gitmez.
- **Ölçüm:** dev HUD (devHud.ts) fps/kare ms/sim adımı gösterir; M2 çıkış ölçümleri CHANGELOG'a işlenir.
