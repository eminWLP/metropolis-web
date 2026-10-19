/** Dependency-cruiser kuralları — ARCHITECTURE.md §3 katman tablosunun otomatik denetimi.
 *  M2: three.js kullanımı yalnız katman içinde; render/ui kardeşli; app→sim yalnız arazi. */
module.exports = {
  forbidden: [
    {
      name: "core-is-leaf",
      comment: "core yalnız kendi içini import eder; diğer src katmanlarını değil.",
      severity: "error",
      from: { path: "^src/core/" },
      to: { path: "^src/", pathNot: "^src/core/" }
    },
    {
      name: "sim-allowed-only",
      comment: "sim/worker yalnız sim, worker, core, sim-api ve config'e erişebilir (DOM/three/ui yasak).",
      severity: "error",
      from: { path: "^src/(sim|worker)/" },
      to: { pathNot: "^src/(sim|worker|core|sim-api|config)/" }
    },
    {
      name: "server-allowed-only",
      comment: "Yetkili sunucu yalnız sim/core/sim-api ve kayıtlı WebSocket transportuna erişir.",
      severity: "error",
      from: { path: "^src/server/" },
      to: { pathNot: ["^src/(server|sim|core|sim-api)/", "^node_modules/ws/", "^(crypto|http|fs|fs/promises|path)$"] }
    },
    {
      name: "surface-allowed-only",
      comment:
        "ui/render/persistence yalnız core, sim-api, kendi katman kardeşleri ve node_modules/three'e erişebilir;" +
        " ui ek olarak D-007 çözümü preact/@preact sinyallerini kullanabilir." +
        " sim/worker içleri ve başka çalışma-zamanı bağımlılığı yasak (D-018: three yalnız render çatısı).",
      severity: "error",
      from: { path: "^src/(ui|render|persistence)/" },
      to: {
        pathNot: [
          "^src/(core|sim-api)/",
          "^src/(ui|render|persistence)/",
          "^node_modules/three/",
          "^node_modules/(preact|@preact)/"
        ]
      }
    },
    {
      name: "app-no-sim-interior",
      comment: "app/integrale sim içine yalnız türetilmiş arazi üreticisi girer (sim/terrain.ts).",
      severity: "error",
      from: { path: "^src/app/" },
      to: { path: "^src/sim/", pathNot: "^src/sim/terrain\\.ts$" }
    }
  ]
};
