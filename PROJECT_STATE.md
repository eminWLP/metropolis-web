# PROJECT_STATE.md

Son güncelleme: 2026-10-19 · Proje: *Metropolis Web (çalışma adı)* · **M0–M6 sim mevcut; M7 yerel kayıt ve ilk üç info view kısmi; M8 hazırlıkta prosedürel bina görselleri var; M9 browser lobby ve iki tarayıcı ortak server-tick doğrulaması var; internet dağıtımı açık.**

## 1. Şu an neredeyiz?

| | |
|---|---|
| Faz | **M0–M6 sim katmanı; M7 IndexedDB/dosya kayıt dilimi ve Elektrik/Su/Arazi Değeri info view kısmi; M9 browser lobby ve iki tarayıcı ortak oda/tick/hash.** Farklı ağ deployment/production kabulü açık. |
| Sonraki kilometre taşı | **M7/M8'i sürdür:** erişilebilirlik, kayıt migration/yuvalar, şehir başlangıç akışı, büyüme dengesi ve hedef cihaz görsel performansı; sonra ücretsiz internet deployment doğrulaması. |
| Çalışan bir şey var mı? | **Evet:** deterministik şehir simi, yerel tarayıcıda kayıt/yükleme ve ilk üç info view, iki tarayıcı ortak oda; son doğrulama bu güncellemede kayıtlıdır. |

## 2. Belge durumu

| Belge | Durum |
|---|---|
| `ARCHITECTURE.md`, `DECISIONS.md`, `ROADMAP.md`, `TESTING.md`, `SECURITY.md`, `PROJECT_STATE.md` (bu dosya) | **Diskte (v0.2)** — 2026-10-18'de sahibin sohbette ilettiği metinden birebir yazıldı; sahibin yetki devriyle verilen kararlar belgelere işlendi |
| `AGENTS.md` (proje-yerel), `SYSTEM_SPEC.md` | **Diskte (v0.1)** — 2026-10-18'de ajanca sıfırdan yazıldı (§6.1 varsayımı); sahibin gözden geçirmesine açık |
| `README.md`, `AI_DEVELOPMENT.md`, `DESIGN_LANGUAGE.md`, `REQUIREMENTS.md` | **Diskte (v0.1)** — 2026-10-18'de ajanca sıfırdan yazıldı (§6.1 varsayımı); sahibin orijinali iletirse birleştirilir |
| `ASSETS_LICENSES.md`, `CHANGELOG.md`, `INTERFACES.md` | **Diskte (M0)** — 2026-10-18'de açıldı |
| `CAPABILITIES.md` | **Yok — bilinçli** (gerekirse M1'de açılır) |
| Yerel `README.md`/`AGENTS.md` (sim, render, ui, persistence) | Yok — modüller oluşunca (M0) |

Disk kanıtı (2026-10-18, bu oturum): "Metropolis Web" metni ve eksik altı belgenin adı Desktop + Documents üzerinde tarandı — **hiçbir eşleşme yok** (`coucou/docs` içindeki benzer adlı dosyalar ilgisiz bir GUI projesine aittir; `D:\` ilgisizdir). Belgeler bu oturuma kadar yalnızca sohbet metnindeydi.

## 3. Doğrulama kaydı (dürüstlük notu)

Önceki oturumda **yalnız** şunlar doğrulandı (2026-10-18, web araması; ikincil kaynaklar) — bu kayıt yapıştırmadan korunmuştur:

| Belge iddiası | Sonuç |
|---|---|
| Son yama 1.6.2f1 "Autumn Breeze", 2026-09-15 | **Doğrulandı** (birden fazla ikincil kaynak; Paradox'un resmi duyurusu doğrudan açılmadı) |
| Yamalar: 1.5.4f1 "First Frost" 2026-02-18; City Corner #1 (2026-01-29) ve #2 (2026-02-12) | **Doğrulandı** (Paradox haber listesinde tarihleri görüldü) |
| CS2 arayüz altyapısı | **Kısmen çözüldü:** 1.6.2f1'in "Coherent Gameface v2.2.1" içerdiği ikincil kaynaktan; resmi yama notu doğrulanmadı |
| Iceflake'in "2026'dan beri" geliştirici olması | **Küçük düzeltme önerilir:** tanıtım duyurusu 2025-12-16; ilk yamalar 2026 |

**Doğrulanmayan (devralınan) iddialar:** önceki oturumlara ait tüm [T]/[?] işaretli maddeler. DESIGN_LANGUAGE/REQUIREMENTS/SYSTEMSPEC içerikleri ajanın eline ulaşmadığından bu iddialar **kayıp durumdadır**; bu belgeler yeniden yazılırken her CS2 iddiası ajanca kendi taramasıyla yeniden doğrulanacak ve [?] kalan hiçbirmadde koda girmez. Hiçbir test çalıştırılmadı (test yok).

## 4. Yetki devri (2026-10-18)

Sahip: *"şu an proje senin… her adımını düşünerek planla; %100 emin olmadan veya kanıtlamadan işlem yapmadan devam et."* Bu yetkiyle ajan:

- belgeleri diske yazdı (bu oturum; §2),
- açık mimari/ürün kararlarını ajan kararıyla kapattı (`DECISIONS.md` "Yetki kaydı" satırları; §5),
- iki yaklaşımın gerekli olduğu yerlerde ikisini de değerlendirip seçim ve gerekçesini belgelere yazdı.

İtiraz penceresi: sahibin açık itirazı kararı geri alır; M0'dan önce program, geri alma maliyeti fiilen sıfıra yakındır.

## 5. Kapalı kararlar (sahip yetkisiyle, 2026-10-18)

| # | Karar | Kayıt |
|---|---|---|
| 1 | "Online" kapsamı yerel dikey dilimden internet ortak şehre büyür; FR-ONL servisleri multiplayer'dan ayrı olabilir | D-002 (2026-10-19 güncel) |
| 2 | UI çatısı: Preact + @preact/signals | D-007 |
| 3 | Sim↔render aktarımı: Transferable ArrayBuffer (A); ölçüm eski olursa B'ye geçiş SimClient arkasında | D-011 |
| 4 | Ghost doğrulama ana iş parçacığında; paylaşılan saf `rules` modülü `core`'da; nihai doğrulama sim'de | D-013 |
| 5 | Hedef cihaz profili: 4 çekirdek U-serisi CPU, dahili GPU, 8 GB RAM, 1920×1080, Chrome/Edge/Firefox son 2 sürüm | D-014 |
| 6 | M = dikey dilim; MVP = dikey dilim + ilk genişleme dalgası | D-015 |
| 7 | Dil kuralı: kod tanımlayıcıları İngilizce; doküman ve kullanıcı metinleri Türkçe; commit mesajı Türkçe | D-016 |
| 8 | Paket yöneticisi: npm (pnpm bu makinede kurulu değil; ortam kanıtı) | D-017 |
| 9 | İlk ağ ürünü M9; ücretsiz prototip yolu aranır, production hosting maliyeti ölçülür; CS2 tersine mühendisliği yok | D-002 (2026-10-19 güncel) |

## 6. Açık sorular

1. **Online ürün altyapısı:** M9 öncesi güncel transport/hosting seçenekleri resmî doküman, lisans, demo latency/reconnect ve maliyet ölçümüyle karşılaştırılır.
2. **Nihai ad (D-012):** M8 çıkışına dek en az 3 aday ad + ticari marka çakışma taraması; sahibin nihai kararı.
3. **Yayın/hukuk:** M8 sonrası (D-003); kapsam için ROADMAP "Yayın öncesi".
4. **Dikey dilim ekonomisi:** 100 nüfus kabulü ve hedef cihaz ölçümü M8'de gerçek tarayıcı performans/oynanış testiyle kapanır.

## 7. Belgeler arası tutarlılık bulguları (T1–T9) — karar ve durum

| # | Bulgu | Karar/durum |
|---|---|---|
| T1 | MVP/dikey dilim etiket çakışması | **Kapatıldı** — kural: D-015; uygulama belgeleri yeniden yazarken |
| T2 | "1000 nüfus ≤15 dk" hız bağlamı belirsizdi | **Kapatıldı** — 1× hız, 10 oyun günü ölçütü; `ROADMAP.md` M8 çıkış satırına işlendi; dengeleme M6/M8 ölçümüyle sınanır |
| T3 | Talep faktörleri çelişkisi | **Kapatıldı** — SYSTEM_SPEC geçerli (öncelik kuralı); DESIGN_LANGUAGE yazılırken §6.3 ona hizalanır |
| T4 | Mutluluk fiil aralığı (26–88) riski | **Kapatıldı** — katsayılar bu ar一致le tanımlanır; UI "0–100" iddiası yerine fiil aralığı ve başvuru değerini gösterir; SYSTEM_SPEC yazılırken işlenir |
| T5 | "Ürün erişimi" ağırlık 2 / MVP'de 0 çelişkisi | **Kapatıldı** — MVP'de ağırlık 0; SYSTEM_SPEC yazılırken işlenir |
| T6 | FR-ECO-004 (politikalar) = S çelişkisi | D-015 ile çözülür: politikalar MVP genişlemesine aittir |
| T7 | Mevsim parametreleri dikey dilimde kullanılmaz | Not kural olarak kalır; SYSTEM_SPEC'te işlenir |
| T8 | Hesap kontrolleri (süreler, tick, harita, talep) | Geçti; tek düzeltme: "yıl = 12 gün" ifadesi SYSTEM_SPEC §1'de "dönem(ay) = 12 gün ≈ 18 dk" olarak netleştirildi; aritmetik (90 sn/gün, 37,5 tick/saat, 15 dk = 10 oyun günü @1×) korundu |
| T9 | 1.6.2f1 tasarım dersi (talep mutlak sayı yerine oran) | **Kanıta dönüştü** — talep terimleri oransal tasarlanır; `TESTING.md` (büyük şehir ölçek testi) kayıtlı |

## 8. Tamamlanan iş

- Bu oturum: 6 belgenin diske yazılması (sahip yapıştırmasından birebir), altı eksik belgenin ajanca yazılması, yetki devri kararlarının belgelere işlenmesi (v0.2→v0.3) ve **M0 iskelesinin kapanışı**: 13 yapılandırma/kod dosyası, ilk çekirdek modülü `src/core` (clamp, mix32) + 7 kontrollu ilk birim test; doğrulama zinciri koşuldu (kanıt: `CHANGELOG.md` [M0.0]); git deposu başlatıldı (commit sahibin onayı bekliyor); `ASSETS_LICENSES.md` gerçek disk lisans verisiyle dolduruldu.
- 2026-10-18 (aynı gün, devam): **M1 sim çekirdeği kapandı** (kanıt: `CHANGELOG.md` [M1.0] ve `ROADMAP.md` M1 bloğu): PRNG/hash/rules (`src/core`), sim durum/adım/serileştirme (`src/sim`), komut şeması (SET_SPEED; `src/sim-api`), Worker + SimClient (Transferable snapshot; `src/worker`), sayfa bağlantısı; test sayısı 7 → **35 (hepsi GEÇTİ)**; altın-seed hash kilitlendi; ölçüm bütçe içi; tarayıcıda gerçek DOM kanıtı okundu.
- 2026-10-18 (A seçeneği onayı sonrası): **M2 render temeli ve kamera kapandı** (kanıt: `CHANGELOG.md` [M2.0] ve `ROADMAP.md` M2 bloğu): three.js (D-018 + lisans satırı), rng serileştirmesi (altın güncellendi `9ac0b540665fff31`), seed'li arazi + mesh, tek Güneş gün/gece ışık, orbit kamera (matematik testli), pacer, dev HUD, SET_SPEED kısayolları; test sayısı 35 → **54 (hepsi GEÇTİ)**; depcruise kuralları M2 gerçekliklerine genişletildi; tarayıcıda canvas + HUD + klavye komutu kanıtlandı. Sahibin eski prototipi (Desktop\Metropol) seçenek A uyarınca dokunulmadan öğrenim kaynağı olarak korunuyor.
- 2026-10-18 (devam): **M3 sim + görsel yol katmanı** (kanıt: `CHANGELOG.md` [M3.0] ve `ROADMAP.md` M3 bloğu): BUILD_ROAD/REMOVE_ROAD komutları (paylaşımlı saf doğrulama + sim otoriter uygulama), yol haritası `Uint8Array` + base64 serileştirme (altın yeniden kilitlendi `935b792161b4b222`), `networks.ts` (bağlantı/bileşen, kavşak, kapasite-tıkanıklık formülü, BFS rota), yol mesh katmanı (arazi düğüm yükseklikli dörtgen şerit) + ghost önizleme + fare L-yolu çizimi + K/B/X araç tuşları + ret sebep ipucu; test sayısı 54 → **98 (hepsi GEÇTİ)**; dev HUD Preact göçü M3 kapanış işi olarak kaldı.
- 2026-10-18 (devam): **M3 tam kapanış — Preact HUD (D-007)** (kanıt: `CHANGELOG.md` [M3.1]): `src/ui/devHud.tsx` Preact + @preact/signals, dış yüzey korunarak main.ts bağlantısı dokunulmadan göç; runtime bağımlılık ekleme + lisans kaydı; test sayısı 98 → 98; build gzip 139,98 → 148,19 kB (~%1,5 bütçe); tarayıcı canlı HUD + sentetik çizim ipucu ("komut kuyruğa alındı: sokak 8 hücre") + konsol 0 hata; sürec PID ile durduruldu, port serbest. Milestone kilit denetimi FR-PROG-002 (M7) kapsamına alındı.
- 2026-10-19: **P3 Explain bileşeni ilk prototipi** (`src/ui/ExplainHUD.tsx`) eklendi; bunu bu oturumdaki M6 şehir paneli ve M6 doğrulama supersede eder. Tarihsel test sonucu 122 geçti/6 başarısızdı; mevcut son doğrulama aşağıda 142/142'dir.
- 2026-10-18 (devam): **M4 — Zon ve bina yaşam döngüsü kapandı** (kanıt: `CHANGELOG.md` [M4.0], `ROADMAP.md` M4 bloğu; kararlar `DECISIONS.md` D-019..D-022): ZONE/CLEAR_ZONE/BULLDOZE komutları (all-or-nothing yol-cep politikası simde, `no_road_access`/`occupied`), bina demet şeması + kanonik anahtar sırası büyümesi (altın yeniden kilitlendi `207867983b7eb2f7`, iki bağımsız koşu birebir), günlük büyüme motoru `src/sim/growth.ts` (kota k, inşaat 2..5 gün, doluluk, seviye 4/5+≥50, terk kapalı; yapay talep `SYNTHETIC_DEMAND`), zon/bina görsel katmanları (`src/render/zones.ts` + `buildings.ts`), 10 araç Tab döngüsü + marquee + sağ tık hücre silme (`src/app/toolState.ts` + `zoneTool.ts` + `pointerTools.ts` + `snapshotViews.ts`), ret ipucu dürüstlüğü (`ret: no_road_access` HUD'a yansır); test sayısı 98 → **110 (hepsi GEÇTİ)**; e2e 3 → **5 senaryo (5/5 GEÇTİ)**; build gzip 148,19 → 150,15 kB; tarayıcı kanıtı: zon marquee jesti + hız ×3'te yerleşen bina kutuları (tick 10487 · gün 12); süreç PID ile durduruldu, port serbest.
- Önceki oturumlar: tasarım dili analizi ve belge taslakları (içeriği bu makineye iletildi — kayıp; §6.1'deki varsayım devreye girecek).

## 9. Bilinen sorunlar

- M6 hane/ekonomi kural seti prototip düzeyinde; 100 nüfus denge ve hedef cihaz profili M8'de ölçülmeli.
- M7 kayıt akışı (§18), elektrik/su (§19) ve arazi değeri (§21) kısmen eklendi: tek IndexedDB yuvası + JSON aktarım, ilk üç info view var; i18n, birden çok yuva ve tam sürüm geçiş günlüğü açık.
- M9 yerel WebSocket host'u kodlandı; UI entegrasyonu, farklı ağlardan gerçek tarayıcı testi, kalıcı oda, hesap kimliği ve production hosting henüz yok.

## 10. Sonraki adımlar (sırayla)

1. ~~Kalan 4 belge~~ → **tamamlandı** (2026-10-18; 15 belge/konfig dosyası diskte).
2. ~~M0 iskele~~ → **KAPANDI** (kanıt: `CHANGELOG.md` [M0.0] ve `ROADMAP.md` M0 bloğu). Başlangıç commit'i sahibin onayıyla yapılır.
3. ~~M1 sim çekirdeği~~ → **KAPANDI** (kanıt: `CHANGELOG.md` [M1.0], `ROADMAP.md` M1 bloğu).
4. ~~M2 render temeli ve kamera~~ → **KAPANDI** (kanıt: `CHANGELOG.md` [M2.0], `ROADMAP.md` M2 bloğu; A seçeneği onaylı, 2026-10-18).
5. ~~M3 — Yol ağı~~ → **KAPANDI (tam kapanış 2026-10-18)**: sim + görsel katman `CHANGELOG.md` [M3.0]; Preact HUD göçü [M3.1]. Milestone kilitleri FR-PROG-002 (M7); imleç-bitişik tooltip M4'te (FR-UI-001 kapanışı). Ağırlıklı A* ve gerçek işe gidiş akışı M6'da.
6. ~~Playwright tarayıcı kurulumu + ilk E2E~~ → **KAPANDI (2026-10-18)**: chromium 156 ikilileri indildi; `tests/e2e/road.spec.ts` 3 senaryo (sahne/HUD, fareyle yol çizimi, B tuşu) **3/3 GEÇTİ**; config'e `webServer` eklendi (otomatik dev sunucusu, reuse 5173). Hedef cihaz (D-014) ölçümü bu makineden bağımsız kalır (izlemede).
7. ~~Başlangıç commit'i~~ → **KAPANDI (2026-10-18, sahibin "yokken her şeyi yap" yetkisiyle):** `6cf4deb` root-commit (65 dosya; yerel, push yok). Sonraki commit'ler de aynı yetkiyle yerel tutulur.
8. ~~M4 — Zon ve bina yaşam döngüsü~~ → **KAPANDI (2026-10-18)** (kanıt: `CHANGELOG.md` [M4.0], `ROADMAP.md` M4 bloğu). Hizmet erişimi eşik bağlantısı M5; gerçek talep M6; harita büyütme M8.
9. **M9 server-authority prototipi → browser lobby + iki browser client kabulü tamamlandı** (D-025; `npm run server`; internet deployment/real-network e2e açık).

## 12. Güncelleme (2026-10-19) — M6 kod ve hedef vizyonu

- **Ürün hedefi:** farklı ağlardaki oyuncuların birlikte yönettiği özgün tarayıcı şehir oyunu. CS2 veya başka bir ticari oyunun decompile içeriği, kodu, ağı/protokolü ya da markalı sunumu kullanılmaz. D-001/D-002 ve FR-ONL-003..005 güncellendi.
- **M6 kodu tamamlandı:** `src/sim/{households,city,demand,economy,happiness}.ts`; gerçek talep ve hane sistemi `growth.ts`'e bağlandı; kasa, bütçe ve haneler `serialize.ts` canonical şemasına eklendi; `Explain.tsx` gerçek snapshot şehir durumuna bağlandı.
- **Serileştirme bölündü:** `serialize.ts` 183 satırda canonical yazım/hash/snapshot sorumluluğunda; `stateCodec.ts` hydrate/legacy dönüşümünü, `base64.ts` strict ikili kodlamayı taşır.
- **GERÇEK SONUÇ (son koşu):** typecheck exit 0; lint 56 modül, 0 ihlal; test 142/142 (18 dosya); build başarılı (587.33 kB minified chunk, gzip 152.57 kB; 500 kB uyarısı); IP_CHECK_OK; E2E 9/9.
- **Açık:** M8 100 nüfus/denge ve hedef cihaz profili ölçümü yapılmadı; online istemci/sunucu/oda altyapısı kodlanmadı. M9 kabul kriterleri ROADMAP/REQUIREMENTS/SECURITY'de.
- Kullanıcı tarafından oturum başında bulunan değişiklikler korunarak bu işin üzerine yazıldı; temiz git başlangıcı varsayılmadı.

## 13. Güncelleme (2026-10-19) — M7 kayıt sınırı hazırlığı

- `deserializeState` 5 MiB UTF-8 üst sınırı, kök alan allowlist'i, harita boyut/değer denetimleri, bina/tesis/hane kimlik ve ilişki kontrolleri, pending komut doğrulaması ve bounded event kayıtları uygular. Hane dizisi olmayan eski kanonik kayıt deterministik migrate edilir; bilinmeyen alanlar reddedilir.
- **GERÇEK SONUÇ:** M7 diliminde 151/151 unit test geçti; typecheck exit 0; lint o an 56 modül/126 bağımlılıkta 0 ihlal; build 587.33 kB JS / gzip 152.57 kB; IP_CHECK_OK; E2E 9/9. (M9 §14 daha yeni doğrulamayı kaydeder.)
- **O tarihte açık kalanlar (2026-10-19 §18'de ilerletildi):** kullanıcı UI'ı, IndexedDB/dosya akışı eklendi. Sim state için çok sürümlü migrasyon matrisi, hash kabul testi, kayıt yuvaları ve online oda persistence hâlâ açık.

## 14. Güncelleme (2026-10-19) — M9 server-authority prototipi

- `src/server` WebSocket v1 host'u oda oluşturma/katılma/ayrılma, iki üyeli oda, sunucu monoton komut sırası, `validateCommand` + `applyCommands` + `stepSim`, duplicate requestId idempotency, 60 sn bearer token reconnect ve canonical snapshot/hash eşitlemesini sağlar.
- Güvenlik sınırları: loopback default, remote bind opt-in, exact Origin allowlist, 4 KiB incoming (→ 2026-10-19 D-033 ile 8 KiB; bkz. §27), compression kapalı, 40 mesaj/10 sn/bağlantı, 64 oda/128 bağlantı. Rooms in-memory; hesap yok.
- **GERÇEK SONUÇ (bu dilimin ardından supersede edildi):** 157/157 test (6 multiplayer integration); typecheck/lint/build/IP/E2E 9/9; CLI health smoke.
- **Açık:** ilk backend diliminde browser istemcisi/lobby, internet farklı ağ, TLS/hosting, kalıcı oda ve auth yoktu; browser arayüzü §15'te eklendi.

## 15. Güncelleme (2026-10-19) — M9 browser odası ve ortak sim

- `src/sim-api/networkProtocol.ts` browser ve Node sunucusunun paylaştığı v1 sözleşmesidir. Worker `SYNC` isteğiyle güvenilmeyen JSON kayıt doğrulamasından geçirilen canonical oda durumunu hydrate eder.
- Oyun UI'ına sunucu adresi, oda kur/katıl/devam et ve yerel moda dön kontrolleri eklendi. Online modda browser komutları server'a gönderir; `command.accepted` ve `room.clock` paketlerini sıralı uygulayıp her aşamada canonical hash kontrolü yapar. Sunucu bağlantısı kesilince yerel sim otomatik ilerlemez; oda paneli diğer oyuncu katılım/bağlantı/ayrılma durumunu gösterir.
- Server tick 10 sınırını hız 2/3 sıçrayışlarında kaçırmasın diye saat yayın koşulu eşik geçişine çevrildi.
- **GERÇEK SONUÇ:** 158/158 test (20 dosya; 7 multiplayer integration); typecheck exit 0; lint 91 modül/204 bağımlılıkta 0 ihlal; build 596.26 kB JS/gzip 155.43 kB (500 kB chunk uyarısı); IP_CHECK_OK; E2E 10/10. İki gerçek Playwright browser page aynı odaya bağlanıp komut/tick'i ortak hash ile doğruladı.
- **Açık:** E2E aynı makine ve aynı origin'de çalıştı. İnternet WSS/TLS deployment, farklı ağdan katılım/latency, production authentication, persistent room ve kayıt sistemi bütünleşmesi henüz yapılmadı.

## 16. Güncelleme (2026-10-19) — Windows hızlı başlatma

- Masaüstüne **Metropolis Web** `.lnk` kısayolu eklendi. Kısayol `start-metropolis.ps1` dosyasını çalıştırır; Vite ve WebSocket oda sunucusunu ayrı konsollarda açar, `/health` ve UI yanıtlarını bekler, sonra tarayıcıyı başlatır.
- İlk kurulumda `node_modules/.bin` içindeki gerekli araçlar yoksa `npm ci` ile lockfile'a sabit ücretsiz bağımlılıklar kurulur. Node.js ve npm gerekir; ücretli hosting veya servis gerekmiyor.
- **GERÇEK SONUÇ:** `.\start-metropolis.ps1 -NoBrowser -NoPause` başarılı; `http://localhost:5173` ve `http://127.0.0.1:8787/health` hazır; `.lnk` Masaüstü yolunda oluştu.
- **Açık:** yerel kısayol internete açılmaz. Kullanıcının “her şey ücretsiz” şartı nedeniyle bir sonraki dağıtım adımı yalnızca doğrulanmış ücretsiz hosting/domain seçeneğiyle ilerlemelidir.

## 17. Güncelleme (2026-10-19) — Tamamen ücretsiz web prototip yolu

- Resmî plan/lisans belgeleri karşılaştırıldı: Cloudflare Workers Durable Objects en az $5/ay istediği için elendi; Render Free Web Service WebSocket ve public `onrender.com` HTTPS alt alanını ücretsiz sunuyor.
- `render.yaml` ücretsiz, tek servis blueprint'i: `npm ci --include=dev`, Vite build, `npm prune --omit=dev`, `npm run server`; Node server `/health`, `dist` dosyaları ve WSS/WebSocket'i tek origin/port üzerinde sunar.
- `GAME_SAME_ORIGIN=true` ile Origin/Host eşlemesi; üretim `PORT` desteği; 60 sn `session.ping` ve ücretsiz host uykusundan dönüş için 90 sn connect timeout eklendi. `tsx` MIT çalışma zamanı bağımlılığına taşındı; `npm ci --omit=dev` ile server çalışır.
- **GERÇEK SONUÇ:** Render blueprint kod ve proje dokümanına eklendi. Henüz Render hesabına bağlanıp deploy edilmedi; repo dış erişim için Git sağlayıcısına gönderilmedi.
- **GERÇEK SONUÇ (2026-10-19 son koşu):** 165/165 test (21 dosya); typecheck exit 0; lint 96 modül/213 bağımlılık, 0 ihlal; build başarılı (601.89 kB JS, gzip 157.18 kB; 500 kB chunk uyarısı); IP_CHECK_OK; E2E 13/13; aynı-origin statik sunum ve WebSocket heartbeat entegrasyon testleri de kapsamda.
- **Ücretsiz kullanım sınırı:** Render 750 instance saati/workspace/ay ve inactivity sleep uygular; kotayı aşınca ödeme yöntemi yoksa servisi askıya alır. Oda bellektedir, restart/deploy'da şehir kaybolur. Ücretsiz prototip, kalıcı veya SLA'lı servis değildir.

## 18. Güncelleme (2026-10-19) — Yerel şehir kaydı

- IndexedDB'de tek otomatik kayıt yuvası: oyun günü değişince canonical sim durumu yazılır; açılışta worker'ın katı hydrate doğrulamasından sonra geri yüklenir. Elle kaydetme, JSON dışa aktarma ve dosyadan içe aktarma düğmeleri eklendi.
- Dışa aktarma `{ format, version, state }` envelope'u taşır; bilinmeyen biçim/sürüm veya 5 MiB üzeri içerik reddedilir. Sim şeması hydrate sırasında alan, limit, bina-hane ve harita invariant'larını ayrıca doğrular. Bozuk otomatik kayıt silinir; yeni şehir açılır ve HUD hata açıklamasını korur.
- **GERÇEK SONUÇ:** 165/165 test (21 dosya); E2E 13/13, kayıt geri yükleme, bozuk kayıt ve mevcut otomatik kaydı koruyan hatalı dosya import senaryoları dahil; typecheck exit 0; lint 96 modül/213 bağımlılıkta 0 ihlal; build başarılı (601.89 kB JS/gzip 157.18 kB; 500 kB uyarısı); IP_CHECK_OK.
- **Açık (2026-10-19 Faz 1 Adım 1'de güncellendi):** manuel yuvalar ve zarf sürüm matrisi **tamam** (bkz. §29); online room persistence istemci kaydına alınmıyor. Sim state için çok sürümlü şema tablosu (`{ schemaVersion }`), cloud save ve oda persistence **açık**. Kaydet-yükle sonrası devam hash kabulü §21'de doğrulandı. Oyun dengesi/M8 ve farklı ağ online deploy da açık.

## 19. Güncelleme (2026-10-19) — Elektrik/su bilgi görünümü

- Haritanın sol-altındaki Bilgi Görünümü panelinden Elektrik veya Su seçilir. Bağlı yol/zon/tesis hücreleri kendi turkuaz/mavi tonunda, bağlantısız veya kapasite alamayan ilgili hücreler kırmızı görünür; panel aynı renk legend'ini taşır.
- İlgili üretici yoksa alan boyanmaz; panel simin bu kaynağı kısıt olarak uygulamadığını söyler. Böylece sıfır şarj haritası yanlışlıkla kesinti gibi sunulmaz.
- `src/render/infoViewData.ts` snapshot haritalarını salt okunur sınıflandırır; `infoOverlay.ts` türetilmiş hücre geometrisini üretir. Render katmanı sim state/hash'ini değiştirmez; sürüm sayaçları aynıyken geometriyi yeniden kurmaz.
- **GERÇEK SONUÇ:** utility-cell sınıflandırma birim testleri 3/3; service E2E 5/5, kaynak yok mesajı ve santral kurulu elektrik görünümü dahil; tam repo doğrulaması §20'de.
- **Açık:** Arazi Değeri görünümü, renk körü palet ölçümü, hizmet kapsama/kirlilik görünümü ve diğer M7 bilgi katmanları.
> Tarihsel kayıt: Arazi Değeri ve elektrik/su işinin güncel durumu bu bölümün ardından yazılan §21'de güncellenmiştir.

## 20. Güncelleme (2026-10-19) — Elektrik/su görünümü tam repo doğrulaması

- **GERÇEK SONUÇ:** typecheck exit 0; birim/entegrasyon **168/168** (22 dosya); E2E **14/14**; lint: **99 modül / 219 bağımlılık, 0 ihlal**; build başarılı (605.55 kB JS / gzip 158.17 kB; 500 kB paket uyarısı); IP_CHECK_OK; `git diff --check` temiz (yalnız Git LF→CRLF uyarıları).
- **Açık:** oyun hâlâ dikey dilim prototipidir. Arazi değeri ve M7'nin diğer info view'ları, M8 dengeleme/perf ölçümü, farklı ağ online deployment ve kalıcı multiplayer durumu tamamlanmamıştır. Bu kayıt §21 ile arazi görünümü açısından güncellenmiştir.
> Tarihsel doğrulama kaydıdır; arazi görünümü için güncel kapsam ve sonuç §21'dedir.

## 21. Güncelleme (2026-10-19) — Arazi değeri ve görünürlük

- Üçüncü M7 info view eklendi: her hücre D-028 formülünden 25–100 tahmini alır ve beş renk bandıyla çizilir; panel açıklama ve legend gösterir.
- Puan: taban 25; komşu yol +20; üretici mevcut ve bağlı elektrik/su başına +15; Manhattan uzaklığı en çok 2 olan farklı kamu hizmeti türü başına +5; tavan 100. Hizmet türleri polis, sağlık, itfaiye, eğitim ve parktır; santral ve pompa puanlanmaz.
- Puan yalnız görseldir; sim state'i, büyüme, ekonomi ve hash'i değiştirmez. Kaynak yokluğu kesinti cezası oluşturmaz.
- Kayıt hash kabulü worker entegrasyon testine eklendi: kaydı gün ortasında alıp SYNC ile yükledikten sonra aynı komut ve tick akışını sürdüren hash, kesintisiz koşudaki hash ile birebir eşit.
- Görsel temel iyileştirildi: gündüz/gece taban dolgu ışığı yükseltildi; arazi renk rampası daha aydınlık ve sıcak hale getirildi. Değişiklik sim verisine etki etmez.
- **GERÇEK SONUÇ:** typecheck exit 0; birim/entegrasyon **176/176** (24 dosya); E2E **15/15** (`--workers=1`); lint **100 modül/223 bağımlılık, 0 ihlal**; build **613.05 kB JS / gzip 160.87 kB** (500 kB uyarısı); IP_CHECK_OK; `git diff --check` yalnız CRLF uyarıları verdi.
- **Açık:** renk körlüğü/kontrast doğrulaması, kalan info view'lar, kayıt migration, çoklu yuva, milestones, citizen log, i18n; M8 dengeleme/perf ve farklı ağ online deployment.

## 22. Güncelleme (2026-10-19) — Prosedürel bina görselleri

- D-029 ile kutu bina yerine özgün düşük poligon cephe/çatı kütleleri, pencere sıraları, ticaret saçağı, sanayi çatısı/bacası, ofis çatı hacmi ve inşaat iskelesi eklendi. Terk edilmiş cepheler daha sönük ton ve pencere rengi taşır.
- Aynı tür/seviye/durum binaları geometri önbelleği üzerinden tek InstancedMesh grubunda çizilir; snapshot sürümü aynıysa render grubu yeniden kurulmaz.
- **ÖLÇÜM — CPU geometri/snapshot yenilemesi (Node 24, yerel geliştirme makinesi):** 256 sentetik bina, 12 stil batch'i; ilk üretim 13.06 ms; geometri önbelleği sıcak yenileme ortalaması 0.44 ms/şehir (10 koşu). Bu, WebGL GPU FPS'si veya D-014 hedef cihaz kanıtı değildir.
- **GERÇEK SONUÇ:** typecheck exit 0; birim/entegrasyon 176/176 (24 dosya); E2E 15/15 seri; lint 100 modül/223 bağımlılık, 0 ihlal; build 613.11 kB JS/gzip 160.88 kB; IP_CHECK_OK.
- **Açık:** hedef cihaz WebGL ölçümü, LOD/atlas/gece emissive; kullanıcı gözlemi ve dar ekran onboarding doğrulaması; 1000 nüfus dengesi ve ücretsiz internet deployment.

## 23. Güncelleme (2026-10-19) — İlk şehir rehberi

- Beş aşamalı isteğe bağlı rehber eklendi: ilk yol, zon, santral, sağlık hizmeti ve şehir durum paneli. İlk dört adım gerçek snapshot verisiyle ilerler; beşinci adım şehir durumu başlığını açınca tamamlanır.
- Her adım kısa kullanım yönergesi ve “Neden?” açıklaması verir. Atla/tamamlandı tercihleri yerel depoda saklanır; depolama kapalıysa rehber oturum boyunca çalışır. UI sim durumuna yazmaz.
- **GERÇEK SONUÇ:** typecheck exit 0; lint 101 modül/225 bağımlılık, 0 ihlal; birim/entegrasyon 176/176 (`--maxWorkers=1`); E2E 16/16 seri; build 616.25 kB JS/gzip 161.98 kB; IP_CHECK_OK; `git diff --check` yalnız CRLF uyarıları verdi. Paralel Vitest bellek taşması verdi; tek işçi koşusu temiz geçti.
- **Açık:** kullanıcı gözlemi ve dar ekran onboarding doğrulaması; hedef cihaz WebGL performansı/LOD/atlas/gece emissive; 1000 nüfus dengesi, kalan info view ve ücretsiz internet deployment.

## 24. Güncelleme (2026-10-19) — Başlangıç kamera kadrajı

- D-030 ile varsayılan orbit mesafesi 60'tan 36 dünya birimine indirildi. Amaç 16×16 haritayı ilk açılışta büyütmek; sim alanı ve deterministik sim değişmedi.
- **GERÇEK SONUÇ:** typecheck exit 0; lint 101 modül/225 bağımlılık, 0 ihlal; birim/entegrasyon 177/177 (`--maxWorkers=1`); E2E 16/16 seri; build 616.25 kB JS/gzip 161.98 kB; IP_CHECK_OK; `git diff --check` yalnız LF→CRLF uyarıları verdi. 500 kB chunk uyarısı sürüyor.
- **Açık:** yeni kadrajın 1280×720/dar ekran ve D-014 hedef cihazında görsel/FPS doğrulaması. 16×16 alan şehir ölçeği için yetersiz; harita büyütmesi M8'de ayrı performans/transport ölçümü gerektirir.

## 25. Güncelleme (2026-10-19) — Gece arazi okunurluğu

- İlk gerçek tarayıcı görüntüsü, yakın kadraja rağmen zeminin gece neredeyse siyah kaldığını gösterdi. D-031 ile gece hemisphere/ambient dolgu yükseltildi; sim saat ve durumuna dokunulmadı.
- Ardından 1900×900 Chromium görüntüsünde PBR yüzeyin hâlâ çok koyu kaldığı görüldü; D-032 ile vertex renkli, eğim gölgeli zemin ve gün ışığına bağlı parlaklık eklendi. Son görüntüde topoğrafya/renk görünür. Yerel HUD ölçümü 60 FPS / 16.67 ms; hedef cihaz sonucu değildir.
- **GERÇEK SONUÇ:** typecheck exit 0; lint 101 modül/225 bağımlılık, 0 ihlal; birim/entegrasyon 179/179 (`--maxWorkers=1`); E2E 16/16 seri; build 616.55 kB JS/gzip 162.11 kB; IP_CHECK_OK; `git diff --check` yalnız LF→CRLF uyarıları verdi. 500 kB chunk uyarısı sürüyor.
- **Açık:** D-014 cihazında FPS/performans, daha geniş harita ve şehir görsel içeriği (yol ağı, yerleşim, araç/yaya, su/bitki), dar ekran kadrajı.

## 26. Güncelleme (2026-10-19) — Arazi renk rampası

- Gece görüntüsünde arazi neredeyse siyah kaldığı için arazi renderı PBR ışık hesabından çıkarıldı; özgün yeşil/toprak vertex rampası, eğim gölgesi ve sim saati parlaklık eğrisiyle çizilir. Yer şekli ve sim değişmez.
- **GERÇEK SONUÇ:** gerçek 1900×900 Chromium görüntüsü gece topoğrafya/renk okunurluğunu gösterdi; tam doğrulama §25'te kayıtlıdır.
- **Açık:** şehir görsel içeriği ve harita ölçeği; D-014 FPS/performans ve dar ekran.

## 27. Güncelleme (2026-10-19) — Geliştirme planı ve test tabanı uyarısı

- `GELISTIRME_PLANI.md` yazıldı: Faz 0 (yeşil taban + depo güvenliği) → Faz 1 (M7 kapanışı) → Faz 2 (M8 ölçümü) → Faz 3 (M9 ücretsiz deploy) → Faz 4 (yayın öncesi).
- **GERÇEK SONUÇ (bu oturum):** typecheck exit 0; lint 101 modül/226 bağımlılık, 0 ihlal; test **165/179 GEÇTİ, 14 BAŞARISIZ** (`--maxWorkers=1`) — §25'teki 179/179 kaydı artık güncel değil. Kök neden zinciri: `MAP_TILES` 16→32 değişikliği DECISIONS'ta kayıtlı **D-033 olmadan** yapılmış (config yorumu D-033'e atıf yapıyor, defterde yok); 13 test bu zincirle tutarlı, `multiplayer` 3. üye testi ayrı kök neden araştırılacak. E2E bu oturumda ÇALIŞTIRILMADI.
- Depo: HEAD `fe0aa7c` (M5); M6–M9 işi ~42 değişik + ~40 yeni dosyada commit edilmedi. Plan Faz 0, karar + yeşil taban + mantıksal commit gruplamasını ilk iş olarak koyar.
- **Plan v0.2 (aynı gün):** sahibin hedef beyanı ("tarayıcı + online + CS2 türünde derinlik; D-003 IP çizgisi korunur") üzerine `GELISTIRME_PLANI.md` Faz 5 (ölçek mimarisi: harita/LOD/atlas/ajanlar/NFR-PERF-002 ölçümü), Faz 6 (sim derinliği: ulaşım, üretim zinciri, politika, kalan view/milestone) ve Faz 7 (online ölçek: kalıcı oda, kimlik, kapasite) ile genişletildi. Faz 0–3 sırası değişmedi.

## 28. Güncelleme (2026-10-19) — Faz 0 kapandı: 32×32 karar işlendi, test tabanı yeşil

- **D-033** `DECISIONS.md`'ye yazıldı (sahibin "32 kalsın" onayı): `MAP_TILES=32` kalıcı; D-021 "Yerine geçti" notuyla güncellendi. 14 testin tek kök nedeni harita boyutu değişikliğiydi; hücre-referanslı fikstürler `cellAt(state, x, y)` ile satır-boyutundan bağımsız hale getirildi, `999` gibi sabit "geçersiz" hücreler `tiles*tiles` ile dinamikleştirildi.
- **Altın-seed kök neden sınaması:** yalnız `MAP_TILES=16`'ya çevrildiğinde eski kilit `d46a3cf640575f65` golden testi 3/3 geçti → hash değişiminin tek kaynağı harita boyutu; yeni kilit `f9c13ee90dc3de77` gerekçesiyle `golden.test.ts` yorumuna ve D-033'e kaydedildi.
- **Paket sınırı düzeltmesi (SECURITY):** kodda `MAX_NETWORK_PACKET_BYTES` 8192 iken belgelerde "4 KiB" yazıyordu. `networkLimits.test.ts` ile 32×32 tam harita `CLEAR_ZONE` paketinin 4096 baytı aşıp 8192'nin altında kaldığı ve `validateCommand`/`parseClientPacket` ile kabul edildiği ölçüldü; INTERFACES/SECURITY/DECISIONS D-025 ifadeleri 8 KiB olarak düzeltildi.
- **GERÇEK SONUÇ (Faz 0 tam zinciri):** typecheck exit 0 · lint exit 0 (101 modül/226 bağımlılık, 0 ihlal) · test **181/181 GEÇTİ** (27 dosya; `--maxWorkers=1`) · build başarılı (616.61 kB JS / gzip 162.12 kB; 500 kB chunk uyarısı sürüyor) · IP_CHECK_OK · E2E **16/16 GEÇTİ (7,5 sn)**.
- **Faz 3 barındırıcı tercihi (sahibin beyanı):** Cloudflare Quick Tunnel — resmî doküman ve blog doğrulaması: ücretsiz, hesap/alan adı gerekmez, `trycloudflare.com` rastgele URL süreç durunca kapanır, `--allowed-mail` ile ücretsiz e-posta davetli erişim. Adaylar: Render free (`render.yaml`) yedeğe alındı. Tünelleme: WS/Origin eşleşmesi, kalıcı URL yokluğu ve süreç yaşama **saha testiyle** doğrulanacak (Faz 3).

## 29. Güncelleme (2026-10-19) — Faz 1 Adım 1: çoklu kayıt yuvası + zarf sürüm matrisi

- `src/app/citySave.ts` → **`src/persistence/citySave.ts`** taşındı (ARCHITECTURE §3/§12'de planlanan katman modülü şimdi oluştu; yerel `AGENTS.md` yazıldı; dep-cruiser 101 modülde 0 ihlal). Yuvalar: `autosave` + `slot-1..3`; DOM select'ten gelen yuva değeri `isSaveSlotId` allowlist'iyle uygulama sınırında doğrulanır (SECURITY §9).
- Zarf `version: 2` + `savedAt` (epoch ms). Okuma `ENVELOPE_MIGRATIONS` matrisinden geçer: v1→v2 (`savedAt: null`), v2 kimlik; v3/v0/kesirli/sayı olmayan sürüm ve `savedAt`'siz v2 reddedilir. Yazma (IndexedDB + dosya) daima v2. **Kapsam notu:** sim state içi `{ schemaVersion, ... }` migrasyon tablosu bu adımda yapılmadı — INTERFACES §7 ve §18'deki bu madde açık kalıyor; zarf sürümü yalnız dış dosya biçimini sürürler.
- Kayıt paneli: yuva seçimi (boş/bozuk/saat/önceki-sürüm etiketli, `listCitySaves`), "Yuvadan yükle" → geçici worker hydrate → otomatik yuvaya yazım → sayfa yenileme (içe aktarma ile aynı kanıtlanmış yol; başarısızlıkta kayda dokunulmaz), "Şimdi kaydet" seçili yuvaya yazar.
- **GERÇEK SONUÇ:** typecheck exit 0 · lint exit 0 (101 modül/226 bağımlılık, 0 ihlal) · test **190/190 GEÇTİ** (27 dosya; `--maxWorkers=1`) · E2E **17/17 GEÇTİ** (yeni yuva turu: ayrı anahtarlar + bükülmüş autosave + yuvadan geri yükleme) · build başarılı (619.49 kB JS / gzip 162.97 kB) · IP_CHECK_OK. Altın-seed hash'i değişmedi (sim'e dokunulmadı).

## 30. Güncelleme (2026-10-19) — Faz 1 Adım 2: info paleti, CVD ve kontrast denetimi (FR-INFO-002)

- **Kapsam düzeltmesi (tek satır):** "hizmet kapsama/kirlilik" view'ları M7 değil — DESIGN_LANGUAGE §6.12 ve D-015 gereği 12 view'lik listenin ilk üçü (elektrik/su/arazi değeri) dikey dilimdedir, gerisi MVP genişlemesi; plan Adım 2'si buna göre palet+kontrast olarak uygulandı ve planda düzeltildi.
- `src/render/infoPalette.ts` eklendi: renkler tek kaynak (legend + overlay paylaşır; iki dosyadaki kopya sabitler kaldırıldı), WCAG kontrast matematiği, Machado (2009/2010) dichromasi matrisleri (şiddet 1.0, doğrusal RGB — sayılar colour-science/colour `machado2010.py` kaynaklı, kod yorumunda künyeli). Legend sınırları (WCAG 1.4.11) eklendi; panel/düğme renkleri paletten türetiliyor.
- **Ölçüm (test yorumlarına işlendi):** metin kontrastı asgari 10,08 (eşik 4,5) · legend ayırt edilebilirliği asgari 3,25 (eşik 3,0; sınır/zemin 9,14) · CVD ikili renkler: asgari RGB mesafesi 85,2 ve tritanopide ΔL 0,085 (kural: ≥40 mesafe VEYA ≥0,05 ΔL) · rampa komşu adım asgari 37,2 (eşik 30) ve üç benzetimde monoton parlaklık.
- **GERÇEK SONUÇ:** typecheck exit 0 · lint exit 0 (102 modül/228 bağımlılık, 0 ihlal) · test **200/200 GEÇTİ** (28 dosya) · E2E **17/17 GEÇTİ** · build başarılı (619.89 kB JS / gzip 163.14 kB) · IP_CHECK_OK. Altın-seed hash'i değişmedi.
- **Açık kalan (Faz 1 Adım 4):** klavye/dar ekran/reduced-motion erişilebilirlik denetimi; kalan dokuz info view D-015 genişlemesi (Faz 6).

## 31. Güncelleme (2026-10-19) — Faz 1 Adım 3+4: gelişim kilometre taşları, vatandaş günlüğü ve erişilebilirlik

- **Çalışma yöntemi notu:** bu adım çifti kullanıcı isteğiyle paralel alt ajanlarla başlandı, sonra "alt ajan bırak" talimatıyla geri kalanı tek oturumda bütünleşik yürütüldü. İki iş akışı paylaşılan `main.ts`'e iki ayrı konu için dokunduğu için (klavye bağlamı ↔ vatandaş paneli montajı) tek mantıksal commit'te toplandı — ayrıştırma, derlenmeyen/başarısız ara commit üretir. Karma-rapor aşağıda.
- **FR-PROG-001:** üç kilometre taşı türetilmiş explain alanı (`sim/milestones.ts`; `CityExplain.milestones`), eşikler config'te (`MILESTONE_POPULATION_TARGET=100` = FR-BLD-001 ölçütü, kapsama ≥ 1/2 = mutluluk `servicesMean`'iyle aynı 5 hizmet ortalaması, bütçe ≥ 3 dönem + net ≥ 0 + kasa ≥ 0). **Non-sticky** seçildi (koşul türevli — yapışkan kilit kanonik sayaç+golden töreni gerektirir ve FR-PROG-002 kapsamına geçer); koşul metni kilitliyken de basılı (SYSTEM_SPEC §13). Şehir paneline Gelişim bölümü eklendi.
- **FR-CIT-002 (C15):** vatandaş günlüğü **kanonik kayda girmez**: `core/program.ts` `(haneId, gün)` seed'li saf işlev (ağırlıklar config parametresi — core leaf), `ui/CitizenPanel.tsx` son 7 günü `snapshot.day`'den yerelde üretir; takip seçimi `localStorage` tercih + hane özeti snapshot'ta türetilmiş `households` alanı. Gerekçe: kanonik journal hem şema töreni hem çok oyunculuda peer'ler arası hash ayrışması riski; P6/D-008 ile birebir. `NETWORK_PROTOCOL_VERSION` ve kayıt zarfı dokunulmadı.
- **NFR-A11Y-001 (Adım 4):** `:focus-visible` odak halkası + reduced-motion sıfırlama (index.html), HUD ipucu `role="status"`, yazma bağlamı yalıtımı (input/select'te kısayol devralınmaz), Space odaklı denetim devralmaz, Tab odak gezinmesi (araç döngüsü korunur); `accessibility.spec.ts` 5 test. Kadraj testi gerçek hata buldu: HUD ~226px sürdüğü için çevrimiçi panelle örtüşüyordu → `top:190→250px`. `zone.spec` sabit Tab×3 varsayımı vatandaş select'inin yazma yalıtımıyla uyumsuzlaşınca hedef-araca kenarlı döngüye bağlandı (ret/kuyruk iddiaları korunur).
- **GERÇEK SONUÇ:** typecheck exit 0 · lint exit 0 (**106 modül/237 bağımlılık**, 0 ihlal) · test **212/212 GEÇTİ** (30 dosya; golden `f9c13ee90dc3de77` aynen) · E2E **25/25 GEÇTİ** (25 = 17 + a11y 5 + gelişim/panel 3) · build başarılı (623.62 kB JS / gzip 164.61 kB; 500 kB chunk uyarısı önceden varolan) · IP_CHECK_OK.
- **Belgeler:** SYSTEM_SPEC §13 (eşikler + non-sticky + program), INTERFACES §3 (M6'dan beri eksik türetilmiş snapshot alanlarıyla birlikte `explain.milestones`/`households` eklendi — tablo debt kapatıldı), REQUIREMENTS (FR-CIT-002/FR-PROG-001/NFR-A11Y-001 notları), DESIGN_LANGUAGE (C11/C15), CHANGELOG, GELISTIRME_PLANI (Adım 3-4 TAMAM).
- **Ölü kod gözlemi (dışı, kayıt için):** `src/ui/ExplainHUD.tsx` main.ts tarafından kullanılmıyor; i18n (Adım 5) dersinde ya da ayrı temizlikte ele alınır.

## 11. Devir notu (bir sonraki ajan için)

Sohbet geçmişine ihtiyaç yoktur. Okuma sırası: proje-yerel `AGENTS.md` (yazılınca) → bu dosya → `DECISIONS.md` + `ARCHITECTURE.md` → ilgili REQUIREMENTS/SYSTEM_SPEC bölümleri. **Hiçbir iddiayı eğitim verisinden doğrulamadan koda girme** ([?]/[T] konvansiyonu). Çalıştırılmamış hiçbir testi "geçti" diye raporlama. Bu dosyayı oturum sonunda güncelle.
