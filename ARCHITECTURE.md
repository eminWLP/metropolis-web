# ARCHITECTURE.md

Durum: **v0.2 — SAHİP YETKİSİYLE KABUL (2026-10-18**; sahibi "bu andan itibaren proje ajanın; her adımı düşünerek, kanıtsız işlem yapmadan" yetkilendirdi. İtiraz penceresi ilk itiraza dek açıktır). Kod yok; aşağıdakiler planlandı, M0 ile uygulanır.
Kaynaklar: `REQUIREMENTS.md`, `SYSTEM_SPEC.md`, `DESIGN_LANGUAGE.md` §9 · Kararlar: `DECISIONS.md`

> `AGENTS.md` §3: bu belge — Eskiden taslak — artık onaylı kabul edilir; onayın tersine çevrilmesi yalnız sahibin açık itirazıyla olur.

## 1. İtici kısıtlar

**Ürün hedefi:** özgün şehir kurma simülasyonu, sonunda internet üzerinden ortak şehir. Offline'da Web Worker sim otoritesidir; online'da Node sunucu tek dünya durumu üretir ve browser worker doğrulanmış server state'i ile authoritative komut/tick paketlerini render için aynalar. M9 browser dili aynı makinedeki iki tarayıcıda hash eşitliğini doğrular; farklı ağ WSS deployment henüz yoktur. CS2 trafiği/kodu analiz edilmez.

| Kısıt | Kaynak | Mimariye etkisi |
|---|---|---|
| Sim deterministik (aynı seed + komutlar → aynı hash) | NFR-DET-001 | Sim saf modül; DOM/three.js/`Date.now()`/`Math.random()` yok; sabit adım; kararlı yineleme sırası |
| Sim adımı ≤8 ms @ 50 bin nüfus; ana iş parçacığı sim yükü ≤1 ms/kare | NFR-PERF-002 | Sim Web Worker'da; ana iş parçacığı yalnız snapshot alır |
| 60 FPS; render ≤9 ms, UI ≤2 ms | NFR-PERF-001 | Instancing, chunk'lı mesh, LOD, DOM UI'ın sim'den ayrı güncellenmesi |
| Kaydet-yükle sonrası birebir durum | FR-SAVE-003 | Durum şemalı, sürümlü ve tamamen serileştirilebilir; türetilmiş önbellekler kayda girmez |
| Katman sınırları lint ile zorlanır | NFR-MAINT-001 | Bağımlılık kuralları araçla denetlenir |
| İlk dikey dilim sunucusuzdur; uzun vadeli hedef internet ortak şehridir (D-002) | Ürün hedefi | İlk geliştirme akışı yerel Worker; çevrimiçi faz sunucu otoriteli sim katmanı ve istemci taşıma adaptörü ekler |

## 2. Teknoloji (D-007 ile onaylandı)

| Alan | Karar | Gerekçe | Alternatif |
|---|---|---|---|
| Dil | TypeScript `strict` | Kısıt (`REQUIREMENTS.md` §3) | — |
| Derleme | Vite | Hızlı geliştirme, worker desteği | esbuild/webpack |
| 3B | three.js (WebGL2 taban) | Olgun, geniş topluluk; özel instancing/shader yazılabilir | Babylon.js; ham WebGL2; WebGPU (isteğe bağlı, sonra) |
| UI | DOM + CSS token'ları + **Preact + @preact/signals** (D-007 Kabul) | ~4 KB; React-modelli bileşen düzeninde AI benzerliği; signals ile yalnız değişen düğüm güncellenir | Solid, Svelte, vanilla — reddedildi: işlem ekonomisi/AI uygulamaişlem|

**Uygulama kuralı:** yukarıdaki her bağımlılık `ASSETS_LICENSES.md`'de kayıtlı (AGENTS.md §5).

**Sim iş parçacığı:** işlevse Dedicated Web Worker (D-005 önerisi — kabul; atı üzerinde NFR-PERF-002).
**Kayıt:** IndexedDB + `CompressionStream` (yerel API, bağımlılıksız sıkıştırma).
**Birim/entegrasyon testi:** Vitest · **E2E:** Playwright · **Lint/katman denetimi:** ESLint + dependency-cruiser · **Paket yöneticisi:** npm (D-017: pnpm bu makinede kurulu değil; npm 11.17, kilit dosyası depoda).

## 3. Katmanlar ve bağımlılık kuralları

```
                ┌──────────────┐
                │     app      │  birleştirme: worker başlatma, oyun döngüsü, ayarlar
                └──┬───┬───┬───┘
        ┌──────────┘   │   └───────────┐
        ▼              ▼               ▼
   ┌─────────┐   ┌───────────┐   ┌─────────────┐
   │   ui    │   │  render   │   │ persistence │
   └────┬────┘   └─────┬─────┘   └──────┬──────┘
        │  (yalnız snapshot/komut tipleri)│
        ▼              ▼               ▼
   ┌────────────────────────────────────────┐
   │  sim-api   (snapshot şeması, komut     │
   │             tipleri, olay tipleri)     │
   └───────────────────┬────────────────────┘
                       ▼
   ┌────────────────────────────────────────┐
   │  sim  (Worker içinde; saf, deterministik)│
   └───────────────────┬────────────────────┘
                       ▼
   ┌────────────────────────────────────────┐
   │  core (prng, id, matematik, config tipi)│
   └────────────────────────────────────────┘
```

| Katman | Yapabilir | Yapamaz |
|---|---|---|
| `core` | Yalnız saf yardımcılar | Hiçbir katmanı import etmez |
| `sim` | `core`, `sim-api` import eder | DOM, three.js, `Date.now()`, `Math.random()`, `ui`/`render` import |
| `sim-api` | `core` tipleri | Mantık içermez (yalnız tip + sabit) |
| `render` | `core`, `sim-api`, kardeş `render`/`ui` modülleri, yalnız **three.js** bağımlılığı (D-018, ASSETS_LICENSES §2) | `sim` içini import (türetilmiş arazi istisnadı: salt `sim/terrain.ts`), doğrudan sim durumunu değiştirme |
| `ui` | `core`, `sim-api`, kardeş `render`/`ui` | `sim` içini import, doğrudan three.js import (görsel yalnız `render` üzerinden) |
| `persistence` | `core`, `sim-api` | UI/render bağımlılığı |
| `app` | `ui`, `render`, `worker`, `sim-api`, `core` ve **salt** `sim/terrain.ts` (türetilmiş arazi üreticisi, D-013 ruhunda saf) | Diğer `sim` içleri, iş mantığı barındırma |
| `server` (M9 prototip) | `core`, `sim`, `sim-api`, kayıtlı `ws` transport'u | UI/render, tarayıcı DOM, istemci tarafından seçilen kimlik/tick/sıra |

Ref: bu tablo `.dependency-cruiser.cjs` kurallarıyla birebir denetlenir (M2'de üç kurala genişler: render için three izni, kaba `render`/`ui` kardeşlik izni, `app` için arazi istisnası).

## 4. İş parçacıkları ve mesajlaşma

```
┌──────────── Ana iş parçacığı ────────────┐        ┌──────── Sim Worker ────────┐
│ Input → Araç durum makinesi (UI)         │        │ Komut kuyruğu              │
│        └─► Komut(tick damgalı) ──────────┼──────► │ Sabit adım döngüsü         │
│ Render ◄── Snapshot (tampon) ◄───────────┼──────◄ │ Sistemler (SYSTEM_SPEC §1) │
│ UI     ◄── Seçici / Açıklama kayıtları ◄─┤        │ Kayıt (serialize/hash)     │
└──────────────────────────────────────────┘        └────────────────────────────┘
```

- **Komut:** `{ id, tick, type, payload }`; serileştirilebilir; doğrulama sim'de **otomatik ve yetkili**. Komut günlüğü tekrar oynatma ve test için saklanabilir.
- **Snapshot:** typed array tamponları + küçük JSON başlık. Her tick'te değil, render'ın ihtiyacı kadar (ör. 10 Hz) gönderilir; render araçları snapshot'lar arasında enterpole eder.
- **Aktarım yöntemi (D-011 Kabul — A ile başla):**
  - A) `Transferable ArrayBuffer`, çift/üçlü tampon — COOP/COEP gerektirmez. **Başlangıç seçimi.**
  - B) `SharedArrayBuffer` — daha hızlı, ama `Cross-Origin-Opener-Policy` + `Cross-Origin-Embedder-Policy` başlıkları ve barındırma kısıtı getirir. Geçiş ölçütü: sentetik 50 bin nüfus snapshot maliyeti A yoluyla >%20 kare bütçeyi aşarsa SimClient arkasında yeniden değerlendirilir.
- **Info view alanları** yalnız aktif view için gönderilir (`SYSTEM_SPEC.md` §12).
- **Geride kalma:** sim geride kalırsa hız düşer; tick atlanmaz (`SYSTEM_SPEC.md` §1).

### M9 ilk server-authority prototipi (D-025)

- `src/server` Node.js sürecidir; tek bir process içindeki odaların sahibi sunucudur. Her odada mevcut saf sim state'i bulunur ve komut yalnız server doğrulayıp sıraya aldıktan sonra üyelere yayınlanır.
- İstemcinin yolladığı `tick`, `id` veya oyuncu kimliği kullanılmaz. Sunucu `net-N` id + monotonic room sequence üretir; aynı bağlantıdaki tekrar requestId aynı sonucu döndürür.
- `room.create/join/resume/leave`, `command.submit`, `command.accepted`, `room.clock` ve `room.joined` protokolü browser ile paylaşılan `src/sim-api/networkProtocol.ts` v1'de tanımlıdır. Resume token ile 60 sn içinde dönen oyuncuya güncel canonical state + hash verilir.
- Yerel başlatma `npm run server` (127.0.0.1:8787); `/health`; `/multiplayer`. Uzak arabirim `GAME_ALLOW_REMOTE=true` olmadan açılmaz ve prod için TLS reverse proxy gerektirir.
- `MultiplayerClient` başlangıç/reconnect canonical kaydını Worker `SYNC` ile yükler; server `command.accepted` ve `room.clock` olaylarını sıralı uygular ve her state hash'ini doğrular. Online oturum kopunca yerel sim ilerlemesi durur; oyuncu devam et veya yerel moda dön seçer.
- Oda üyeliği `room.peer` olaylarıyla diğer browser client'lara presence durumunu taşır; 60 sn reconnect penceresi dolunca artık kullanılmayan koltuklar ayrılmış olarak yayınlanır.
- `render.yaml` ücretsiz tek Node web service'inde Vite `dist` statik dosyalarını ve WebSocket'i aynı origin altında sunar; `PORT` Render'dan alınır, `/health` health-check'tir. Yalnız `GAME_SAME_ORIGIN=true` etkin deployment'ta `Origin` ile HTTP `Host` aynı olmalıdır.
- Ücretsiz host 15 dk inbound HTTP/WebSocket etkinliği olmayınca uyuyabilir; tarayıcı 60 sn'de bir `session.ping` yollar, ilk soğuk bağlantı için 90 sn bekler. Aynı-origin uygulama ve ping, farklı internet ağlarında henüz saha testinden geçmedi.
- Oda state'i process belleğindedir; free instance yeniden başlar veya deployment olursa şehir kaybolur. Kimlik/hesap, kalıcı depolama ve yatay ölçek sonraki işlerdir.

## 5. Sim iç yapısı

- **Veri odaklı:** büyük koleksiyonlar typed array (SoA); nesne-başına-ayrı-nesne yok (GC). Hot path'te allocation yok.
- **Kimlikler:** sayısal, artan; yineleme kimliğe göre sıralı. (Açık soru 4: boşalan kimliklerin yeniden dağıtılmaması ilk tercihtir — basit ve hash dostu; ölçüm tersini gösterirse değişir.)
- **Sistemler:** `SYSTEM_SPEC.md` §1 sırasıyla çalışan, her biri `(state, config, rng, tick) → state` biçiminde saf adım. Sıklık çizelgesi (her tick / 10 / 30 / günlük / aylık) merkezi zamanlayıcıda.
- **Konfigürasyon:** tüm sayısal ayarlar tek yapılandırma nesnesinde; kayda `config` olarak girer (`SYSTEM_SPEC.md` §14).
- **"Neden" kayıtları:** talep, mutluluk, bütçe, kapsama gibi her metrik, değerle birlikte **faktör listesi** üretir (`explain` kaydı). UI bunu genel bir bileşenle gösterir (P3, FR-UI-003). Bu, sim'in sözleşmesidir; sonradan eklenmez.
- **Türetilmiş önbellekler** (rota, kapsama izokronu, sıcak noktalar) kayda girmez; yüklemede yeniden üretilir ve hash'e katılmaz.

## 6. Komut modeli ve ghost önizleme

- Her kullanıcı eylemi komuttur (yol çiz, zonla, yerleştir, yık, vergi değiştir…); dünya durumunu UI doğrudan değiştirmez.
- Ghost önizleme ve "geçersiz — neden" tooltip'i (FR-ROAD-001) anlık geri bildirim ister; worker'a gidip gelmek gecikme yaratır.
- **Karar (D-013 Kabul):** ana iş parçacığında, snapshot'tan türetilen salt-okunur görünüm üzerinde çalışan hafif **doğrulayıcılar** (arazi eğimi, bakiye, kilitli tile, kesişim). **Nihai doğrulama her zaman sim'dedir**; ikisinin sonucu farklıysa sim kazanır. Doğrulama kuralları tek bir saf modülde (`rules`) tutulup ikisinde de kullanılır — `rules` `core` düzeyindedir, durum tutmaz.

## 7. Render mimarisi

- **Chunk'lı arazi:** tile/alt-tile (ör. 16×16 hücre) mesh'leri; yükseklik haritasından üretilir; değişen chunk yeniden kurulur.
- **Yollar:** graf kenarlarından prosedürel şerit mesh'i; kavşak plakaları; zon blokları soluk ghost katmanı.
- **Binalar:** modüler prosedürel (taban + kat modülü + çatı), vertex color + küçük atlas; yakın/orta/uzak LOD; uzakta instanced kutu silüeti (`DESIGN_LANGUAGE.md` §3.2).
- **Araç/yaya:** instanced; akıştan örneklenen kozmetik ajanlar; LOD'a bağlı (§3.5).
- **Seçim (picking):** zemin için yükseklik haritasına ışın; nesneler için mekânsal ızgara + ID tamponu veya CPU ışını.
- **Gece/gündüz:** saate bağlı yönlü ışık eğrisi; pencere emissive.
- **Bilgi görünümü katmanı (M7 kısmi):** elektrik/su bağlılık verisini sim snapshot'ından alan hücre mesh'leri zeminin üstüne çizilir; UI paneli kaynak yokluğunu açıklar ve renk legend'ini taşır. Katman salt render verisidir; sim/hash değişmez.
- Render, dünya durumunu **değiştirmez**; yalnız snapshot okur.

## 8. UI mimarisi

- DOM/CSS overlay; token'lar `DESIGN_LANGUAGE.md` §4.4.
- Durum: snapshot'tan seçicilerle türetilen sinyaller; yalnız değişen bileşenler güncellenir (UI ≤2 ms/kare).
- Bileşenler C1–C18 (`DESIGN_LANGUAGE.md` §4.3) `src/ui/` altında; **genel `Explain` bileşeni** tüm metriklerde (C1, C2, C9…) yeniden kullanılır.
- Araç durum makinesi (`DESIGN_LANGUAGE.md` §5.1) UI tarafındadır; çıktısı komuttur.
- i18n: tüm metinler anahtardır (TR + EN); eksik anahtar derlemede hata (FR-UI-004).

## 9. Kayıt ve yükleme

- Biçim: `{ schemaVersion, seed, tick, rngState, config, world }` (`SYSTEM_SPEC.md` §14); başlık JSON + ikili bölümler, sıkıştırılmış.
- Akış: şema doğrulaması + boyut sınırı → migrasyon → durum hash'i kontrolü → worker'a yükleme.
- Otomatik kayıt IndexedDB'ye, düzenli aralıkla ve gün dönümünde; sonuç toast ile bildirilir (C17).
- Dosyaya dışa/içe aktarma: bozuk dosya güvenle reddedilir; mevcut oyun etkilenmez (`SECURITY.md`).

## 10. Performans stratejisi

| Bütçe (`DESIGN_LANGUAGE.md` §9) | Ana yöntem |
|---|---|
| Render ≤9 ms | chunk/instancing, frustum + mesafe elemesi, ≤500 draw call |
| UI ≤2 ms | sinyaller, sanal liste, DOM düğüm sınırı |
| Sim ≤8 ms/adım | SoA, sıklık çizelgesi (ağır sistemler günlük/30 tick), artımlı güncelleme |
| Bellek ≤1 GB | doku atlası, typed array havuzları |
| İlk yükleme ≤15 MB | prosedürel içerik, kod bölme, geç yüklenen özellikler |

Ölçüm `TESTING.md` §7'de (ölçüm cihazı profili: D-014); **ölçülmemiş bütçe "karşılandı" sayılmaz.**

## 11. Gözlemlenebilirlik

Geliştirici modu HUD'ı (NFR-OBS-001): sim ms/adım, render ms, draw call, üçgen, bellek, tick geriliği, durum hash'i.

## 12. Dizin yapısı (M0'da oluşturulacak)

```
src/
  core/          prng, id, matematik, tipler, rules
  sim-api/       snapshot şeması, komut ve olay tipleri
  sim/           sistemler, dünya durumu, zamanlayıcı        (yerel README + AGENTS)
  worker/        sim worker giriş noktası, SimClient
  render/        sahne, kamera, arazi, yol, bina, katmanlar  (yerel README + AGENTS)
  ui/            bileşenler C1–C18, araçlar, i18n            (yerel README + AGENTS)
  persistence/   kayıt, migrasyon, IndexedDB                 (yerel README + AGENTS)
  app/           başlatma ve birleştirme
tests/           birim, entegrasyon, e2e, performans
scripts/         ip/lisans taraması ve yardımcı betikler
config/          varsayılan sim yapılandırması
```

Yerel `README.md` / `AGENTS.md` yalnız `sim`, `render`, `ui`, `persistence` için; modül gerçekten oluşunca eklenir. Diğer dizinler için eklenmez (aşırı belgelemeyi önlemek için).

## 13. Açık mimari sorular

1. UI çatısı — **kapandı:** Preact + @preact/signals (D-007 Kabul, 2026-10-18).
2. Snapshot aktarımı — **kapandı koşullu:** A (Transferable) başlangıç; >%20 kare bütçe aşımı ölçümüyle B'ye değerlendirme (D-011).
3. Ghost doğrulayıcıları — **kapandı:** ana iş parçacığında + paylaşılan saf `rules`; sim otoriter (D-013).
4. Kalıcı varlık kimliği (ID) yeniden kullanımı: ilk tercih yeniden vermemek; M1'de kayıt boyutu ölçümü ters gösterirse değişir.
5. WebGPU ne zaman denenecek? (M8 sonrası, isteğe bağlı)
