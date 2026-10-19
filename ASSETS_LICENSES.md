# ASSETS_LICENSES.md — Varlık ve Bağımlılık Lisans Defteri

Durum: **v0.4 (M9 ücretsiz dağıtım hazırlığı)** · Kural (NFR-LIC-001): depodaki her bağımlılık/varlık burada kayıtsız olamaz. Lisans verileri kurulu paketlerin `node_modules\\...\\package.json` "license" alanından okunarak yazıcı (2026-10-18 koşumu); sürüm kilitleri `package-lock.json`'dadır.

## 1. Geliştirme bağımlılıkları (devDependencies)

| Paket | Lisans | Kullanım | Not |
|---|---|---|---|
| vite | MIT | Derleme/geliştirme sunucusu | Çalışma zamanına koymaz; sadece dist üretir |
| typescript | Apache-2.0 | Derleyici/typ denetimi | — |
| eslint | MIT | Lint | — |
| @eslint/js | MIT | ESLint önerilen kurallar | — |
| typescript-eslint | MIT | TS lint desteği | — |
| dependency-cruiser | MIT | Katman sınırı denetimi (ARCHITECTURE §3) | — |
| vitest | MIT | Birim/entegrasyon test çatısı | — |
| @playwright/test | Apache-2.0 | E2E çatısı | Tarayıcı ikilileri ayrı indirilir |
| @types/node | MIT | Node.js sunucu API tipleri | 24.0.0; yalnız derleme zamanı |
| @types/ws | MIT | WebSocket sunucu tipleri | 8.18.1; yalnız derleme zamanı |

## 2. Çalışma zamanı bağımlılıkları

| Paket | Lisans | Kullanım | Not |
|---|---|---|---|
| three (@types/three devDep) | MIT | Render çatısı: sahne, materyal, ışık, gölge, kamera (D-018) | npm 0.186.1; tip paketi @types/three 0.186.0; lisans GERÇEK SONUÇ: `npm view three license` → MIT (2026-10-18, ekleme öncesi) |
| preact | MIT | UI bileşen ve render çatısı (D-007) | npm 11.0.1; lisans GERÇEK SONUÇ: kurulu node_modules/preact/package.json → MIT (2026-10-18, ekleme sonrası) |
| @preact/signals | MIT | Sinyal tabanlı UI durumu (D-007) | npm 2.11.3; kurulu package.json → MIT (2026-10-18) |
| @preact/signals-core | MIT | Sinyal çekirdeği signals'in bağımlılığı | npm 1.14.4; kurulu package.json → MIT (2026-10-18) |
| ws | MIT | Node.js WebSocket server (M9, D-025) | 8.22.0; npm license `MIT`; resmi GitHub repo MIT lisansı; tarayıcıya bundle edilmez |
| tsx | MIT | Node.js'te TypeScript sunucusunu çalıştırır (M9 ücretsiz web service) | 4.20.6; sunucu çalışma zamanında kullanılır |

## 3. Varlıklar (görsel/ses/font)

| Varlık | Kaynak | Lisans | Not |
|---|---|---|---|
| (şimdilik yok) | — | — | Tüm görseller prosedürel üretilir; üçüncü taraf varlık eklenirse bu tablo zorunludur; CS2 kaynaklı hiçbir varlık kabul edilmez (D-003) |

## 4. Yazı tipi kararı

MVP'de sistem yazı yığını kullanılır (`DESIGN_LANGUAGE.md` §4.4); web fontu yalnız OFL lisanslıylsa ve bu tabloya kayıtlıysa alınır.

## 5. Denetim kuralı

Yeni bağımlılık/varlık eklenmeden önce: gerekçe `DECISIONS.md`'de + bu defteri ekleme + lisansın ticiliate uygun (MIT/Apache-2.0/BSD/OFL gibi permissive) olması. Kapsamlı denetim CI'da `npm run ip:check` + bu defterin manuel gözden geçirmesiyle yürütülür.
