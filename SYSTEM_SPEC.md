# SYSTEM_SPEC.md

Durum: **v0.1** · Sim'in davranış sözleşmesi. Bu belge ajanca yazıldı (sahip yetkisi: `PROJECT_STATE.md` §6.1 varsayımı); sahip orijinal içerik iletirse gözden geçirilip birleştirilir.

**Öncelik kuralı:** sim davranışı ve sayısal değerlerde bu belge geçerlidir (`AGENTS.md` §3, T3 kararı). Buradaki her sayı **varsayılan** değerdir ve `config/` altında yapılandırma nesnesine girer (D-010); eski kayıtlar kendi yapılandırmasıyla yüklenir.

> Tüm metrikler `explain` kaydıyla birlikte gelir (ARCHITECTURE §5 sözleşmesi): değer + faktör listesi + işaret etkisi. UI `Explain` bileşeni bunu gösterir (FR-UI-003).

## §0 Sözdizimi ve kapsam

- "Sim dizini" `src/sim` + `src/core`; sadece sim filesystem `config` değerlerini okur, dış dünyaya erişmez.
- Bu belge MVP kapsamını (D-015: **dikey dilim**) ve ilk genişleme dalgasını (MVP) netleştirir; sonraki fazlar ayrı bölümlerle eklenir.
- Zaman birimleri: `tick` (100 ms oyun-zamanı), `saat`, `gün`, `dönem(ay)`.

## §1 Zaman modeli ve sistem sırası

| Birim | Değer |
|---|---|
| 1 tick | 100 ms oyun-zamanı |
| 1 saat | 37,5 tick (900 tick/gün) |
| 1 gün | 900 tick ≈ 90 sn (1× hızda) |
| 1 dönem(ay) | 12 gün ≈ 18 dk |
| Hızlar | 0×(durdur), 1×, 2×, 3× (SET_SPEED komutu) |

- **Düzeltme kaydı (T8):** önceki doğrulama kaydında "yıl = 12 gün ≈ 18 dk" ibaresi vardı; bu belge takvimi netleştirir: ekonomik/istatistiksel döngü **dönem(ay) = 12 gün**'dür ve 1× hızda 18 dk sürer. Önceki aritmetik (90 sn/gün, 37,5 tick/saat, 15 dk = 10 oyun günü @1×) tümüyle korunur. "Yıl" borç/yasal takvim olarak MVP'de kullanılmaz.
- **Sistem sırası** her tickte sabittir; sıra kayıt hash'ine katılır ve değişmez (S1):

| Sıra | Sistem | Sıklık |
|---|---|---|
| 1 | Komut kuyruğu (tick damgalı, §2.5 doğrulama) | her tick |
| 2 | Zaman/takvim ilerlemesi | her tick |
| 3 | Ulaşım ağı ve akış yeniden hesabı (§4) | değişim bayrağı (dirty) + günlük |
| 4 | Altyapı şedülü (elektrik/su/çöp yayılımı, §8) | günlük |
| 5 | Hizmet dağıtım ve kapasite dengeleme (§7) | günlük |
| 6 | Bina yaşam döngüsü (inşaat/seviye/terk, §6) | günlük |
| 7 | Hane göçü + iş eşleşmesi (§9) | günlük |
| 8 | Talep hesabı (§5) | günlük |
| 9 | Mutluluk ve ölüm dağılımı (§9) | saatlik terimler + günlük toplam |
| 10 | Ekonomi bilançosu (§10) | dönem başı |
| 11 | Olaylar (§11; MVP'de bayrak kapalı) | koşullu |
| 12 | Kayıt noktası (otomatik kayıt, §14) | zamanlamlý |

## §2 Deterministik matematik ve hash

1. **PRNG:** tek küresel durum, xoshiro128** (splitmix64 seed'li); durum sim durumunun bir parçasıdır ve kayda girer (`rngState`).
2. **İzinli işlemler:** hot path'te yalnız `+ - * /`, karşılaştırma ve bitwise işlemler; `Math.sin/sqrt/pow` yok. Gereken eğriler config'teki LUT'lardadır (düşük çözünürlüklü + lineer enterpolasyon).
3. **Yineleme sırası:** koleksiyonlar kimlik artan sıra; harpa dolaşımı satır-major (west→east, north→south караш). Sıra değişikliği hash değişikliğidir (belgelenmesiz yasak).
4. **Hash:** durum hash'i FNV-1a 64, kanonik serileştirme üzerinden türetilmiş önbellekleri hariç tutar. Altın-seed testleri `TESTING.md` §2.
5. **Komut doğrulama:** komutta `{ id, tick, type, payload }`; sim otoriter (D-006). Ana iş parçacığı ön-doğrulaması aynı `core/rules` saf modülünü kullanır (D-013); sim reddiyeni neden alanıyla `explain` olarak döner.
6. **Geride kalma:** sim adım süresi bütçeyi aşarsa oyun hızı düşer; tick atlanmaz (SECURITY §7 eşleştirme).

## §3 Harita ve arazi

- Grid: **4×4 tile**; her tile **8×8 hücre**; toplam **32×32 hücre**; hücre kenarı ~80 m (T8 aritmetiği: kenar 2,56 km).
- Zemin yüksekliği deterministik seed'lenir; su seviyesi sabit (config); eğim her hücre için 8-yönlü türetilir ve hash'e girmez.
- `FR-MAP-001`: seed parametresiyle başlangıç arazisi yeniden üretilebilir; aynı seed → aynı yükseklik matrisi.

## §4 Ulaşım ağı (FR-ROAD)

- Yol tipleri MVP: **Sokak** (yerel erişim), **Cadde** (araç akışı); kapasite/serbestlık config'te. `FR-ROAD-004` (grid/paralel, köprü/tünel) sonraki faz.
- A* ve akış modeli: hücre-graf; kenar maliyeti = uzunluk × yoğunluk gecikme çarpanı; akış her güne bir arzu-matrisi örnekler (abağırga hane sayısıyla oransal).
- Kavşa geçiş cezası config'tedir; yoğunluk aşıldığında hız degrade olur (kavşak ayrı hız床垫).
- Araç görüntüleme kozmetiktir: sim araç dökülür (instanced render snapshot okur; ARCHITECTURE §7).

## §5 Talep (FR-ECO-001; HUD RCI = C2)

Her bölge talebi 0..100 aralığındadır; formül: `D = clamp(Σ w_i · f_i, 0, 100)`; tüm `w_i` config'tedir ve her `f_i` explain kaydında görünür.

- **Konut talebi (R):** `f_job_opening_ratio` (**oransal** — boş iş / toplam iş; mutlak sayı değil, T9), `f_vacancy_rate` (boş konut oranı, negatif), `f_attractiveness` (hizmet erişimi + çevre): pozitif, `f_pollution`: negatif, `f_tax`: negatif.
- **Ticari talep (C):** yerel harcama gücü (nüfus × hane harcama kapasitesi) vs yerel ticari kapasite oranı; ürün erişimi terimi **MVP'de ağırlık 0** (T5 karar; sonraki fazda üretim zinciriyle ağırlık config'e girer: planlanan 2).
- **Sanayi talebi (I):** iş gücü arz/talep oranı + dış satış teklifi; dış pazar talebi MVP'de sabit-sınır (config).
- **Ofis talebi (O):** eğitim erişimi + ticaret hacmi oransal yaklaşımı.
- Büyük şehir testi (T9): 50 bin nüfus sentetik kayıtta talep/mutluluk sapması sınırlı aralık (TESTING §2 kayıtlı).

## §6 Bina/parsel yaşam döngüsü (FR-BLD-001/002)

- **Zonlar (6):** Konut Düşük (RD), Konut Yoğun (RY), Ticari Düşük (CD), Ticari Yoğun (CY), Sanayi (I), Ofis (O) — **M4 UYGULANMIŞ**; her hücre tek zon (kodlama 1..6, INTERFACES §2).
- Yol erişimi: zonlama yalnız yol-cep hücresinde kurulur; erişimsiz hücre inşa isteği üretmez (§15). **M4 uygulama:** politika sim otoritesindedir — yol-cepsiz komut all-or-nothing ret (`no_road_access`); doluluk kapasitesi `LEVEL_CAPACITIES` config'tedir.
- **Günlük büyüme sınırları:** `k = min(5, floor(D/20))`; `D ≤ 20` → büyüme yok (T8 aritmetiği).
- **İnşaat süresi:** 2–5 oyun günü (PRNG'den; config aralığı). Seviye yükseltme aynı aralığı kendi süresi olarak kullanır ve doluluğu korur.
- **Seviye yükselme:** doluluk + talep + hizmet erişimi eşikleri config'te. **M4 uygulama:** `doluluk ≥ kapasite × 4/5` ve `aile talebi ≥ 50`; hizmet erişimi terimi M5'te bağlanır.
- **Terk:** hizmet yoksunluğu, kirlilik eşiği, vergi eşiği, elektrik/su kesintisi süre eşiği (config); terk edilen bina "boş" durumuna düşer, yıkım komutu dışında durağan; yeniden dolum göç işlemiyle olur. **M4 uygulama:** yalnız aile talep çöküşü stres kaynağıdır ve mekanizma kapalı başlar (`ABANDON_DEMAND_FLOOR = 0`; config override bu eşik testte kullanılır).
- **M4 talep köprü:** simülasyondaki talep M6 ekonomisine kadar yapaydır: `SYNTHETIC_DEMAND {R:60, C:40, I:70, O:30}` (config; §5 gerçek formüller devreye girince sabit silinir).

## §7 Hizmetler (FR-SVC-001; M5)

- MVP hizmet tipleri: sağlık, yangın, polis, eğitim, park. Her hizmet: yerleşme maliyeti, bakım gideri, kapasite (kişi/yıl), kapsama yarıçapı — tümü config.
- Kapsama: hücre-graf isokron (yol-ceplerle genişler); erişim yoksa etki yok + problem rozeti (FR-SVC-001 çıkışı).
- Hizmet felaket ölçümü: tanı eşiği aşıldığında rozet kümelenir (TESTING §3).
- **M5 uygulama:** yerleşim `BUILD_SERVICE` tek hücre, kind 1..8 (5 hizmet + santral/pompa/çöp deposu); yol-cepsiz/başka dolgulu hücre `occupied`/`no_road_access` ret (D-023). **Kapsama izokronu kodlandı:** BFS yol-adımı derinliği ≤ `SERVICE_COVER_RADIUS` (polis 3, sağlık 4, yangın 3, eğitim 4, park 2); tohumlar tesisten bitişik yol hücreleri; `while depth < radius`. Kapsama grid'leri türetilmiştir: snapshot'a taşınmaz ve **hash'e girmez** (kanonik forma yalnız `serviceCells`/`serviceBuildings`/`nextServiceId`/`garbageBuffer`/`power`/`water` girdi; INTERFACES §3). Yol-cepsiz tesis işlevsizlik rozetiyle gösterilir (D-024). Hizmet kapsaması henüz seviye/terk eşiklerine **bağlanmadı**: M5'te bağlanan kapı elektrik/sudur (§8); polis/okul vb. etkinin karşılanmamış olma etkisi M6'da bu kapıya bağlanır (FR-SVC-001 kalan dilimi).

## §8 Altyapı (FR-UTIL-001/002; M5)

- **Elektrik:** üretim–iletim–tüketim graf'ı; arz < talep → kalite düşüşü (rastgele değil, ağırlık-sıralı kesinti listesi; determinizm).
- **Su:** pompa kaynak + şebeke iletimi; kapsamsız hücre bulunamazsa §6 terk eşiğine besler.
- **Çöp üretimi:** hücre tipleri başına oran config; toplama kapasitesi hizmet kapasitesidir; birikim başına çevre cezası §5'e yansır.
- Yerel ağlar hash'e girer (türetilmiş), komuta/kayda girmeyen köşe durumları §15.
- **M5 uygulama (D-023):** üretim `POWER_PLANT_CAPACITY=60`/`WATER_PUMP_CAPACITY=60`, yük `ELEC_LOAD {R:1,C:2,I:5,O:3}` / `WATER_LOAD {R:1,C:1,I:4,O:2}`; tüketici listesine girişin şartı **şarjlı yol-komşusu** (iletim aynı yol bileşeni içinde; yolsuz teslimat yok). Arz < talep: ağırlık sırası `OUTAGE_PRIORITY {O:0,I:1,C:2,R:3}`, eşit öncelikte id artan; kesilen hücreler `power`/`water` 0 olarak haritaya işlenir. Üretici yokken şehir kısıtsızdır (yapay talep döneminde hayalet kesinti üretmemek için; M6 gözden geçirir). **Çöp:** üretim `GARBAGE_PER_BUILDING {R:1,C:2,I:6,O:1}`/etkin bina/gün; depo `GARBAGE_DEPOT_CAPACITY=40`; günlük paso = üretim − kapasite, alt sınır 0; tampon `garbageBuffer` kanonik formdadır. Rozet eşiği `GARBAGE_BADGE_THRESHOLD=120` M6'da çevre cezasına bağlanır. **Büyüme kapısı:** `utilityServed` — santral/pompa varken elektrik/su kaydı olmayan bina doluluk (+1) ve seviye-yükselt atlar (terk mekanizması hâlâ kapalı; `ABANDON_DEMAND_FLOOR=0`). Türetilmiş `power`/`water` haritaları snapshot'ta taşınır (hash'e giren kanonik form; her hash/snapshot öncesi tazelenir).

## §9 Haneler, mutluluk, ölüm (FR-CIT-001/003; M6)

- **Hane birincil birimdir** (D-008): SoA diziler; bireysel ajan davranışı yalnız görünür/seçili/takip edilen kişi için üretilir (P6).
- **Günlük program:** `(householdId, gün)` ile seed'lenir; program hane yapı tipini (çalış/okul/ev) config olasılıklarıyla seçer.
- **Mutluluk:** `M = 50 + Σ(pozitif)` — pozitif toplam üst sınır **+38**; negatif toplam alt sınır **−24** → fiilen aralık **[26,88]** (T4 bilinçli karar). Katsayılar config'te; UI "0–100" iddiasında bulunmaz; fiil aralık ve 50 referansı gösterilir.
- **Ölüm:** yaş dağılımı PRNG ile config aralıksında; olayin **gün saati dağılımı** yığılmaz (L6 sağlama: belirli saat bandına toplum birikimi test dışı kalır).
- **Göç:** mutluluk + talep oransal; haneler bölge talebine karşı sayılır (T9 oran kuralı).

## §10 Ekonomi (FR-ECO-002; D-009)

- **Gelir = sektör vergileri:** R/CD/CY/I/O sektör başına vergi oranı (config; UI C8).
- **Gider = hizmet bakımı + kredi faizi.** Sübvansiyon yok; her madde dökümlü açıklanır.
- **Kredi:** anapara + dönemsel faiz (config); borçlanma sınırı config; tahvil sonraki faz.
- **Bütçe aynı dönem başında** hesaplanır; kıvam istisnası: yeni kamu inşaatı başlangıçta tek seferlik maliyet olarak düşer.
- Hız değişikliği harcama yapmaz; tüm ödemeler değişmez tick sırasıyla.

## §11 Olaylar (FR-TIME-003)

- Afet modülü özellik bayrağıyla derlenir; **MVP'de bayrak kapalı**. Bayrak açıldığında olaylar dağıtımlı ve komut replikasyonına dahil değil (sim içi deterministik PRNG); kayıt replay'i olay sonrası durumu aynı üretir.

## §12 Info view veri sözleşmesi (FR-INFO-001/002; M7)

- Her info view alanı hücre-graf alan değeridir; `power`/`water` şu an snapshot'a her zaman girer (M5 sözleşmesi), yalnız seçili görünüm zemine çizilir. Harita geometrisi türetilmiştir, sim/hash dışında kalır. Aktif-alan-only aktarım sonraki optimizasyondur.
- MVP 3 view: Elektrik, Su, Arazi Değeri. Üçü de hücre katmanı ve legend ile uygulanmıştır. Arazi Değeri D-028'deki özgün, yalnızca görsel 25–100 tahminidir; sim ekonomisine, state'e veya hash'e etki etmez. Tam 12 view listesi ilk MVP genişlemesi (D-015; DESIGN_LANGUAGE §6.12).
- Legend zorunludur. Renk körlüğü paleti ve kontrast denetimi **kapatıldı (2026-10-19)**: renkler `render/infoPalette.ts` tek kaynaktır; metin ≥4,5:1, legend sınır zinciri ≥3:1 ve üç dichromasi benzetimi `tests/unit/infoPalette.test.ts` ile ölçülür (DESIGN_LANGUAGE §7).

## §13 Gelişim / milestone (FR-PROG-001/002; M7)

- MVP'de 3 milestone: nüfus eşiği, hizmet kapsaması oranı, bütçe istikrarı (tümü config eşikleri). **Uygulama (2026-10-19):** eşikler `sim-api/config.ts`'te — `MILESTONE_POPULATION_TARGET=100` (FR-BLD-001 ilk-100-nüfus ölçütüyle aynı), `MILESTONE_COVERAGE_NUM/DEN=1/2` (5 hizmetin konut payı ortalaması ≥ %50; mutluluktaki `servicesMean` ile aynı metriği paylaşır), `MILESTONE_BUDGET_MIN_PERIOD=3` + `net ≥ 0` + `kasa ≥ 0`.
- Milestone'lar **türetilmiş** veridir: `sim/milestones.ts` O(1) hesap, `explain.milestones` snapshot alanı; hash'e ve kanonik kayda **girmez**. **Non-sticky** kararı: koşul anlık türevdir — nüfus gerilerse gösterim geri döner; yapışkan kilit istenirse kanonik sayaç gerekir ve o FR-PROG-002 (8 milestone ağacı, MVP genişlemesi) işidir (gold hash/mainline disiplin değişiklik gerektirir).
- Gelişim ağacı MVP'de düz listedir; koşullar `explain` kaydıyla gösterilir ve **kilitli öğenin koşulu her zaman görünür** (şehir paneli Gelişim bölümü, `ui/Explain.tsx`).
- Günlük program (§9 sözleşmesi, FR-CIT-002/Adım 3 uygulaması): `(householdId, gün)` seed'iyle `core/program.ts` saf işlevi çalış/okul/ev seçer; ağırlıklar `DAILY_PROGRAM_WEIGHTS` (`60/20/20`, config) parametre geçilir — core leaf kalır. Yalnız **takip edilen** hane için üretilir (P6); C15 paneli son 7 günü snapshot.day'den yerelde türetir; program **state'e yazılmaz** (D-006), seçim `localStorage` tercihdir (çok oyunculu hash'e giremez).

## §14 Kayıt ve yükleme (FR-SAVE-001/002/003; M7)

- Hedef biçim: `{ schemaVersion, seed, tick, rngState, config, world }` + ikili bloklar; sıkıştırma yerel API `CompressionStream` (bağımlılıksız). **Mevcut prototip:** canonical JSON + `{ format, version, state, savedAt }` dosya zarfı (zarf sürüm 2, okuma matrisi v1→v2) ve IndexedDB çoklu kayıt yuvası (`autosave` + `slot-1..3`; Faz 1 Adım 1).
- Yükleme hedef akışı: boyut sınırı → şema doğrulaması → migrasyon → durum hash kontrolü → worker'a yükleme (SECURITY §2). **Mevcut akış:** dosya önce geçici worker hydrate doğrulamasından geçer, sonra IndexedDB transaction'ıyla değiştirilir; bozuk autosave temizlenip yeni şehir açılır.
- `world`: SoA diziler + kimlik sayaçları; türetilmiş önbellekler ve hash değerleri kayıt **ötipuller**.
- Kayıt boyutu hedefi ≤5 MB @50k; sıkıştırılmış ve açılmış boyut üst sınırları M7'de ölçülür (config).
- **Mevcut:** yeni oyun günü başına otomatik kayıt + elle kaydet/yükle, JSON içe/dışa aktarım ve **çoklu yuva** (`autosave` + `slot-1..3`; Faz 1 Adım 1). Zaman aralığı/periodik save toast'ı ve tam sim state migration (`schemaVersion` tablosu) henüz yok.

## §15 Kritik kenar durumları

Sınuma testi zorunlu; TESTER §2 ile 1:1 eşleşir:

1. **Erişimsiz parsel:** yola değmeyen zon hücresi inşa isteği üretmez; komutla zorlanırsa sim nedenn reddediyor (explain: `no_road_access`).
2. **Kilitli/çift tile inşa:** aynı hücreye çakışan komut → sonra gelen reddi; araç-hücre çatışması tek geçişte çözülür.
3. **Bozuk/aşırı kayıt:** kısaltılmış, alan-aşıkları, `__proto__` anahtarı → güvenle reddedilir; mevcut oyun etkilenmez.
4. **Geride kalan sim:** hız düşer; komut kuyruğu taşar mı → kuyruk kapasitesi config; hostistimi (ses) sessiz konuşma.
5. **Boş PRNG artışıyla ölen seed:** seed restart, tick restart ve komut replay aynı hash üretir (altın-seed).
6. Çapa/ışın'tmama politikası: haarhangi senaryoda sim imanı çökmez; filtr hata açık hata mesajı + durum korunur.

> Bu listenin her maddesi TESTING §2'de eşleşen bir test kümesine bağlanır; test eklenmeden bu bölüm madde kapanamaz.
