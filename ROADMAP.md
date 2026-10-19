# ROADMAP.md

Durum: v0.4 · **M0, M1, M2, M3, M4 KAPANDI (M3 tam kapanış: M3.1'te Preact HUD).** Güncel durum: `PROJECT_STATE.md`.
Gereksinim kimlikleri: `REQUIREMENTS.md`. Mimari onaylandığı için kilometre taşı içeriği bağlayıcıdır; yalnız ölçüm sonuçları değiştirebilir.

**İlke:** Küçük, test edilebilir adımlar. Önce en küçük uçtan uca akış (dikey dilim), sonra genişleme. Her kilometre taşı kapanırken `PROJECT_STATE.md` ve ilgili belgeler güncellenir.

## Fazlar (genel)

| Faz | Ad | Durum |
|---|---|---|
| 1 | Keşif | Taslak tamamlandı (önceki oturum) |
| 2 | Şartname | Taslak tamamlandı — **dosylı içerik kayıp; bkz. PROJECT_STATE §8** |
| 3 | Mimari | **Onaylandı (sahip yetkisiyle ajan onayı, 2026-10-18)** |
| 4 | Proje yapısı | Planlandı (M0) |
| 5 | Yol haritası | Bu belge |
| 6 | Dikey dilim | Planlandı (M1–M8) |
| 7–10 | Uygulama genişlemesi, doğrulama, cila, yayına hazırlık | Planlandı (M9+) |

## Dikey dilim kilometre taşları

### M0 — İskele · **KAPANDI (2026-10-18)**
- Depo (git init; ~~commit sahibin onayı bekliyor~~ → **ilk commit `6cf4deb`, 2026-10-18**), Vite + TS strict, ESLint (flat config), katman denetimi (dependency-cruiser; 3 kural = ARCHITECTURE §3), Vitest, Playwright iskeleti, CI şablonu (`.github/workflows/ci.yml`).
- `ASSETS_LICENSES.md` (8 devDependency lisansı, gerçek disk verisinden), `CHANGELOG.md`, `INTERFACES.md` (çekirdek API yüzeyi) açıldı.
- IP denetimi betiği (`scripts/ip-check.mjs`; tarama gereci kendi dosyasını istisnalar — TESTING §6 gereci istisnası).
- **Kapanış kanıtı (GERÇEK SONUÇ):** `npm run typecheck` exit 0 · `npm run lint` ESLint temiz + "no dependency violations (5 modules)" · `npm run test` 7/7 GEÇTİ · `npm run build` dist üretti (0.58 KB gzip; 15 MB bütçenin çok altında) · `npm run ip:check` IP_CHECK_OK · `vite preview` HTTP 200 + başlık eşleşti; süreç PID ile durduruldu, port 4173 serbest.
- **E2E: ~~ÇALIŞTIRILMADI~~ → M3.1 sonunda kuruldu ve koşuldu** (chromium indirildi; 3/3 GEÇTİ).
- Yerel README/AGENTS (sim, render, ui, persistence) bilinçli yok: modüller oluşunca eklenir (ARCHITECTURE §12).

### M1 — Sim çekirdeği · **KAPANDI (2026-10-18)**
- PRNG (xoshiro128**, mix32 tohumlu), FNV-1a 64 durum hash'i, sabit adım + takvim (gün/saat/dönem), komut kuyruğu + paylaşımlı saf doğrulama (D-013), kanonik serileştirme + snapshot, Worker + `SimClient` (D-011 Transferable ArrayBuffer). (FR-TIME-001, NFR-DET-001)
- **Kapanış kanıtı (GERÇEK SONUÇ):** typecheck exit 0 · lint temiz (depcruise 15 modül, 0 ihlal) · test **35/35 GEÇTİ** · **altın-seed:** seed 42 + SET_SPEED 2 + 900 tick → hash `33ac916964e5046d` (tekrar koşusu birebir; komut duyarlılığı testli) · ölçüm: sim 0,00008 ms/tick, snapshot 0,0130 ms, hash 0,0080 ms (bütçe ≤1 ms — D-011 eşiği, fazlaca altında) · build → index 1,86 KB + simWorker 3,37 KB · tarayıcı kanıtı: gerçek DOM "M1 sim canlı: tick=900, gün=2, dönem=1, hash=f6cbbf9f" (SimClient ana iş parçığında snapshot okudu; süreç durduruldu, port serbest).
- E2E hâlâ ÇALIŞTIRILMADI (Playwright ikilileri inmedi); tarayıcı kanıtı OpenCode browser sekmesiyle sağlandı. → **M3.1 sonunda kuruldu: 3/3 GEÇTİ.**
- Açık iş (M2'ye nakledildi): rng durumunun serileştirmeye alınması (kayıt/yükleme tam determinizmi), M2 snapshot alıcısı olarak hash doğrulaması.

### M2 — Render temeli ve kamera · **KAPANDI (2026-10-18)**
- three.js 0.186 (D-018; lisans kaydı önceden), sRGB+ACESFilmic, tek Güneş 2048 gölge + gün/gece döngüsü, seed'li deterministik arazi (FR-MAP-001; sim ana rng'sinden bağımsız izole akış), arazi mesh (vertex color + grid), orbit kamera (FR-CAM-001; sağ tuş döndürme/pan/zoom/WASD; sönümlü; orbit matematik testli), dev HUD (NFR-OBS-001), pacer (1× = 1 tick/100 ms; kare başına 12 tick üst sınırı), SET_SPEED klavye komutları (Space/1/2/3). Katman kuralları M2 gerçeklikleriyle genişletildi (ARCHITECTURE §3).
- **Kapanış kanıtı (GERÇEK SONUÇ):** typecheck exit 0 · lint temiz (depcruise 26 modül, 0 ihlal) · test **54/54 GEÇTİ** · build: simWorker 3,41 kB + index 543 kB (gzip 137 kB; 15 MB bütçe ~%1) · tarayıcı kanıtı: canvas boyandı, HUD canlı (tick 331, saat 08:49; Space komutuyla hız ×0; fps 240, kare 4,15 ms; arazi + gökyüzü ekran görüntüsü), süreç durduruldu, port serbest.
- Sahte açıklar: SSAO/FXAA ölçümü M3'e (sahne boşken anlamsız); "4×4 harita" çıkışı arazi testiyle (4..256 karo aralığı) ve görsel 8×8 dev haritayla karşılandı; E2E hâlâ ÇALIŞTIRILMADI (Playwright tarayıcı ikilileri inmedi) → **M3.1 sonunda kuruldu**.

### M3 — Yol ağı · **KAPANDI (2026-10-18, tam kapanış M3.1)**
- Düz/eğri yol, snap, ghost + maliyet + neden tooltip'i, Sokak/Cadde, kavşaklar, silme, A* ve akış modeli. (FR-ROAD-001/002/003/005, FR-UI-001 kısmen)
- **Çıkış:** yol çizilir/silinir; kesişimde geçerli düğüm; tıkanıklık hızı düşürür; her işlem komut.
- **Durum 2026-10-18 — sim + görsel katman kapandı (kısmi kapanış):**
  - **Sim tarafı:** `BUILD_ROAD { cells, kind: 1|2 }` / `REMOVE_ROAD { cells }` komutları; yol haritası `Uint8Array` ve kanonik serileştirmeye base64 ile girdi (şema değişikliği kayıtlı; altın yeniden kilitlendi: `935b792161b4b222`); ret kural + `ROAD_BUILT`/`ROAD_CLEARED` olay zinciri; dev harita 8→16 (M4'te kilitlenir). `src/sim/networks.ts`: bağlantı bileşenleri, kavşak derecesi (≥3 komşu), kapasite/tıkanıklık hız formülü, eşit ağırlıklı BFS rota (komşu sırası sabit → deterministik).
  - **Görsel/araç tarafı:** yol katmanı arazi mesh'inin **aynı köşe düğüm yüksekliklerini** kullanan dörtgen şerit (eğimde tam oturur, hücre arası boşluksuz — kutu-slab yüzer sapması kanıtlandı ve bu mimariyle kökten giderildi) + cadde orta şerit; ghost doğruluk rengiyle önizleme; fareyle L-yolu sürükleme; K sokak / B cadde / X silme + Tab döngüsü; ret sebep metni HUD ipucu satırında (FR-UI-001'in "neden" yarısı; imleç-bitişik tooltip M4'te araç/parsel UX'iyle).
  - **Kalan M3 kapanış işi:** ~~dev HUD'un Preact'e göçü (D-007)~~ → **[M3.1] kapanışı (GERÇEK SONUÇ):** `src/ui/devHud.tsx` Preact component + @preact/signals; typecheck 0 · lint 0 ihlal (33 modül/47 bağımlılık) · test 98/98 · build gzip 148,19 kB · tarayıcı kanıtı (canlı Preact HUD + sentetik çizim ipucu + konsol 0 hata; CHANGELOG [M3.1]). Milestone kilit denetimi FR-PROG-002 (M7) kapsamına alındı; imleç-bitişik tooltip M4'te (FR-UI-001 kapanışı).
  - **M6 uyarısı:** ağırlıklı A* ve gerçek işe gidiş akışı M6'da (BFS + kapasite/tıkanıklık formülleri tabanı hazır; SYSTEM_SPEC yol satırlarına göre ölçeklenir).
  - **Kapanış kanıtı (GERÇEK SONUÇ):** typecheck exit 0 · lint temiz (depcruise 29 modül, 0 ihlal) · test **98/98 GEÇTİ** · build: simWorker 6,12 kB + index 552 kB (gzip 139,98 kB) · tarayıcı kanıtı: yol çizimi "cadde 7-11 hücre", silme, araç tuş değişimi, ghost ipucu HUD metniyle okundu; gündüz karede yol şeridi + orta şerit görsel kanıt; süreç PID ile durduruldu, port serbest.

### M4 — Zon ve bina yaşam döngüsü · **KAPANDI (2026-10-18)**
- 6 zon, fill/marquee/paint, sağ tık silme, parsel üretimi, inşaat, doluluk, seviye, terk, yıkım. (FR-ZONE-001, FR-BLD-001/002)
- **Çıkış:** zon yola göre oluşur; talep sabit/yapay kaynaktan beslenebilir; bina yaşam döngüsü testli.
- **Kapanış (GERÇEK SONUÇ) — kararlar:** zon komut ailesi all-or-nothing yol-cep politikası simde (`no_road_access`/`occupied`; D-019), bina demet şeması `[id, cell, kind, level, state, occupancy, readyDay, stressDays]` ve günlük döngü tamamla→seviye→terk→inşa→doluluk (yapay talep `SYNTHETIC_DEMAND`, terk kapalı başlar; D-020), `MAP_TILES=16` kilitli (D-021), sağ tık zon semantiği (D-022). Karar defteri: `DECISIONS.md`.
- **Kalan M4 sonraki dilimleri:** hizmet erişiminin seviye/terk eşiklerine bağlanması M5; gerçek talep formülleri M6; harita büyütmesi M8.
- **Kapanış kanıtı (GERÇEK SONUÇ):** typecheck exit 0 · lint temiz (depcruise 41 modül, 0 ihlal) · test **110/110 GEÇTİ** · build: simWorker 12,12 kB + index 580,64 kB (gzip 150,15 kB) · e2e **5/5 GEÇTİ (1,9 sn**; yol-cepsiz zon ret `no_road_access` + yol-cepli zon kabul + Z kısayolu) · tarayıcı kanıtı: zon marquee "konut düşük 20 hücre" komutu jesti, hız ×3'te gün ilerleyişinde yerleşen bina kutuları (inşaat + etkin), HUD tick 10487 · gün 12; altın hash `207867983b7eb2f7` (iki bağımsız koşu birebir); süreç PID ile durduruldu, port serbest.

### M5 — Altyapı ve hizmetler · **KAPANDI (2026-10-18)**
- Elektrik, su/kanalizasyon, çöp; sağlık/yangın/polis/eğitim/park; kapsama izokronu; problem rozetleri. (FR-UTIL-001/002, FR-SVC-001)
- **Çıkış:** yetersiz altyapıda bina etkilenir + ikon; kapsama değerleri testli.
- **Kapanış (GERÇEK SONUÇ) — kararlar:** `BUILD_SERVICE` tek hücre (kind 1..8; öncü `occupied`/`no_road_access` politikası, BULLDOZE'la kaldırım; D-023), şebeke kısıt modeli (türetici yokken serbest; şarjlı yol-komşu şartı; ağırlık-sıralı kesinti; çöp pasoğu; `utilityServed` büyüme kapısı), kapsama izokronu BFS yol-adımı (hash'e girmeyen türetilmiş grid), rozet/çip UX'i + overlay M7'ye erteleme (D-024). Karar defteri: `DECISIONS.md`.
- **M5 sonrası kalanlar:** hizmet kapsamasının seviye/terk eşiklerine bağlanması (FR-SVC-001 kalan dilimi) M6; gerçek talep formülleri M6; maliyet/kasa bağlantısı M6; info view overlay'leri M7; harita büyütmesi M8.
- **Kapanış kanıtı (GERÇEK SONUÇ):** typecheck exit 0 · lint temiz (depcruise 45 modül, 0 ihlal) · test **127/127 GEÇTİ** (infrastructure 13 + rules BUILD_SERVICE şekil senaryoları dâhil) · build ok (169 ms; Rolldown chunk uyarısı izlemede) · e2e **8/8 GEÇTİ (3,9 sn)** — çip satırı, G kısayolu santral yerleşimi (çipte `santral 1`), yol hücresine ret; altın hash `0dc32e7aeb4d7bca` (iki bağımsız koşu birebir).

### M6 — Haneler, ekonomi, talep ve "neden"
- Haneler, göç, iş eşleşmesi, mutluluk, bütçe/vergi/kredi, talep açıklamaları + şehir durum paneli. (FR-CIT-001/003, FR-ECO-001/002, FR-UI-002/003)
- **Durum 2026-10-19:** temel sim ve snapshot açıklama paketi uygulandı; son doğrulama M7 hydrate ekleriyle 151/151 unit, typecheck/lint/build/IP ve E2E 9/9 geçti. Oynanış dengelemesi ve 100 nüfus/15 dakika kabul ölçütü M8'de hâlâ açık; bu yüzden M6'nın mekanik kodlaması tamam, dikey dilim çıkışı değil.
- **Çıkış:** yalnız yol + zonla ilk 100 nüfus M8 ölçümü; tüm şehir metrikleri gerekçe gösterir; ölüm saatleri dağılım testi (L6).

### M7 — Bilgi katmanları, ilerleme, kayıt
- Info view altyapısı + Elektrik/Su/Arazi Değeri; 3 milestone + mini gelişim ağacı; takip edilebilir vatandaş günlüğü; kayıt/yükleme (IndexedDB + dosya) ve migrasyon. (FR-INFO-001/002, FR-PROG-001/002, FR-CIT-002, FR-SAVE-001/002/003, FR-UI-004/005)
- **Çıkış:** kaydet-yükle sonrası durum hash'i birebir; bozuk kayıt güvenle reddedilir; TR + EN eksiksiz.
- **Hazırlık eklendi (2026-10-19):** geçici kanonik JSON hydrate katmanında boyut/alan/invariant doğrulaması ve eski hane alanı migrasyonu vardır (`stateCodec.ts`). Bu, sürümlü save envelope'u veya kullanıcıya dönük kayıt akışı yerine geçmez.
- **Kısmi oynanabilir dilim (2026-10-19):** IndexedDB tek-slot autosave (oyun günü başına), manuel kaydet, JSON dosyası içe/dışa aktar; boot-time worker hydrate; geçersiz otomatik kayıt güvenle temizlenir. Elektrik, su ve arazi değeri hücre katmanı/legend'i vardır; arazi puanı D-028'e göre render'da türetilir. E2E kayıt restore/ret ve üç info view akışını kapsar. Açık: kalan info view'lar, multi-slot, gerçek state schema migration, milestones, citizen log, i18n ve erişilebilirlik. Bu nedenle M7 kapanmış değildir.
- **Güncelleme (2026-10-19, Faz 1 Adım 1):** multi-slot + zarf sürüm matrisi tamam (`src/persistence/`, E2E yuva turu dahil). Kalan: kalan info view'lar, gerçek state schema migration, milestones, citizen log, i18n, erişilebilirlik.
- **Doğrulama (GERÇEK SONUÇ, 2026-10-19):** typecheck, lint, unit/integration 171/171, seri E2E 15/15, build ve IP check geçti; kaydet-yükle sonrası devam hash eşitliği worker entegrasyon testinde kapsandı. Ayrıntı `PROJECT_STATE.md` §21. Üretim bundle 500 kB uyarısı açık.
- **Görsel ilerleme (2026-10-19):** kutu bina katmanı D-029 ile özgün cephe/çatı geometrisi ve instanced stil batch'lerine yükseltildi. M8 gerçek cihaz ölçümü, dengeleme ve şehir büyüme kabulü açık.

### M8 — Dikey dilim doğrulaması
- Dengeleme, performans ölçümü, erişilebilirlik denetimi; onboarding (§4.7) ilk sürümü tamamlandı, görsel/akış doğrulaması sürüyor.
- **Çıkış (`DESIGN_LANGUAGE.md` §10):** boş haritadan 1000 nüfus ≤15 dk **(tanımlı hız bağlamı: 1× hızda 10 oyun günü; D-015 etiketleri netleştirecek)** · 5 bin bina @60 FPS (hedef cihaz: D-014) · kaydet-yükle birebir · tüm HUD metrikleri "neden" gösterir.

## Sonraki fazlar (dikey dilim sonrası, sıra değişebilir)

| Grup | İçerik | Gereksinimler |
|---|---|---|
| Derinlik | 8 milestone ve tam gelişim ağacı, kalan info view'lar, politikalar, hizmet yükseltmeleri | FR-PROG, FR-INFO-003, FR-ECO-004, FR-SVC-002 |
| Dünya | Grid/paralel yol, köprü/tünel, karma kullanım, signature binalar, mevsim/hava | FR-ROAD-004, FR-BLD-003, FR-TIME-002 |
| Ekonomi | Kaynak zinciri, dış ticaret | FR-ECO-003 |
| Duyusal | Ses, uyarlanabilir müzik, fotoğraf modu | FR-AUD, FR-CAM-003 |
| Sosyal | Özgün sosyal akış ("Mahalle Panosu") | FR-CIT-004 |
| Çevrimiçi servisler | Bulut kayıt, paylaşım bağlantısı ve şehir dışa aktarma (gereksinim FR-ONL-001/002; multiplayer'dan bağımsız) | FR-ONL-001/002 |
| Zorlayıcı | Afetler (özellik bayrağı), toplu taşıma, sokak seviyesi kamera | FR-TIME-003, FR-CAM-002 |
| İnternet çok oyunculu (M9, D-002) | **Backend + browser dilimi ve ücretsiz Render blueprint (D-025/026/027):** oda kur/katıl/devam et, authoritative komut/tick hash eşitleme; iki browser E2E geçti. Sırada blueprint deploy, ayrı ağ testi, auth/persistent room | FR-ONL-003/004/005 |

## Bağımlılıklar

Sıra ürün kabiliyeti için `M0 → … → M8` dikey dilim ve M9 çevrimiçi genişlemesidir. M9'un server spike'ı M6'nın ortak komut API'si hazır olduğu için M7/M8 ile paralel başlatıldı; kalıcı reconnect/save bütünleşmesi sürümlü M7 kayıt zarfına bağlıdır.

## Yayın öncesi (M8 sonrası, kapsam dışı değil)
Hukuk danışmanlığı · ad ve ticari marka kontrolü (D-012) · lisans defteri denetimi · IP tarama · güvenlik gözden geçirmesi (`SECURITY.md`).
