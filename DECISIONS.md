# DECISIONS.md

Önemli mimari ve ürün kararları. Önemsiz kararlar buraya yazılmaz.

**Durumlar:** `Kabul` (bağlayıcı) · `Önerildi` (bağlayıcı değil) · `Açık` (henüz karar yok).
Karar değişirse eskisi silinmez; `Yerine geçti: D-xxx` notu eklenir.

**Yetki notu (2026-10-18):** Proje sahibi bu tarihten itibaren projeyi ajan devretti ("şu an proje senin; her adımı düşünerek planla; %100 emin ve kanıtlı olmadan işlem yapma"). Bu yetkiyle aşağıdaki kapalı kararlar kabul edildi; sahibin ilk açık itirazı kararı geri alabilir (geri alınma, sıradaki hafta sonuna dek gerçekleşseydi bile yazılı önceden mevcut plan zarar görmeyecek biçimde revize edilir).

| ID | Durum | Başlık |
|---|---|---|
| D-001 | Kabul | Web'de çalışan, CS2'den ilham alan oyun |
| D-002 | Kabul | "Online" kapsamı: fazlı — a (MVP, sunucusuz) → b (bulut kayıt) → c (çok oyunculu, ayrı değerlendirme) |
| D-003 | Kabul | Özgün kimlik, IP kırmızı çizgileri |
| D-004 | Kabul | TypeScript strict |
| D-005 | Kabul | Simülasyon ayrı Web Worker'da, deterministik sabit adım |
| D-006 | Kabul | Kullanıcı eylemleri komuttur |
| D-007 | Kabul | UI çatısı: Preact + @preact/signals |
| D-008 | Kabul | Hane birincil birim, lazy ajan |
| D-009 | Kabul | Sübvansiyonsuz şeffaf ekonomi |
| D-010 | Kabul | Sayısal ayarlar yapılandırmada |
| D-011 | Kabul | Snapshot aktarımı: Transferable ArrayBuffer başlangıç (ölçümle B'ye geçiş olası) |
| D-012 | Açık | Çalışma adı (M8 öncesi kesinleşmek zorunda) |
| D-013 | Kabul | Ghost doğrulama: ana iş parçacığında salt-okunur + paylaşılan `rules`; sim otoriter |
| D-014 | Kabul | Hedef cihaz ölçüm profili |
| D-015 | Kabul | M / MVP etiket kuralı (dikey dilim vs ilk genişleme dalgası) |
| D-016 | Kabul | Dil kuralı: tanımlayıcı EN, doküman/kullanıcı metni TR, commit TR |
| D-017 | Kabul | Paket yöneticisi: npm (pnpm bu makinede kurulu değil) |
| D-018 | Kabul | Render çatısı: three.js 0.186.x |
| D-019 | Kabul | Zon komut ailesi ve yol-cep politikası simde (M4) |
| D-020 | Kabul | Bina yaşam döngüsü günlük ve yapay talep (M4, M6'da bağlanır) |
| D-021 | Kabul | Harita alanı MAP_TILES=16 kilitli (M4) |
| D-022 | Kabul | Sağ tık semantiği zon aracında hücre silme (M4) |
| D-023 | Kabul | BUILD_SERVICE tek hücreli yerleşim + şebeke kısıt modeli (M5) |
| D-024 | Kabul | Hizmet rozet UX'i ve kapsama overlay'i M5-M6 tarihçesi (M5) |

---

## D-001 — Web'de çalışan, CS2'den ilham alan oyun · Kabul
- **Karar:** Proje tarayıcıda çalışan bir şehir kurma oyunudur; Cities: Skylines II'nin tasarım dilinden ilham alır, birebir kopyası değildir.
- **Gerekçe:** Proje sahibinin talebi + IP riski (D-003).
- **Sonuç:** Tasarım dili analiz edilir ve özgün biçimde yeniden yorumlanır (`DESIGN_LANGUAGE.md`).

## D-002 — "Online" kapsamı · Kabul (fazlı) · **Güncelleme 2026-10-18: faz c kesin hedefe dönüştü**
- **Karar:** Üç fazlı kapsam: **a)** MVP ve dikey dilim: tarayıcıda tek oyunculu, sunucusuz, yerel kayıt (IndexedDB + dosya). **b)** İlk genişleme dalgası: bulut kayıt + paylaşılabilir şehir bağlantısı. **c)** Çok oyunculu: **SAHİBİN ONAYIYLA KESİN HEDEF** (2026-10-18): farklı ağlardan internet üstü arkadaş oyunu, **tamamen ücretsiz bant hedefiyle** (Cloudflare Quick Tunnel / ücretsiz statik host / PeerJS ücretsiz sinyal yolu; ücretli servis varsayılan yol değildir). Sıra: dikey dilim oyun içeriği (yol/zon/hizmet) M3-M5'te büyütülür, çok oyunculu fazı ondan sonra başlar (M6 bandı); LAN'a bağlı kalma yoktur.
- **Gerekçe:** Sahibin hedefi "web'de çalışan online" bir CS2 benzeridir; güvenlik yüzeyinin ve ilk teslim süresinin küçük kalması için sunucusuz başlangıç gerektiği güvenlik analizine uyuyor. Sahibin 2026-10-18 beyanı faz c'yi değerlendirme konusundan kesin karara taşır. Komut modeli (D-006) ve M2 çekirdeği bu yolu destekler; Metropol Online prototipinin kazanım listesi (oda yönetimi, origin doğrulama, oturum tokenları, Quick Tunnel betiği) bu fazda yine yapılacak.
- **Sonuç:** FR-ONL gereksinimi faz b/c etiketiyle tutulur; SECURITY.md çok oyunculu faz başlığı c öncesi güncellenir (origin listesi, hız sınırı, oturum doğrulama).
- **Yetki kaydı:** Sahip yetkisiyle kabul, 2026-10-18; güncelleme sahibin açık deklarasyonuyla, 2026-10-18.

## D-003 — Özgün kimlik ve IP kırmızı çizgileri · Kabul
- **Karar:** CS2'ye ait ad, logo, ikon, görsel, ses, müzik, metin, model ve kod kullanılmaz; tüm içerik özgün veya lisanslıdır. Bu kural `AGENTS.md` §2'de değiştirilemezdir.
- **Gerekçe:** Hukuki risk; web'de yayın herkese açıktır. Yayın öncesi hukuk danışmanlığı alınmalıdır (hukuki tavsiye değildir).
- **Sonuç:** Ayrıntı `DESIGN_LANGUAGE.md` §11–§12; lisans defteri M0'da oluşturulur.

## D-004 — TypeScript strict · Kabul
- **Karar:** Tüm kod TypeScript `strict`.
- **Gerekçe:** `REQUIREMENTS.md` §3 kısıtı; AI ajanlarının hata yakalaması için tip güvenliği.

## D-005 — Sim ayrı Web Worker'da, deterministik sabit adım · Kabul
- **Karar:** Sim bir Web Worker'da, 100 ms sim-zamanlı sabit adımla çalışır; seed'li PRNG; kararlı yineleme sırası.
- **Gerekçe:** NFR-PERF-002 (ana iş parçacığı ≤1 ms/kare), NFR-DET-001, kayıt/test kolaylığı.
- **Alternatifler:** ana iş parçacığında sim (bütçeyi aşar); değişken adım (determinizmi bozar).
- **Sonuç:** Snapshot tabanlı veri akışı gerekir (`ARCHITECTURE.md` §4).
- **Yetki kaydı:** Öneri durumu, M0/M1'de kodlanacak ve ölçülecek; ölçüm ters gösterirse karar belgelenerek değişir, 2026-10-18.

## D-006 — Kullanıcı eylemleri komuttur · Kabul
- **Karar:** Dünya durumu yalnız sim içinde, serileştirilebilir komutlarla değiştirilebilir.
- **Gerekçe:** Geri al/yinele, tekrar oynatma, test ve (gelecekte) çok oyunculu için temel.
- **Sonuç:** UI yalnız komut üretir; sim doğrular.
- **Yetki kaydı:** Öneri durumu — komut modeli iskeletle birlikte yazılacak (M1), 2026-10-18.

## D-007 — UI çatısı · Kabul
- **Karar:** DOM/CSS + **Preact + @preact/signals**.
- **Gerekçe:** Çekirdek ~4 KB (ilk yükleme ≤15 MB bütçesinde ihmal edilebilir); bileşen düzeni React-modeli olduğundan AI ajanları için en iyi bilinen kalıp; `signals` ile yalnız değişen DOM düğümleri güncellenir — UI ≤2 ms/kare bütçesi bu mimariyle gerçekçi. Solid/Svelte daha küçük DOM diff'leri sunsa da ekosistem/AI benzerliği dar; vanilla boilerplate'i düzeni bozar.
- **Kriter (orijinal):** paket boyutu, UI ≤2 ms/kare, AI ajanlarının aşinalığı — üçü de bu seçimle sağlanıyor.
- **Yetki kaydı:** Sahip yetkisiyle kabul, 2026-10-18.

## D-008 — Hane birincil birim, lazy ajan · Kabul
- **Karar:** Nüfus haneler olarak tutulur; ayrıntılı bireysel davranış yalnız görünür/seçili/takip edilen kişiler için üretilir.
- **Gerekçe:** P1 + P6; 50 bin nüfusta sim bütçesi.
- **Sonuç:** Günlük program `(haneKimliği, gün)` ile seed'lenir (`SYSTEM_SPEC.md` §9).
- **Yetki kaydı:** Öneri durumu — M6'da uygulanır; ölçüm ters gösterirse karar belgelenerek değişir, 2026-10-18.

## D-009 — Sübvansiyonsuz şeffaf ekonomi · Kabul
- **Karar:** MVP'de gelir = sektör vergileri; gider = hizmet bakımı + kredi faizi; sübvansiyon yok; kalem kalem döküm.
- **Gerekçe:** Öğrenilen ders L7; basit ve açıklanabilir.
- **Yetki kaydı:** Öneri durumu — M6'da uygulanır, 2026-10-18.

## D-010 — Sayısal ayarlar yapılandırmada · Kabul
- **Karar:** Süreler, kapasiteler, ağırlıklar ve maliyetler kodda sabit değil, yapılandırmadadır ve kayda girer.
- **Gerekçe:** Oyun dengesi iteratif ayarlanır; eski kayıtlar kendi yapılandırmasıyla yüklenebilir.
- **Yetki kaydı:** Öneri durumu — M1'de yapılandırma iskeletiyle başlar, 2026-10-18.

## D-011 — Snapshot aktarım yöntemi · Kabul (koşullu)
- **Karar:** M1'den itibaren **A: Transferable ArrayBuffer + çift/üçlü tampon**. B'ye (SharedArrayBuffer) geçiş ölçütü: sentetik 50 bin nüfus snapshot'ının ana iş parçacığı maliyeti ölçümde >%20 kare bütçeyi (ARCHITECTURE §10) aşırsa, SimClient arkasında API koruyarak yeniden değerlendirilir.
- **Gerekçe:** A, COOP/COEP başlığı ve hosting kısıtı gerektirmez; maliyetin ölçülebilir kalması `TESTING.md` §7'ye uyar. B'ye geçiş, SimClient örtüsüyle tek alan değişikliğidir (ARCHITECTURE §13.2).
- **Yetki kaydı:** Sahip yetkisiyle kabul, 2026-10-18.

## D-012 — Çalışma adı · Açık (son tarih eklendi)
- **Durum:** "Metropolis Web" yalnızca çalışma adıdır. Nihai ad CS2/Paradox markalarından ayrışmalı ve ticari marka çakışması için kontrol edilmelidir.
- **Son tarih:** M8 çıkışına dek en az üç aday ad + contradiction kontrolü listesi hazır olacak; seçim sahibin kalıcı kararına bırakılır.

## D-013 — Ghost önizleme doğrulaması · Kabul
- **Karar:** (a) ana iş parçacığında salt-okunur doğrulayıcılar (anlık geri bildirim), doğrulama kuralları `core` düzeyinde paylaşılan saf `rules` modülünde; **nihai doğrulama her zaman sim'de**; sonuç çelişirse sim kazanır.
- **Gerekçe:** FR-ROAD-001 anlık geri bildirim şartını ancak (a) karşılar; çift kod yolu riski, kuralların tek modülde toplanmasıyla hafifler (ARCHITECTURE §6).
- **Yetki kaydı:** Sahip yetkisiyle kabul, 2026-10-18.

## D-014 — Hedef cihaz ölçüm profili · Kabul (yeni)
- **Karar:** "Orta seviye dizüstü" somutlaştırıldı: 4 fiziksel çekirdekli U-serisi CPU (~2.4–3.5 GHz), dahili GPU (Intel UHD/Xe sınıfı veya AMD Vega 7), 8 GB RAM, 1920×1080 (asgari 1366×768), Windows 11 + Chrome/Edge/Firefox son 2 sürüm. Performans ölçümleri (`TESTING.md` §7) bu profilde yorumlanır; ölçüm geliştirme makinesinde koşar, eșiğin güvenirliliği M2'de ilk gerçek ölçümle gözden geçirilir.
- **Gerekçe:** TESTING.md §7 ölçüm koşulları tanımsız kalamaz ("ölçülmemiş bütçe karşılandı sayılmaz"); prof Windows dizüstü kullanıcılarında en yaygın dizüstü sınıfına karşılık gelir.
- **Yetki kaydı:** PROJECT_STATE açık soru 5'in kapatılması; 2026-10-18.

## D-015 — M / MVP etiket kuralı · Kabul (yeni)
- **Karar:** **M = dikey dilim** (M1–M8 çıkış ölçütleri, ileriye doğru her repo durum testleriyle koşulacak Wayform "dikey dilim" aynıdır). **MVP = dikey dilim + ilk genişleme dalgası** (kalan info view'ların 12'si ve 3 politika bu genişlemeye aittir — DESIGN_LANGUAGE §6.8/§6.12 etiketleri bu kurala göre düzeltilir; ŞARTNAME dosyaları geldiğinde REQUIREMENTS içinliştirilecek).
- **Gerekçe:** PROJECT_STATE §5-T1 bulgusu: iki etiket aynı şeyi adlandırmaya çalıştı; gerçekçi ölçütü korumak için ayrım gerekti.
- **Sonuç:** ROADMAP M8 "çıkış" satırı dikey dilim ölçütü olarak kalır; DESIGN_LANGUAGE/REQUIREMENTS dosyaları ulaştığında tablolar bu kurala göre etiketleştirilir.
- **Yetki kaydı:** PROJECT_STATE açık soru 4'ün kapatılması; 2026-10-18.

## D-016 — Dil kuralı · Kabul (yeni)
- **Karar:** Kod tanımlayıcıları (değişken/fonksiyon/dosya/sınıf) İngilizce; dokümanlar ve kullanıcıya dönük metinler Türkçe (i18n'de TR birincil, EN eş); commit mesajları Türkçe (`type: açıklama` ön eki saklı).
- **Gerekçe:** PROJECT_STATE açık soru 6; AI ajanlarının ve uluslararası ekosistemin tanımlayıcıları İngilizce okurken sahibin doküman dili Türkçe.
- **Yetki kaydı:** Sahip yetkisiyle kabul, 2026-10-18.

## D-017 — Paket yöneticisi · Kabul (yeni)
- **Karar:** npm (11.17) kullanılır; pnpm kullanılmaz. Kilit dosyası (`package-lock.json`) depoda.
- **Gerekçe:** M0 doğrulamasında pnpm bu makinede bulunamadı (GERÇEK SONUÇ: `Get-Command pnpm` boş; Node v24.19 + npm 11.17 mevcut); yorum olmadan ek küresel araç kurulumu yerine mevcut araç seçildi. AGENTS §9 komut tablosu ve ROADMAP M0 buna göre çalışır (`npm ci`).
- **Yetki kaydı:** Ortam kanıtına dayacente teknik karar; 2026-10-18.

## D-018 — Render çatısı three.js · Kabul (yeni)
- **Karar:** 3D çatısı **three.js 0.186.x (npm, MIT)** — `three` çalışma-zamanı dep+ `@types/three` devDep. Alternatifler: saf WebGL (maliyet örneksiz; geliştirici süresi), Babylon (daha büyük paket, TS doğal ama ekosistem küçük). three.js seçildi.
- **Gerekçe:** ARCHITECTURE §7 render planı three.js merkezli yazılmıştı; DESIGN_LANGUAGE kalite stratejisi (ACESFilmic, gölge zinciri, vertex color + atlas) three.js donmanın kendisi öne çıkarılabilir. M2 çıkışı (4×4 harita + orbit kamera) M3 yolları zorunluwić örnek tabana bağlandı. Lisans MIT (GERÇEK SONUÇ: `npm view three license` → MIT, 2026-10-18).
- **Yetki kaydı:** Sahip yetkisiyle konu dışı (A seçeneği onayı, 2026-10-18 "A seçeneğini seçiyorum başla"); lisans defteri girişi önce yapıldı.

## D-019 — Zon komut ailesi ve yol-cep politikası simde · Kabul (M4)
- **Karar:** `ZONE{cells, kind 1..6}` / `CLEAR_ZONE` / `BULLDOZE` (satır-majör hücre kümesi); **all-or-nothing**: tüm hücreler yol-cepli değilse komut komple ret (`no_road_access`), bina taşıyan hücreye farklı tür zonsa `occupied`. Yol-cep testi **sim otoritesi** içinde (applyCommands politika katmanı); ana iş parçığı önizlemede aynı kuralı paylaşımlı `cellsRoadFronted` ile tahmin eder (D-013, app snapshot yollarıyla çalışır). Aynı tür yeniden boyama sessiz no-op; BULLDOZE bina+zon'u birlikte kaldırır, yola dokunmaz; CLEAR_ZONE binalı hücrede ret.
- **Gerekçe:** SYSTEM_SPEC §6 zon kuralı; hayalet ret (öngörülen kabul ama sim ret) M3'te istenmeyen sapma üretir — politika sim otoritesinde kalınca e2e `ret: no_road_access` akışı tek kaynaktan gelir. launch alternatifi (önizleme testini app'te otorite yapmak) çift gerçeklik yaratırdı. Sınırlar: `MAX_ZONE_CELLS=2048`, `CommandBounds{cellCount,maxRoadCells,maxZoneCells}` ayrıştırıldı.
- **Kanıt:** growth.test.ts 12/12 (no_road_access, occupied, no-op boyama, BULLDOZE, round-trip); e2e zone.spec yol-cepsiz ret + yol-cepli kabul (5/5).

## D-020 — Bina yaşam döngüsü günlük ve yapay talep · Kabul (M4, M6'da bağlanır)
- **Karar:** Günlük tek döngü: tamamla → seviye-yükselt-başlat → terk → inşa-başlat → doluluk. `k=min(5, floor(D/20))` inşaat kotası (D≤20 yok), aile sırası R,C,I,O, adaylar satır-majör; inşaat süresi 2..5 gün (PRNG int çekilişi span 4, +2); doluluk +1 hane/gün talep eşiği üstünde; seviye yükseltme koşulu **doluluk ≥ kapasitenin 4/5'i ve aile talebi ≥ 50** → seviye +1, durum tekrar inşaata döner (süre 2..5 gün), doluluk korunur; **terk mekanizması kodlu ama M4'te kapalı** (`ABANDON_DEMAND_FLOOR=0`, config override testleri başlatır: stres gün sayacı > eşik ve ABANDON_DAYS_THRESHOLD). Talep M4'te yapay: `SYNTHETIC_DEMAND {R:60,C:40,I:70,O:30}` — ekonomi M6'da gerçek formüle bağlanınca bu sabit silinir.
- **Gerekçe:** D-008 hane birincil birim; doluluk hane sayısı `occupancy` alanında taşınır (demet `[id,cell,kind,level,state,occupancy,readyDay,stressDays]`); canlı şehir görüntüsü M4 demosuna gerekli, gerçek ekonomi M6 öncesi kilit değil. Terkin kapalı başlaması afaki kayıpları önler; mekanizma testle kanıtlandı (override).
- **Kanıt:** growth.test.ts: inşaat-gün sınır, terk-override, seviye yükseltme, doluluk, determinizm (altın `207867983b7eb2f7` ikinci koşuda birebir).

## D-021 — HARİTA alanı MAP_TILES=16 M4'te kilitli · Kabul (M4)
- **Karar:** `MAP_TILES = 16` (256 hücre) render + sim + app tüm katmanda değişmez olarak kilitli; büyüme M8'de ayrı karar konusu.
- **Gerekçe:** D-014 hedef cihaz (4 çekirdek U-serisi, iGPU) performans bütçesi: zon katmanı + bina mesh dağıtımı kanıt ölçek 16×16'da alındı; 32×32 örnekleme başlangıç FPS kanıtı olmadan genişletilmez.
- **Kanıt:** M4 build gzip 150,15 kB; browser kanıtı tick 10k @ hız ×3, konsol 0 hata.

## D-022 — Sağ tık semantiği zon aracında hücre silme · Kabul (M4)
- **Karar:** Zon/yıkım aracı aktifken sağ tık **hareketsizse** tek hücre `CLEAR_ZONE` komutu götürür; sağ sürükleme kamera döndürme olarak kalır. `contextmenu` her koşulda önlenir.
- **Gerekçe:** FR-ZONE-001 hızlı düzeltme; iki modun ayırt edici sinyali pointer hareket mesafesi (eşik ~6 px). Yol aracında sağ tık tamamı döndürmedir (M3 davranışı korunur).
- **Kanıt:** browser sentetik contextmenu akışı: ret olmayan hücrede ipucu "sağ tık: zon silme 1 hücre".

## D-023 — BUILD_SERVICE tek hücreli yerleşim + şebeke kısıt modeli · Kabul (M5)
- **Karar:** `BUILD_SERVICE { cells: [cell], kind: 1..8 }` — 1 polis, 2 sağlık, 3 yangın, 4 eğitim, 5 park, 6 elektrik santralı, 7 su pompası, 8 çöp deposu. Yerleşim tek hücrelidir (validateCommand: `bad_payload` `hizmet yerleşimi tek hücre gerektirir: N`). applyCommands öncü politikası: hücre yol/zon/bina/hizmet taşıyorsa komut kuyruğa girmez (`occupied`), yol-cep yoksa `no_road_access`; adım başında otoriter yeniden doğrulama korunur. `BULLDOZE` hizmet tesisini birlikte kaldırır (`SERVICE_REMOVED`). **Şebeke (§8):** türetici yokken şehir kısıtsızdır (büyüme kapısı çarpanı 1); tüketici ağa katılır yalnız **şarjlı yol-komşusuysa** — iletim aynı yol bileşeni içinde taşınır; arz < talep iken ağırlık-sıralı kesinti sırası `OUTAGE_PRIORITY {O:0, I:1, C:2, R:3}`, eşit öncelikte id artan; kesinti hücreye işlenir (`power`/`water` 0). **Çöp:** günlük üretim `GARBAGE_PER_BUILDING {R:1, C:2, I:6, O:1}`, toplama kapasitesi `GARBAGE_DEPOT_CAPACITY=40 × depo sayısı`; tampon `garbageBuffer`, alt sınır 0. **Büyüme kapısı:** `utilityServed` (santral/pompa varken power/water kaydı şarttır) olmadan doluluk ve seviye yükseltme atlanır. **Kapsama izokronu (kind 1..5):** BFS yol-adımı derinliği ≤ `SERVICE_COVER_RADIUS`; tohumlar tesisten bitişik yol hücreleridir (derinlik 1), döngü `while depth < radius` kadardır. Kapsama grid'leri türetilmiştir ve **hash'e girmez**; kanonik forma girenler `serviceCells`, `serviceBuildings`, `nextServiceId`, `garbageBuffer`, `power`, `water`'dır (`power`/`water` türetilmiş ama hash öncesi `refreshInfrastructure` tazeler). Snapshot transfer listesi 3→6 aktarıma çıkar (`serviceCells`, `power`, `water`).
- **Gerekçe:** SYSTEM_SPEC §7/§8 dilimi ("erişim yoksa etki yok"; "arz < talep → ağırlık-sıralı kesinti"). Tek hücre seçimi: MVP diliminde 1×1 tesis; çok hücreli tesis/tesis boyutu M6 üretim zinciri kararına bırakıldı — tek hücre şemayı küçük ve ret metinlerini öngörülebilir tuttu. "Türetici yokken kısıt yok" yapay talep dönemi için gereklidir: santral olmadan büyüyen şehirde hayalet kesinti üretmez; serbestlik M6 gerçek ekonomisinde gözden geçirilir.
- **Kanıt:** infrastructure.test.ts 13/13 (öncü ret, occupied, izokron derinlik, kesinti sırası, çöp pasoğu, büyüme kapısı, yıkım sonrası yeniden kurulum), rules.test'te BUILD_SERVICE şekil senaryoları (tek hücre/kind aralık/harita sınırı), golden `0dc32e7aeb4d7bca` iki bağımsız koşu birebir, e2e service.spec 3 senaryo — `npm run e2e` 8/8 GEÇTİ.
- **Yetki kaydı:** Sahip yetki verdi (2026-10-18, DECISIONS başındaki not); açık itiraz kararı geri alır.

## D-024 — Hizmet/altyapı rozet UX'i ve kapsama overlay'i · Kabul (M5; overlay M7'ye ertelendi)
- **Karar:** M5 problem görselleştirme üçlüsü: (a) yol-cepsiz hizmet tesisine kırmızı rozet (`0xe4544a`) — tesis işlevsizdir; (b) santral varken elektriksiz etkin binaya sarı rozet (`0xffd54a`), pompa varken susuz binaya mavi rozet (`0x59b7ff`), ikisi birlikte olduğunda üst üste; (c) HUD `altyapı` çip satırı: `altyapı: santral N · pompa N · karanlık N · susuz N · çöp N` (sayısal metin, emoji yok — DESIGN_LANGUAGE). Elektrik/su ısı haritası overlay'leri bilgi katmanı işidir (SYSTEM_SPEC §12, FR-INFO "yalnız aktif view") → **M7 info view diliminde bağlanır**; M5 yalnız işaretçi rozetlerini üretir (`src/render/services.ts`; serviceVersion/buildingsVersion kapılı rebuild, geometri dispose disiplini korunur).
- **Gerekçe:** M5 çıkış ölçütü "yetersiz altyapıda bina etkilenir + ikon" bireysel rozetle karşılanır; overlay ise tüm haritaya yayılan renk analizidir ve FR-INFO-001 sözleşmesini gerektirir — M7'de tek yerden bağlamak iki kanal yerine tek kanal üretir.
- **Kanıt:** e2e service.spec çip satırı açılışı ve santral kurulduktan sonra çipte `santral 1` görünmesi; rozet mantığının işlevsel karşılığı infrastructure.test kapsama doğrulamalarıyla (`isCellCovered=false`) kanıtlı; görsel rozet birim testi yazılmadı (render katmanı görsel kanıtı e2e + tarayıcı akışına bırakıldı).
- **Yetki kaydı:** Sahip yetki verdi (2026-10-18, DECISIONS başındaki not); açık itiraz kararı geri alır.
