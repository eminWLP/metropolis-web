# PROJECT_STATE.md

Son güncelleme: 2026-10-18 · Proje: *Metropolis Web (çalışma adı)* · **Belgeler diskte (v0.6); kod: M0 + M1 + M2 + M3 (+M3.1) + M4 + M5 canlı.**

## 1. Şu an neredeyiz?

| | |
|---|---|
| Faz | Belge seti tamam · Mimari onaylı · **M0-M5 KAPANDI (M5: hizmet/altyapı teslimi + şebeke + rozet, 2026-10-18)** |
| Sonraki kilometre taşı | **M6 — Haneler, ekonomi, talep ve "neden"** (`ROADMAP.md`); eşikler: gerçek talep, mutluluk, bütçe; ayrıca FR-SVC kalan dilimi (hizmet kapsaması eşik bağlantısı) |
| Çalışan bir şey var mı? | **Evet:** canlı deterministik sim + yol + zon/bina yaşam döngüsü + **hizmet/altyapı yerleşimi (18 araç), şebeke kesinti modeli, çöp pasoğu, kapsama izokronu, rozet + altyapı çip satırı**; dev HUD (Preact); test hattı yeşil (**127 test**) + e2e 8 senaryo |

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
| 1 | "Online" fazlı: MVP sunucusuz tek oyunculu; bulut kayıt ilk genişleme dalgası (M9+); çok oyunculu ayrı mimari değerlendirme ile | D-002 |
| 2 | UI çatısı: Preact + @preact/signals | D-007 |
| 3 | Sim↔render aktarımı: Transferable ArrayBuffer (A); ölçüm eski olursa B'ye geçiş SimClient arkasında | D-011 |
| 4 | Ghost doğrulama ana iş parçacığında; paylaşılan saf `rules` modülü `core`'da; nihai doğrulama sim'de | D-013 |
| 5 | Hedef cihaz profili: 4 çekirdek U-serisi CPU, dahili GPU, 8 GB RAM, 1920×1080, Chrome/Edge/Firefox son 2 sürüm | D-014 |
| 6 | M = dikey dilim; MVP = dikey dilim + ilk genişleme dalgası | D-015 |
| 7 | Dil kuralı: kod tanımlayıcıları İngilizce; doküman ve kullanıcı metinleri Türkçe; commit mesajı Türkçe | D-016 |
| 8 | Paket yöneticisi: npm (pnpm bu makinede kurulu değil; ortam kanıtı) | D-017 |
| 9 | Çok oyunculu faz c **kesin hedef** (sahip beyanı, 2026-10-18): farklı ağlardan internet üstü oyun, tamamen ücretsiz bant; sıra: dikey dilim oyun içeriğinden (M3-M5) sonra, M6 bandında başlar | D-002 güncelleme |

## 6. Açık sorular

1. **Eksik 6 belge — varsayılan (yetki devriyle):** ajan sıfırdan yazar. CS2'ye atıf yapan her iddia yazılmadan önce ajanın kendi taramasıyla doğrulanır. Sahip önceki oturumun orijinal içeriklerini vekili isterse o metinler geçerli olur ve ajanın taslağına karşı gözden geçirilir. Bu varsayım uygulama sırasında tek satırla anons edilir, sordurup bloke edilmez.
2. **Nihai ad (D-012):** M8 çıkışına dek en az 3 aday ad + ticari marka çakışma taraması; sahibin nihai kararı.
3. **Yayın/hukuk:** M8 sonrası (D-003); kapsam için ROADMAP "Yayın öncesi".
4. **[?] işaretli CS2 öğeleri:** eksik belgelerle birlikte; ajan kendi taramasıyla da çözülebilir (taklit zorunlu değil).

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
- 2026-10-18 (devam): **M4 — Zon ve bina yaşam döngüsü kapandı** (kanıt: `CHANGELOG.md` [M4.0], `ROADMAP.md` M4 bloğu; kararlar `DECISIONS.md` D-019..D-022): ZONE/CLEAR_ZONE/BULLDOZE komutları (all-or-nothing yol-cep politikası simde, `no_road_access`/`occupied`), bina demet şeması + kanonik anahtar sırası büyümesi (altın yeniden kilitlendi `207867983b7eb2f7`, iki bağımsız koşu birebir), günlük büyüme motoru `src/sim/growth.ts` (kota k, inşaat 2..5 gün, doluluk, seviye 4/5+≥50, terk kapalı; yapay talep `SYNTHETIC_DEMAND`), zon/bina görsel katmanları (`src/render/zones.ts` + `buildings.ts`), 10 araç Tab döngüsü + marquee + sağ tık hücre silme (`src/app/toolState.ts` + `zoneTool.ts` + `pointerTools.ts` + `snapshotViews.ts`), ret ipucu dürüstlüğü (`ret: no_road_access` HUD'a yansır); test sayısı 98 → **110 (hepsi GEÇTİ)**; e2e 3 → **5 senaryo (5/5 GEÇTİ)**; build gzip 148,19 → 150,15 kB; tarayıcı kanıtı: zon marquee jesti + hız ×3'te yerleşen bina kutuları (tick 10487 · gün 12); süreç PID ile durduruldu, port serbest.
- Önceki oturumlar: tasarım dili analizi ve belge taslakları (içeriği bu makineye iletildi — kayıp; §6.1'deki varsayım devreye girecek).

## 9. Bilinen sorunlar

- 6 belge yok (§6.1) — ARCHITECTURE/TESTING/SECURITY bu dosyalara `FR-*`, `C1–C18`, `§*` referansları verir; bu referanslar o dosyalar yazılana dek **bekleyen sözleşmedir**.
- Doğrulanmamış CS2 iddiaları (§3).

## 10. Sonraki adımlar (sırayla)

1. ~~Kalan 4 belge~~ → **tamamlandı** (2026-10-18; 15 belge/konfig dosyası diskte).
2. ~~M0 iskele~~ → **KAPANDI** (kanıt: `CHANGELOG.md` [M0.0] ve `ROADMAP.md` M0 bloğu). Başlangıç commit'i sahibin onayıyla yapılır.
3. ~~M1 sim çekirdeği~~ → **KAPANDI** (kanıt: `CHANGELOG.md` [M1.0], `ROADMAP.md` M1 bloğu).
4. ~~M2 render temeli ve kamera~~ → **KAPANDI** (kanıt: `CHANGELOG.md` [M2.0], `ROADMAP.md` M2 bloğu; A seçeneği onaylı, 2026-10-18).
5. ~~M3 — Yol ağı~~ → **KAPANDI (tam kapanış 2026-10-18)**: sim + görsel katman `CHANGELOG.md` [M3.0]; Preact HUD göçü [M3.1]. Milestone kilitleri FR-PROG-002 (M7); imleç-bitişik tooltip M4'te (FR-UI-001 kapanışı). Ağırlıklı A* ve gerçek işe gidiş akışı M6'da.
6. ~~Playwright tarayıcı kurulumu + ilk E2E~~ → **KAPANDI (2026-10-18)**: chromium 156 ikilileri indildi; `tests/e2e/road.spec.ts` 3 senaryo (sahne/HUD, fareyle yol çizimi, B tuşu) **3/3 GEÇTİ**; config'e `webServer` eklendi (otomatik dev sunucusu, reuse 5173). Hedef cihaz (D-014) ölçümü bu makineden bağımsız kalır (izlemede).
7. ~~Başlangıç commit'i~~ → **KAPANDI (2026-10-18, sahibin "yokken her şeyi yap" yetkisiyle):** `6cf4deb` root-commit (65 dosya; yerel, push yok). Sonraki commit'ler de aynı yetkiyle yerel tutulur.
8. ~~M4 — Zon ve bina yaşam döngüsü~~ → **KAPANDI (2026-10-18)** (kanıt: `CHANGELOG.md` [M4.0], `ROADMAP.md` M4 bloğu). Hizmet erişimi eşik bağlantısı M5; gerçek talep M6; harita büyütme M8.

## 11. Devir notu (bir sonraki ajan için)

Sohbet geçmişine ihtiyaç yoktur. Okuma sırası: proje-yerel `AGENTS.md` (yazılınca) → bu dosya → `DECISIONS.md` + `ARCHITECTURE.md` → ilgili REQUIREMENTS/SYSTEM_SPEC bölümleri. **Hiçbir iddiayı eğitim verisinden doğrulamadan koda girme** ([?]/[T] konvansiyonu). Çalıştırılmamış hiçbir testi "geçti" diye raporlama. Bu dosyayı oturum sonunda güncelle.
