# CHANGELOG.md

Biçim: Keep a Changelog tarzı; tarihler yereldir. Sürüm etiketleri ROADMAP kilometre taşlarına bağdır.

## [M7 gelişim kilometre taşları, vatandaş günlüğü ve erişilebilirlik] — 2026-10-19

### Eklendi
- **FR-PROG-001:** `src/sim/milestones.ts` — üç kilometre taşı O(1) türetilmiş hesap (nüfus ≥ 100, 5 hizmet ortalama kapsaması ≥ 1/2, bütçe ≥ 3 dönem + net ≥ 0 + kasa ≥ 0); eşikler `sim-api/config.ts` (`MILESTONE_*`), `CityExplain.milestones` + `MilestoneExplain` tipleri. Koşul metni kilitliyken de görünür; **non-sticky** (yapışkan kilit FR-PROG-002 kapsamında), hash'e girmez.
- **FR-CIT-002 (C15):** `src/core/program.ts` — `(haneId, gün)` seed'li deterministik çalış/okul/ev işlevi (`state.rng` izole akış, ağırlıklar parametre: `DAILY_PROGRAM_WEIGHTS` 60/20/20); `src/ui/CitizenPanel.tsx` (+ css) — takip edilen hane kimlik satırı, günün programı, son 7 gün kaydı, program olasılıkları; boş durum `aria-live="polite"`; seçim `localStorage` (`metropolis.citizen.tracked.v1`, girdi allowlist) — kanonik kayda girmez (çok oyunculu hash riski sıfır).
- Snapshot'a türetilmiş `explain.milestones` ve `households` özeti (`HouseholdSummary`); worker→main structured clone'da protokolsüz taşınır (`NETWORK_PROTOCOL_VERSION` değişmez).
- Şehir paneline Gelişim bölümü: her summary satırında etiket + ulaşıldı/işareti + ilerleme yüzdesi + koşul (kilitliyken de); faktör satırları `factorLine` paylaşımlı.
- **NFR-A11Y-001 (Adım 4):** `index.html`: `:focus-visible` odak halkası + `prefers-reduced-motion: reduce` altında animasyon/geçiş süresi 0; HUD ipucu `role="status"`; yazma bağlamı yalıtımı (input/textarea/select/contenteditable'da oyun kısayolu devralınmaz); Space artık odaklı denetimi devralmaz; Tab odak gezinmesini yürütür (Shift+Tab geri). `tests/e2e/accessibility.spec.ts` (5 test): TAB sırası + odak halkası, Enter/Space, girdi yalıtımı, reduced-motion eksen kanıtı, 1280×720 kadrajda 6 panel × 15 çift örtüşme denetimi.

### Düzeltildi
- 1280×720 kadraj testinin bulduğu gerçek hata: HUD üst planda ~226px sürdüğü için "Çevrimiçi oda" paneliyle örtüşüyordu → panel `top:190→250px` (kök neden yorumda).

### Karar notları
- Vatandaş günlüğü kanonik state'e yazılmadı: iki gerekçe — hash/golden + stateCodec/SAVE_KEYS şema töreni gerektirirdi; ikinci peer farklı hane takip ederse kanonik içerik ayrışıp oda hash'i koparırdı. Türev alma P6/D-008 ile birebir.
- `tests/e2e/zone.spec.ts` sabit "Tab ×3" varsayımı, vatandaş paneli `<select>`'inin yazma-yalıtımıyla (Tab artık o basışta tool ilerletmez) kırılgallaştı → hedef-araca kenarlı döngü; ret/kuyruk iddiaları korunur.

### Ölçüm ve doğrulama (GERÇEK SONUÇ)
- typecheck exit 0; lint **106 modül/237 bağımlılık**, 0 ihlal; test **212/212** (30 dosya, `--maxWorkers=1`; golden `f9c13ee90dc3de77` aynen); E2E **25/25**; build 623.62 kB JS / gzip 164.61 kB (500 kB chunk uyarısı önceden varolan/blokaj değil); IP_CHECK_OK.

## [M7 info view erişilebilirlik — palet ve kontrast denetimi] — 2026-10-19

### Eklendi
- `src/render/infoPalette.ts`: bilgi görünümü renklerinin tek doğruluk kaynağı (legend `ui/infoViewPanel` + zemin katmanı `render/infoOverlay` paylaşır), WCAG kontrast matematiği ve renk körlüğü benzetimi. Legend sınırları (WCAG 1.4.11) eklendi; panel/düğme renkleri paletten türetiliyor artık.
- CVD matrisleri: Machado (2009/2010) dichromasi, şiddet 1.0, doğrusal RGB — sayılar colour-science/colour `machado2010.py` (BSD-3) kaynağından doğrulandı.
- `tests/unit/infoPalette.test.ts` (10 test): metin kontrastı ≥4,5:1 (en kötü kompozit dahil, ölçülen asgari 10,08), legend ayırt edilebilirliği ≥3:1 (aşgari 3,25), üç dichromasi altında ikili renkler (≥40 RGB mesafesi VEYA ≥0,05 ΔL; asgari 85,2 / 0,085) ve arazi değeri rampası (komşu ≥30, monoton parlaklık; asgari 37,2) + palet tasarım kilidi.

### Değişti
- Renk sabitleri `infoOverlay`/`infoViewPanel` içinden taşındı (iki ayrı kaynak riski kapandı). Kapsam notu: kalan dokuz info view D-015 genişleme dalgasıdır, M7 değildir (GELISTIRME_PLANI Adım 2'de düzeltildi).

### Ölçüm ve doğrulama (GERÇEK SONUÇ)
- typecheck exit 0; lint 102 modül/228 bağımlılık, 0 ihlal; test **200/200** (28 dosya, `--maxWorkers=1`); E2E **17/17**; build 619.89 kB JS / gzip 163.14 kB; IP_CHECK_OK.

## [M7 kayıt yuvaları ve zarf sürüm matrisi] — 2026-10-19

### Eklendi
- `src/persistence/` katmanı (ARCHITECTURE §3/§12'de planlanan; dep-cruiser kuralları hazır): IndexedDB çoklu yuva (`autosave` + `slot-1..3`), `isSaveSlotId` uygulama sınırı allowlist'i, `listCitySaves` ile boş/bozuk/zaman ayrımı.
- Zarf sürüm 2: `savedAt` (epoch ms); okuma `ENVELOPE_MIGRATIONS` matrisi (v1→v2 `savedAt: null`, v2 kimlik), yazma (IndexedDB + dosya) daima v2; v3/0/kesirli/sayı olmayan sürüm ve `savedAt`'siz v2 reddedilir. Sim state `{ schemaVersion }` tablosu bu adımda değildir (INTERFACES §7'deki açık duruyor).
- Kayıt panelinde yuva seçimi (boş/bozuk/saat etiketli) ve "Yuvadan yükle": geçici worker hydrate → otomatik yuvaya yazım → sayfa yenileme; başarızlıkta kayda dokunulmaz (içe aktarma ile aynı yol).

### Değişti
- `src/app/citySave.ts` → `src/persistence/citySave.ts` (katman taşınması); `saveController` DOM'dan gelen yuva değerini `isSaveSlotId` ile doğrular (SECURITY §9). Altın-seed hash'i değişmedi (sim'e dokunulmadı).

### Ölçüm ve doğrulama (GERÇEK SONUÇ)
- typecheck exit 0; lint 101 modül/226 bağımlılık, 0 ihlal; test **190/190** (27 dosya, `--maxWorkers=1`); E2E **17/17** (yeni "yuvaları ayrı sakla + yuvadan yükle" turu); build 619.49 kB JS / gzip 162.97 kB; IP_CHECK_OK.

## [M8 harita 32×32 — D-033 ve test tabanı] — 2026-10-19

### Karar
- **D-033:** `MAP_TILES = 32` (1024 hücre) kalıcı; sahibin onayıyla D-021'in 16 kilidi güncellendi. Gerekçe: `SYSTEM_SPEC.md` §5 hedef ızgarası zaten 32×32 hücre.

### Değişti
- 14 testin satır-boyutuna bağlı hücre referansları boyuttan bağımsız hale getirildi (`cellAt` yardımcıları; geçersiz-hücre sınırları `tiles * tiles` ile dinamik).
- Altın-seed `d46a3cf640575f65` → `f9c13ee90dc3de77` (yalnız `MAP_TILES=16`'ya çevrilince eski kilidin birebir geçtiği sınamayla kök neden kanıtlandı; gerekçe D-033 + golden yorumu).
- Paket sınırı belgeleri 4 KiB → **8 KiB**: kod zaten 8192 kullanıyordu; tam harita `CLEAR_ZONE` paketinin 4096 baytı aştığı ölçüldü (SECURITY/INTERFACES/DECISIONS D-025).

### Eklendi
- `tests/unit/networkLimits.test.ts`: en büyük geçerli zon/yol komutu `MAX_NETWORK_PACKET_BYTES` içinde kalır, `parseClientPacket` ve `validateCommand` ile kabul edilir.

### Ölçüm ve doğrulama (GERÇEK SONUÇ)
- typecheck exit 0; lint 101 modül/226 bağımlılık, 0 ihlal; test **181/181** (27 dosya, `--maxWorkers=1`); build 616.61 kB JS / gzip 162.12 kB (500 kB chunk uyarısı sürüyor); IP_CHECK_OK; E2E **16/16** (7,5 sn).

## [M8 hazırlık prosedürel bina görselleri] — 2026-10-19

### Eklendi
- Bina aileleri için özgün cephe, pencere, çatı, ticaret saçağı ve sanayi baca ayrıntıları; inşaat iskelesi ve terk edilmiş yüzey tonu.
- Tür/seviye/durum bazında geometri cache'i ve instanced style batch'leri; sürüm aynıyken katman güncellenmez.
- Geometri bounds, yüzey normal, stil varyantı, instancing ve cache tekrar kullanımını kapsayan beş test.

### Ölçüm ve doğrulama (GERÇEK SONUÇ)
- 256 sentetik bina, 12 stil batch'i: ilk CPU üretim 13.67 ms; sıcak yenileme 0.41 ms ortalama (10 koşu). GPU FPS hedef cihazında ölçülmedi.
- typecheck exit 0; test 176/176 (24 dosya); E2E 15/15 seri; lint 100 modül/223 bağımlılık, 0 ihlal; build 613.11 kB JS/gzip 160.88 kB; IP_CHECK_OK. 500 kB chunk uyarısı sürüyor.

## [M8 hazırlık başlangıç kadrajı] — 2026-10-19

### Değişti
- İlk açılış kamera mesafesi 60'tan 36'ya düşürüldü; küçük geliştirme haritası ekranda daha fazla yer kaplar. Kullanıcı tekerlekle yeniden uzaklaşabilir.
- Varsayılan orbit mesafesi için regresyon testi ve D-030 karar kaydı eklendi.
- typecheck exit 0; lint 101 modül/225 bağımlılık, 0 ihlal; birim/entegrasyon 177/177 (`--maxWorkers=1`); E2E 16/16 seri; build 616.25 kB JS/gzip 161.98 kB; IP_CHECK_OK; `git diff --check` yalnız LF→CRLF uyarıları verdi. 500 kB chunk uyarısı sürüyor.

## [M8 hazırlık gece arazi okunurluğu] — 2026-10-19

### Değişti
- Gece hemisphere/ambient dolgu ışığı artırıldı; sim saati ve gölge yönü değişmez. D-031 kararı ve gece parametresi testi eklendi.
- Kamera kadrajı ve gece aydınlatmasının birleşik görsel kontrolü henüz alınmadı.

## [M8 hazırlık arazi renk rampası] — 2026-10-19

### Değişti
- PBR zeminin gece vertex renklerini kararttığı doğrulandı. Zemin özgün yeşil/toprak vertex rampası, eğim gölgelemesi ve gün ışığına bağlı `0.55..1.0` parlaklıkla çizilir; D-032 ve render testi eklendi.
- Gerçek 1900×900 Chromium ekran görüntüsünde gece zemininin topoğrafyası ve yeşil/toprak renkleri okunur kaldı. HUD gece saatinde 60 FPS / 16.67 ms gösterdi; bu tek yerel görüntü D-014 cihaz garantisi değildir.
- typecheck exit 0; lint 101 modül/225 bağımlılık, 0 ihlal; birim/entegrasyon 179/179 (`--maxWorkers=1`); E2E 16/16 seri; build 616.55 kB JS/gzip 162.11 kB; IP_CHECK_OK. `git diff --check` yalnız LF→CRLF uyarıları verdi; 500 kB chunk uyarısı sürüyor.

## [M8 hazırlık başlangıç rehberi] — 2026-10-19

### Eklendi
- İlk yol, zon, elektrik santrali, sağlık hizmeti ve şehir durumunu inceleme adımları olan; sim snapshot'larıyla ilerleyen isteğe bağlı rehber.
- Her adım için kontrol yönlendirmesi ve gerekçesi; rehberi atlama ve yerel tarayıcıda tercih saklama.
- Açılışta rehber ve atlama/yenileme davranışı için E2E senaryosu.

### Doğrulama
- typecheck exit 0; lint 101 modül/225 bağımlılık, 0 ihlal; birim/entegrasyon 176/176 (`--maxWorkers=1`); E2E 16/16 seri; build 616.25 kB JS/gzip 161.98 kB; IP_CHECK_OK. `git diff --check` yalnız CRLF uyarıları verdi. Varsayılan paralel Vitest bu makinede bellek taşması verdi; tek işçi koşusu temiz geçti.

## [M7 elektrik/su görünümü] — 2026-10-19

### Eklendi
- Harita üstünde elektrik ve su bağlılık katmanı; bağlı ve bağlantısız hücreler ayrı renkli legend ile gösterilir.
- Kaynak santral/pompa yoksa katman yanlış kesinti göstermeden sim kısıtının devre dışı olduğunu açıklar.
- Kaynak/yol/zon/hizmet snapshot sürümleri değişmedikçe türetilmiş geometriler tekrar kurulmaz.
- Elektrik/su sınıflandırma birim testleri; kaynak yok ve santral kurulu senaryoları browser E2E kapsamına alındı.

### Sınırlar
- Bu sürümün yazıldığı sırada arazi değeri ve kalan görünüm katmanları açıktı; D-028 ve sonraki [M7 arazi değeri] güncellemesi ilk üç görünümü tamamladı. Renk körü palet denetimi hâlâ açık; M7 tamamlanmadı.

### Doğrulama kanıtı (GERÇEK SONUÇ)
Typecheck exit 0; test 168/168 (22 dosya); E2E 14/14; lint 99 modül/219 bağımlılıkta 0 ihlal; build 605.55 kB JS/gzip 158.17 kB; IP_CHECK_OK. 500 kB paket uyarısı sürüyor.

## [M7 arazi değeri ve sahne okunurluğu] — 2026-10-19

### Eklendi
- Arazi değeri görünümü: D-028'e göre render'da türetilen puan, beş renk bandı ve legend. Sim state'i/hash'i etkilenmez.
- Gece ve kapalı havada arazi görünürlüğünü korumak için ambient/hemisphere taban ışığı artırıldı; arazi renk aralığı aydınlatılıp ısıtıldı.
- Kaydedilmiş worker durumundan devam hash'inin kesintisiz koşuyla eşitliği entegrasyon testine eklendi.

### Doğrulama kanıtı (GERÇEK SONUÇ)
Typecheck exit 0; test 171/171 (22 dosya); E2E 15/15 (`--workers=1`; paralel browser worker OOM sonrası seri tekrar geçti); lint 99 modül/220 bağımlılıkta 0 ihlal; build 607.12 kB JS/gzip 158.86 kB; IP_CHECK_OK. 500 kB paket uyarısı sürüyor.

## [M7 yerel kayıt dilimi] — 2026-10-19

### Eklendi
- IndexedDB tek yuvasına oyun günü başına otomatik kayıt ve elle kaydetme.
- Kanonik şehir JSON'u dosyaya aktarma; boyut, envelope formatı ve sürümü kontrol ederek içe alma.
- Worker hydrate hataları istemci isteğini reddeder; bozuk otomatik kayıt temizlenip yeni şehir açılır.
- E2E: yeniden yükleme sonrası kayıtlı tick geri gelir; bozuk kayıt simi düşürmeden reddedilir.

### Sınırlar
- Çoklu kayıt yuvası, sim şeması sürüm matrisi/migrasyon günlüğü, hash kabul ölçütü ve multiplayer oda persistence tamamlanmadı.

### Doğrulama kanıtı (GERÇEK SONUÇ)
165/165 birim/entegrasyon testi, 13/13 E2E, typecheck, lint (96 modül/213 bağımlılık, 0 ihlal), production build ve IP_CHECK_OK geçti. Build 601.89 kB JS / gzip 157.18 kB; 500 kB uyarısı sürüyor.

## [Ücretsiz online hosting hazırlığı] — 2026-10-19

### Eklendi
- Tek-origin production Node server'ı: `PORT` kullanımı ve güvenli allowlist'li `dist` statik dosya sunumu.
- Aynı-origin WebSocket kontrolü; yerel ortamın explicit origin allowlist'i korunur.
- 60 sn `session.ping` keepalive ve ücretsiz host cold start için 90 sn browser handshake süresi.
- `render.yaml` free-plan blueprint; build sonrası dev bağımlılıkları prune edilir. `tsx` runtime bağımlılığı olarak kaydedildi.
- Static web + health + same-origin WebSocket, heartbeat ve güvenli gizli dosya reddi entegrasyon kapsamına alındı.

### Sınırlar
- Render blueprint henüz Git remote'a bağlanıp deploy edilmedi; gerçek farklı ağ denemesi ve free quota davranışı açık.
- Render Free kota/uyku uygular; oda durumu bellek içi kalır ve process restart/deploy'da kaybolur. Ödeme yöntemi eklenmezse kotalar dolunca service durabilir.

### Doğrulama kanıtı (GERÇEK SONUÇ)
Typecheck exit 0; lint 93 modül/208 bağımlılıkta 0 ihlal; test 159/159; build başarılı (596.78 kB JS, gzip 155.55 kB; 500 kB chunk uyarısı); IP_CHECK_OK; E2E 10/10; multiplayer entegrasyonu 8/8.

## [Hızlı başlatıcı] — 2026-10-19

### Eklendi
- `start-metropolis.ps1`: web UI ve oyun sunucusunu ayrı konsollarda başlatır, sağlık uç noktalarını bekler, hazır olunca tarayıcıyı açar; ilk kurulumda kilitli npm bağımlılıklarını ücretsiz olarak yükler.
- Masaüstüne **Metropolis Web** Windows kısayolu eklendi.

### Doğrulama kanıtı (GERÇEK SONUÇ)
Başlatıcı `-NoBrowser -NoPause` ile çalıştırıldı; `http://localhost:5173` ve `/health` (protocolVersion 1) hazır yanıtı alındı. `.lnk` dosyasının yolu ve boyutu PowerShell ile doğrulandı.

### Sınır
- Bu kısayol yerel geliştirme/oynama ortamını başlatır. İnternette herkese açık hosting sağlamaz; ücretsiz dış hosting ve domain yolu sonraki aşamada doğrulanmalıdır.

## [M9 browser dilimi] — 2026-10-19

### Eklendi
- Oyun arayüzüne WebSocket oda kurma/katılma/devam etme ve yerel moda dön paneli.
- Browser worker authoritative oda state'ini doğrulanmış canonical kayıttan yükler; online komut ve sunucu tick'lerini sırayla aynalar, her adımda hash eşitliğini kontrol eder.
- Oda üyeliği `room.peer` olayıyla katılım/bağlantı kaybı/ayrılma durumlarını diğer oyunculara iletir; lobby paneli presence durumunu gösterir.
- İki Playwright browser page ile aynı odaya giriş ve ortak server tick/hash E2E senaryosu.
- 2×/3× sim hızında 10 tick eşiğini geçen clock yayınında kaçırılan güncelleme düzeltmesi.

### Doğrulama kanıtı (GERÇEK SONUÇ)
`npm run typecheck` → exit 0 · `npm run lint` → 91 modül/204 bağımlılık, 0 ihlal · `npm run test` → 158/158 (7 multiplayer integration) · `npm run build` → başarılı (596.26 kB JS/gzip 155.43 kB; 500 kB uyarısı) · `npm run ip:check` → IP_CHECK_OK · `npm run e2e` → 10/10; multiplayer senaryosu 2 browser page'de aynı oda/tick/hash doğruladı.

### Açık
- Browser testi aynı makinede ve aynı origin'de. WSS/TLS deployment, farklı ağ kabul testi, production auth, kalıcı oda ve kullanıcı kayıtları açık.

## [M9 prototip] — 2026-10-19

### Eklendi
- `src/server` Node WebSocket host'u; 2 oyunculu oda oluştur/katıl/ayrıl ve 60 saniye resume token ile reconnect.
- Sunucu otoriteli komut doğrulama/sıralama, idempotent request kimliği, oda tick/hash akışı ve reconnect canonical snapshot.
- Origin allowlist, 4 KiB inbound, 40 mesaj/10 sn rate cap, loopback bind ve remote bind opt-in.
- `npm run server`; `ws` + TS server araçlarının license kaydı ve dependency-cruiser katmanı.

### Doğrulama kanıtı (GERÇEK SONUÇ)
`npm run typecheck` → exit 0 · `npm run lint` → 88 modül, 200 bağımlılık, 0 ihlal · `npm run test` → 157/157 (20 dosya; 6 multiplayer integration) · `npm run build` → başarılı (587.33 kB JS / gzip 152.57 kB; 500 kB uyarısı) · `npm run ip:check` → IP_CHECK_OK · `npm run e2e` → 9/9 · CLI smoke → `/health` 200 + protocolVersion 1. `npm install` audit → 0 açıklık.

### Açık
- Bu, aynı makinede iki ayrı WebSocket istemciyle doğrulanan server prototipidir; farklı internet ağlarında dağıtım ve gerçek browser lobby/UI entegrasyonu henüz yoktur.
- Oda state'i process belleğinde kalır, sunucu kapanınca silinir; hesap/kimlik, üretim TLS/hosting, kötüye kullanım gözlemi ve kalıcı kayıt sonraki iş.

## [M7 hazırlık] — 2026-10-19

### Eklendi
- Kayıt hydrate sınırında 5 MiB UTF-8 limiti, kök alan allowlist'i, harita/demet/kimlik/hane ilişkisi/pending komut/event doğrulaması.
- Hane şeması olmayan eski kanonik durumlar için deterministik göç ve codec regresyon testleri.
- `INTERFACES.md` ve `SECURITY.md` geçici hydrate sözleşmesiyle güncellendi.

### Doğrulama kanıtı (GERÇEK SONUÇ)
`npm run test` → 151/151 · `npm run typecheck` → exit 0 · `npm run lint` → 56 modül, 126 bağımlılık, 0 katman ihlali · `npm run build` → başarılı (587.33 kB JS / gzip 152.57 kB; 500 kB chunk uyarısı) · `npm run ip:check` → IP_CHECK_OK · `npm run e2e` → 9/9. Paralel lint+E2E ilk koşusunda Playwright geçici klasör yarış hatası oluştu; lint ve tam doğrulama tekrarı geçti.

## [M6.0] — 2026-10-19

### Eklendi
- Hane demeti, yaşam süresi ve deterministik ölüm/göç akışı; city profile nüfus/iş/konut toplulaştırması.
- Sentetik talep yerine açıklanabilir RCI talebi; mutluluk puanı ve faktörleri; dönem vergisi, bakım, faiz ve borç sınırı.
- Canonical sim durumuna hane, bakiye, mutluluk ve bütçe alanları eklendi; snapshot durum paneli nüfus, iş, kasa, talep ve gerekçeleri gösteriyor.
- Çevrimiçi ortak şehir ürün hedefi D-002/FR-ONL-003..005 olarak M9'a kaydedildi; CS2 içeriği/protokol tersine mühendisliği ürün kapsamı dışında tutuldu (D-001/D-003).

### Doğrulama kanıtı (GERÇEK SONUÇ)
`npm run test` → 142/142 · `npm run typecheck` → exit 0 · `npm run lint` → 56 modül, 0 katman ihlali · `npm run build` → başarılı, JS chunk 587.33 kB / gzip 152.57 kB (500 kB chunk uyarısı) · `npm run ip:check` → IP_CHECK_OK · `npm run e2e` → 9/9.

### Açık ölçütler
- 100 nüfusa erişim ve ekonomi dengelemesi M8'de ölçülmeli; M6 yalnız sistemlerin kodlandığını ve test edildiğini kapatır.
- D-014 hedef cihaz performansı ayrıca ölçülmeli. İnternet çok oyunculu ürün kabulü tamamlanmadı; ilk M9 server prototipi sonraki değişiklikte eklendi.

## [M5.0] — 2026-10-18

### Eklendi
- **Hizmet/altyapı komut ailesi (INTERFACES §2 v0.5, D-023):** `BUILD_SERVICE { cells: [cell], kind: 1..8 }` — 1 polis istasyonu, 2 hastane, 3 itfaiye, 4 okul, 5 park, 6 elektrik santralı, 7 su pompası, 8 çöp deposu; yerleşim **tek hücre** (validateCommand: `hizmet yerleşimi tek hücre gerektirir: N`, `hizmet kind dış aralık: V`); applyCommands öncü politikası yol/zon/bina/hizmet dolgulu hücreyi kuyruğa sokmaz (`occupied`), yol-cepsiz hücre `no_road_access`; adım başında otoriter yeniden doğrulama. `BULLDOZE` hizmet tesisini de kaldırır; olaylar `SERVICE_BUILT (cell= kind=)` ve `SERVICE_REMOVED (cell=)`. Tesis demeti `[id, cell, kind]`; `serviceVersion`.
- **Şebeke modeli (`src/sim/infrastructure.ts`, §8):** santral/pompa yokken kısıt yok; varken tüketici listesine giriş şartı **şarjlı yol-komşusu** (iletim aynı yol bileşeni içinde, BFS şarj dolaşımı); arz < talep iken ağırlık-sıralı kesinti `OUTAGE_PRIORITY {O:0, I:1, C:2, R:3}` + id artan; kesinti `power`/`water` haritasına 0 olarak işlenir; kapasiteler `POWER_PLANT_CAPACITY=60` / `WATER_PUMP_CAPACITY=60`, yükler `ELEC_LOAD`/`WATER_LOAD`. **Çöp pasoğu:** üretim `GARBAGE_PER_BUILDING {R:1, C:2, I:6, O:1}`/etkin bina/gün, depo kapasitesi 40, tampon `garbageBuffer` alt sınır 0. **Kapsama izokronu (kind 1..5):** BFS yol-adımı derinliği ≤ `SERVICE_COVER_RADIUS` (polis 3 / sağlık 4 / yangın 3 / eğitim 4 / park 2), türetilmiş ve hash'e girmez.
- **Büyüme kapısı (§6 köprü):** `utilityServed` — santral/pompa varken elektrik/su kaydı olmayan bina doluluk (+1) ve seviye-yükselt atlanır; yokken (üretici yok) kısıt yok (yapay talep dönemi).
- **Durum ve serileştirme:** `SimState.serviceCells/serviceBuildings/nextServiceId/serviceVersion/garbageBuffer/power/water`; kanonik anahtar sırası `…zones, serviceCells, serviceBuildings, nextServiceId, garbageBuffer, power, water, buildings…` — **altın-seed yeniden kilitlendi: `0dc32e7aeb4d7bca`** (şema büyümesi gerekçeli; iki bağımsız koşu birebir). Snapshot transfer listesi 3→6 (`bytes, roads, zones, serviceCells, power, water`); `power`/`water` hash öncesi `refreshInfrastructure` ile tazelenir (eski kayıt değeri düzelir).
- **Görsel katman (`src/render/services.ts`):** 8 tesis türü kutu gövdesi (tür rengi + görüntü boyu tablodan), rozet işaretçileri — yol-cepsiz tesis kırmızı, santral varken elektriksiz bina sarı, pompa varken susuz bina mavi (D-024); serviceVersion/buildingsVersion kapılı rebuild, geometri dispose disiplini.
- **Araç çubuğu 10→18 araç:** `service-police…service-garbage` Tab döngüsüne girdi; kısayollar P/H/F/E/O/G/W/J; `src/app/serviceTool.ts` (app-önizleme: `previewService` paylaşımlı `cellsRoadFronted` + snapshot dolgu testleri; bina hücreleri `buildingCellSet` önbelleğinden), `pointerTools` hizmet kategorisinde tek hücre üretimi, HUD `altyapı` çip satırı (`setInfra` — santral/pompa/karanlık/susuz/çöp sayıları), overlay'ler M7 info view dilimine ertelendi (D-024).

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint 0 sorun + depcruise "no dependency violations (45 modules, 94 dependencies)" · `npm run test` → **127/127 GEÇTİ** (+ infrastructure 13: öncü ret/occupied/izokron derinlik/kesinti sırası/çöp pasoğu/büyüme kapısı/yıkım-sonrası kurulum; + rules BUILD_SERVICE şekil senaryoları) · `npm run build` → ok, 169 ms (Rolldown "chunk >500 kB" uyarısı sürüyor — izlemede) · **`npm run e2e` → 8/8 GEÇTİ (3,9 sn)**; service.spec 3 senaryo: altyapı çip satırı açılışta görünür (`altyapı: santral 0`), G kısayolu ile santral yol-cepli hücreye yerleşir (`komut kuyruğa alındı: elektrik santralı` → çipte `santral 1`), yol hücresine hizmet yerleşimi app-önizlemeden ret alır (`hizmet ret: yol taşıyor`); yarış disiplini: yol komutunun icra snapshot'ı beklenmeden tıklanan senaryo ipucu-yoklamasıyla beklenir. Belge doğrulaması: INTERFACES'teki M4 "25 gün golden" senaryo tanımının gerçek testle (seed 42 + SET_SPEED 2 + 900 tick = 1 oyun günü, boş harita) uyuşmadığı görüldü; §3 düzeltildi.

### Notlar ve sınırlar
- Hizmet kapsaması (polis/okul vb.) henüz seviye/terk eşiklerine bağlanmadı — M5'te bağlanan kapı yalnız elektrik/su; FR-SVC-001 kalan dilimi M6'ya.
- Tesis yerleşme/bakım maliyetleri config'te duruyor, kasaya bağlı değil — M6 ekonomisi bağları.
- Çöp birikiminin çevre cezası ve rozet kümeleme M6'da (§5 köprüsü); `GARBAGE_BADGE_THRESHOLD` şimdilik passif.
- Rolldown "chunk >500 kB" uyarısı sürüyor (three.js tek paket; izlemede).
- D-014 hedef cihaz FPS ölçümü gerçek cihazda bekliyor (izlemede).

## [M4.0] — 2026-10-18

### Eklendi
- **Zon komut ailesi (INTERFACES §2 v0.4, D-019):** `ZONE { cells, kind: 1..6 }` / `CLEAR_ZONE` / `BULLDOZE`; yol-cep politikası sim otoritesinde — all-or-nothing `no_road_access`, farklı tür zonsa binalı hücrede `occupied`, aynı tür boyama sessiz no-op, `RejectionCode` ailesi genişletildi; `CommandBounds = { cellCount, maxRoadCells, maxZoneCells }` (`MAX_ZONE_CELLS=2048`); paylaşımlı `cellsRoadFronted` ana iş parçığı önizlemesinin de aynı kuralı okur (D-013).
- **Bina yaşam döngüsü (D-020, FR-BLD-001 M4 dilimi):** `src/sim/growth.ts` günlük tek geçiş: tamamla → seviye-yükselt-başlat → terk → inşa-başlat → doluluk; kota `k = min(5, floor(D/20))`, aile sırası R,C,I,O, adaylar satır-majör; inşaat/yükseltme süresi 2..5 gün PRNG; doluluk +1 hane/gün (talep > 20); seviye yükseltme doluluk ≥ kapasite×4/5 + talep ≥ 50, doluluk korunur; terk mekanizması kodlu ama kapalı (`ABANDON_DEMAND_FLOOR=0`, override'la test). **Yapay talep:** `SYNTHETIC_DEMAND {R:60, C:40, I:70, O:30}` (M6 ekonomisinde silinir).
- **Durum ve serileştirme:** `SimState.zones: Uint8Array` (0 yok / 1..6 tür) + `buildings` listesi (`[id, cell, kind, level, state, occupancy, readyDay, stressDays]`demeti; state 0 inşaat / 1 etkin / 2 terk) + `nextBuildingId` + sayaçlar (`zonesVersion`, `buildingsVersion`); kanonik anahtar sırasına `zones, buildings, nextBuildingId` girdi — **altın-seed yeniden kilitlendi: `207867983b7eb2f7`** (şema büyümesi gerekçeli; iki bağımsız koşu birebir). Snapshot transfer listesi 3 transferable'a çıktı (`bytes, roads, zones`).
- **Olay günlüğü:** `ZONE_SET`/`ZONE_CLEARED`/`BULLDOZED` + bina döngüsü `BUILDING_STARTED`/`BUILDING_COMPLETED`/`BUILDING_LEVEL_UP`/`BUILDING_ABANDONED`.
- **Görsel katmanlar:** `src/render/zones.ts` (zon dörtgenleri — renk `ZONE_COLORS`, geçersiz ghost kırmızı, yıkım ghost'u renk-ezer) ve `src/render/buildings.ts` (hücre merkezli kutu binalar — seviye 1,55×/2,1× boy, inşaat iskele tonu 0,45×, terk gri; `dispose` disiplini); `roads.ts`'ten `nodeQuadMesh` + `groundHeightAt` dışa açıldı.
- **Araç çubuğu genişlemesi (10 araç):** `src/app/toolState.ts` (TOOL_LADDER + Tab döngüsü, ZONE isimleri, K/B/X/Z kısayolları), `src/app/zoneTool.ts` (marquee dikdörtgen hücresi + komut derleme), `src/app/pointerTools.ts` (sol çizim/marquee; sağ tık hareketsizse tek hücre CLEAR_ZONE, kamera döndürme korunur — D-022), `src/app/snapshotViews.ts` (bina akışı `buildingsVersion` kapısıyla).
- **HUD ipucu dürüstlüğü (FR-ROAD-005 tüketicisi):** ret yanıtları ipucu satırında `ret: kod — detay` olarak gösterilir (`enqueueWithFeedback`); önizleme yol-cepsiz zon için "ret: yol-cepi yok" ister, komut sonrası gerçek ret sim yanıtıyla bildirilir.
- **MAP_TILES = 16 kilitlendi (D-021):** performans bütçesi 16×16 kanvasında kanıtlandı; büyütme kararı M8'e bağlandı.

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint 0 sorun + depcruise "no dependency violations (41 modules, 77 dependencies)" · `npm run test` → **110/110 GEÇTİ** (98 + growth 12: no_road_access, occupied, no-op boyama, inşaat-gün sınırı, terk-override, seviye yükseltme, BULLDOZE, determinizm, round-trip) · `npm run build` → simWorker 12,12 kB + index 580,64 kB (**gzip 150,15 kB**; 15 MB bütçenin ~%1'i) · **`npm run e2e` → 5/5 GEÇTİ (1,9 sn; üç yol + iki zon senaryosu, gerçek fare/klavye olayları; yol-cepsiz zon `ret: no_road_access`, yol-cepli zon kuyruk ipucu, Z yıkım kısayolu)** · tarayıcı kanıtı: yol çizimi + Tab ile konut zon marquee ("komut kuyruğa alındı: konut düşük 20 hücre" → sim uygulama), hız ×3'te gün ilerleyişinde yerleşen iki bina kutusu (inşaat iskele tonu + etkin), HUD tick 10487 · gün 12 · hız ×3 · fps ~249, konsol 0 hata/uyarı; dev sunucusu PID 32592 ile durduruldu, port 5173 serbest, orphan yok.

### Notlar ve sınırlar
- Kaynak dosya düzenlemeleri dev sekmesinde tam sayfa yenileme tetikler (Vite); sim durumu sıfırlanır — canlı kanıt akışında sıralama buna göre kuruldu.
- Rolldown "chunk >500 kB" uyarısı sürüyor (three.js tek paket; izlemede).
- D-014 hedef cihaz FPS ölçümü gerçek cihazda bekliyor (izlemede).
- İmleç-bitişik ghost tooltip'i FR-UI-001'in kalan yarısı (M5 öncesi UX dilimi).

## [M3.1] — 2026-10-18

### Eklendi
- **Dev HUD'un Preact'e göçü (D-007 kapanışı):** `src/ui/devHud.ts` → `src/ui/devHud.tsx` — Preact bileşeni + `@preact/signals` sinyalleri; dış yüzey (`DevHud` arayüzü: element/update/setTool/setHint/dispose) değişmedi, `main.ts` bağlantısı dokunulmadı.
- **Çalışma zamanı bağımlılıkları:** `preact 11.0.1` + `@preact/signals 2.11.3` (+ `@preact/signals-core 1.14.4` geçişli) — D-007 kararının gerçekleştirmesi; lisans kayıtları `ASSETS_LICENSES.md` §2'ye eklendi (hepsi MIT; kurulu package.json'dan okundu).
- **İlk E2E zinciri:** Playwright chromium 156 ikilileri indildi (uzun bekleyen engel kapandı); `playwright.config.ts`'e `webServer` (otomatik `npm run dev -- --port 5173 --strictPort`, reuse), `tests/e2e/road.spec.ts` — sahne/HUD canlı, fareyle yol çizimi → kuyruk ipucu, B tuşu araç değişimi.
- **İlk git commit (yerel, push yok — sahibin "yokken her şeyi yap" yetkisiyle):** `6cf4deb` root-commit, 65 dosya.
- **tsconfig:** `jsx: react-jsx` + `jsxImportSource: preact` (JSX derlemesi TS/Vitest/Vite zincirinde).
- **Metin güvenliği korunur:** ağdan/oyuncudan gelen metin asla innerHTML ile basılmaz, JSX metin düğümüdür.
- **dependency-cruiser kuralı genişletildi (D-007 gerçekliği):** ui katmanına `node_modules/(preact|@preact)` izni (render/persistence bu izinle preact kullanmaz; sim/app yine kısıtlı).

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint 0 sorun + depcruise "no dependency violations (33 modules, 47 dependencies)" · `npm run test` → **98/98 GEÇTİ** · `npm run build` → simWorker 6,12 kB + index 573 kB (**gzip 148,19 kB**; 15 MB bütçenin ~%1,5'i; Preact göçü +21 kB) · **`npm run e2e` → ilk koşu GERÇEK SONUÇ 3/3 GEÇTİ (2,6 sn; chromium headless, gerçek fare/klavye olayları)** · tarayıcı kanıtı: HUD Preact bileşeninden canlı render (tick 422 · saat 11:15 · hız ×1 · fps 260,5 · kare 4,14 ms), sentetik PointerEvent çizimi → ipucu "komut kuyruğa alındı: sokak 8 hücre"; konsol 0 hata/uyarı; dev sunucusu PID 29456 ile durduruldu, port 5173 serbest.

### Notlar ve sınırlar
- Milestone kilitleri (isToolLocked benzeri) **FR-PROG-002 kapsamındadır (M7)**; M3'te gereksinim içermiyor — önceki "M3 kapanış işi" maddesi bu gerçeklikle düzeltildi.
- İmleç-bitişik ghost tooltip'i M4'te araç/parsel UX'iyle (FR-UI-001 kapanışı); M3'te sebep metni HUD ipucu satırında.
- Rolldown "chunk >500 kB" uyarısı sürüyor (three.js tek paket; izlemede).

## [M3.0] — 2026-10-18

### Eklendi
- **Yol komutları (INTERFACES §2 v0.3):** `BUILD_ROAD { cells, kind: 1|2 }` ve `REMOVE_ROAD { cells }`; paylaşımlı saf doğrulama `validateCommand(input, bounds?)` yol komutlarında fizik sınırlarını zorunlu kılar (`CommandBounds = { cellCount, maxRoadCells }`); sim otoriter uygulama `ROAD_BUILT`/`ROAD_CLEARED` olaylarıyla; retler kuyruğa girmez, olay günlüğüne düşer.
- **Yol durumu ve serileştirme:** `SimState.roads: Uint8Array` (0 yok / 1 sokak / 2 cadde) + `tiles`; kanonik JSON'da base64 (tablolu kendi codec'i, btoa çatallanmasız); hash anahtar sırasına `tiles, roads` girdi — altın-seed yeniden kilitlendi: `935b792161b4b222` (gerekçeli şema değişikliği, test içine işlendi). `roadsVersion` sayaç snapshot'ta taşınır, hash'e girmez.
- **Şebeke modeli (`src/sim/networks.ts`):** 4-komşu bağlantı bileşenleri, kavşak tespiti (komşu derece ≥3, sabit komşu sırası), yol kapasiteleri (sokak 200 / cadde 700; tedbirî, M6 ölçeklemesinde sınar), tıkanıklık hız formülü `1/(1+K·aşım)` ve eşit ağırlıklı BFS en kısa rota (githubsız: her döndürme deterministik).
- **Yol görselleştirme (`src/render/roads.ts`):** yol dörtgenleri arazi mesh'inin aynı köşe düğüm yüksekliklerini paylaşır — eğimde tam oturum, hücre arası boşluksuz şerit; cadde beyaz kesikli orta şerit; `roadsVersion` değişince tek geçişte yeniden kurulum, eski geometri dispose edilir.
- **Araçlar (`src/app/roadTool.ts` + `main.ts` bağlantısı):** fare ile L-yolu (yatay-önce) sürükleme çizimi; K sokak / B cadde / X silme + Tab döngüsü; ghost önizleme doğruluk rengiyle + HUD ipucu satırında kural sebep metni (FR-UI-001 "neden" yarısı); pointer capture best-effort.
- Dev harita 8→16 (`MAP_TILES`; M4'te kilitlenir); `MAX_ROAD_CELLS=512`.

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint 0 sorun + depcruise "no dependency violations (29 modules, 41 dependencies)" · `npm run test` → **98/98 GEÇTİ** (kurallar, şebeke, yol komutları, worker yol akışı, araç mantığı testleri dâhil) · `npm run build` → simWorker 6,12 kB + index 552 kB (**gzip 139,98 kB**; 15 MB bütçenin ~%1'i) · tarayıcı kanıtı: fare sürüklemesiyle "komut kuyruğa alındı: sokak 11 hücre / cadde 7-9 hücre", X ile "silme 1 hücre" ve boşluk görüntüsü, K/B/X + Tab araç geçişleri HUD'da; gündüz karede yol şeridi + orta şerit ekran görüntüsü; konsol 0 hata/uyarı; süreç PID ile durduruldu, port 5173 serbest.

### Notlar ve sınırlar
- ~~M3 kapanış işi: dev HUD'un Preact'e göçü~~ → **[M3.1]'de kapandı** (2026-10-18); milestone kilit denetimi FR-PROG-002 (M7) kapsamına alındı; imleç-bitişik tooltip M4'e nakledildi.
- Ağırlıklı A* rotalama ve gerçek işe gidiş akışı M6'da; M3 formülleri taban hazır.
- Rolldown "chunk >500 kB" uyarısı sürüyor (three.js tek paket; 15 MB bütçe, izlemede).
- E2E hâlâ **ÇALIŞTIRILMADI** (Playwright tarayıcı ikilileri inmedi; ağ kurulum izni bekleniyor).

### Düzeltmeler (geliştirme sırasında)
- Yol kutu-slab arazi yükseklik ortalaması tepelerde yüzüyordu; önce üçgen-birebir merkez formülü, sonra kök çözüm: düğüm-paylaşımlı dörtgen şerit mimarisi (görsel kanıtla doğrulandı).
- `RoadGhost.show` imza/tanım uyuşmazlığı, ölu `CommandRequest`/`CommandValidation` tipleri ve sim.test'te "BUILD_ROAD=bilinmeyen komut" fikstürü M3 gerçekliklerine uyarlandı.

## [M2.0] — 2026-10-18

### Eklendi
- **Kayıt/yükleme tam determinizmi:** rng durumu serileştirmenin parçası oldu (INTERFACES §3); altın-seed yeniden kilitlendi: `9ac0b540665fff31` (gerekçeli şema değişikliği, test içine işlendi).
- **three.js 0.186.1 (MIT) + @types/three 0.186.0** — D-018; eklemeden önce `ASSETS_LICENSES.md` §2 satırı + DECISIONS gerekçesi girildi (AGENTS §7 sırası).
- **Render katmanı:**`scene.ts` (WebGL2, sRGB + ACESFilmic, gökyüzü/sis), `lighting.ts` (tek Güneş 2048 gölge + hemi/ambient; gün/gece döngüsü), `mapMesh.ts` (seed'li arazi mesh; vertex color + grid çizgileri), `cameraController.ts` + `orbitMath.ts` (orbit: sağ tuş döndürme, orta/Shift pan, tekerlek zoom, WASD/ok; sönümlü; matematik unit testli).
- **Seed'li arazi üreticisi:** `src/sim/terrain.ts` — sim ana rng'sine dokunmayan izole akışlı deterministik value-noise.
- **Zamanlama:** `src/app/pacer.ts` — hız temelli tick bütçesi (1× = 1 tick/100 ms), kare başına 12 tick üst sınır (spiral engel).
- **Boot akışı:** `main.ts` — Worker sim başlatma, arazi, ışık, kamera, rAF döngüsü; SET_SPEED kısayolları (Space duraklat/devam; 1/2/3 hız).
- **Geliştirici HUD (NFR-OBS-001):** `src/ui/devHud.ts` — tick/saat/gün/dönem/hız + fps + kare ms + sim adım ms.
- Katman kuralları M2 gerçekliklerine genişletildi (render izni three.js; render/ui kardeşlik; app→sim yalnız arazi) — ARCHITECTURE §3 tablosu ile birebir; `src/sim/AGENTS.md`, `src/render/AGENTS.md` yerel kuralları yazıldı.

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint 0 sorun + depcruise "no dependency violations (26 modules, 29 dependencies)" · `npm run test` → **54/54 GEÇTİ** (terrain/pacer/orbit tests dâhil) · `npm run build` → simWorker 3,41 kB + index 543 kB (**gzip 137 kB**; 15 MB bütçenin ~%1'i) · tarayıcı kanıtı (gerçek önizleme): canvas boyandı, HUD "tick 164 → 331 · saat 04:22 → 08:49 · hız ×1 → Space ile ×0", **fps 240 (kare 4,15-4,17 ms)**, sim adım ölçümü HUD'da 0,0204 ms; ekran görüntüsü + programatik wheel/keyboard olaylarıyla doğrulama; süreç PID ile durduruldu, port 4173 serbest.

### Notlar ve sınırlar
- Rolldown "chunk >500 kB" uyarısı: three.js tek pakette; ağır içerik M3+ sürerken code-split/değerveli shake penceresi izlenir (bütçe 15 MB).
- SSAO/FXAA ölçümü M2'de anlamsız (sahne boş): M3'e ertelendi; DESIGN_LANGUAGE'daki sıra korunuyor.
- FPS 240 test ortamı GPU'sundan; hedef cihaz profili (D-014) ölçümü Playwright kurulumundan sonra ya da sahibin cihazında doğrulanır.
- Playwright tarayıcı ikilileri hâlâ inmedi → `npm run e2e` **ÇALIŞTIRILMADI**.
- "4×4 harita" çıkışı: MAP_TILES=8 görsel dev haritayla koşuldu; arazi üreticisi 4×4 → 256×256 aralığını testli dölge.

### Düzeltmeler (geliştirme sırasında)
- `Snapshot.speed` alanı tipi `number` → `SpeedSetting` (pacer tip güvenliği).
- M1'den taşınan düzeltmeler: ret edilen komutların olay günlüğüne düşmesi; worker `requireSim` hata mesajı düzeltildi.

## [M1.0] — 2026-10-18

### Eklendi
- **Sim çekirdeği (M1):** xoshiro128** PRNG (`src/core/prng.ts`, mix32 zincirli tohumlama), FNV-1a 64 hash (`src/core/hash.ts`), paylaşımlı saf doğrulama (`src/core/rules.ts`, D-013); sim durumu + takvim (`src/sim`), adım motoru + komut kuyruğu (`step.ts`), kanonik serileştirme + snapshot (`serialize.ts`).
- **Worker akışı:** `src/worker/simWorker.ts` (INIT/ENQUEUE/STEP_N; snapshot'ta Transferable ArrayBuffer taşıma) + `src/worker/simClient.ts` (ana iş parçacığı istemcisi; id eşleşmeli istek-yanıt).
- **Komut şeması v1:** SET_SPEED (speed 0..3); ret kodları `bad_shape | unknown_command | bad_payload`; kuyruk sınırı 256; retler olay günlüğüne de düşer.
- **app bağlantısı:** `main.ts` sim'i worker'da başlatıp 900 tick ilerletip snapshot'ı sayfada gösterir.
- Testler: PRNG determinizmi/aralık, FNV standart vektörleri, sim determinizmi + kayıt/yükleme turu + ret + kuyruk sınırı + takvim, **altın-seed testi** (seed 42 + SET_SPEED 2 + 900 tick → `33ac916964e5046d`), worker mesaj akışı (transfer listesi referans denetimi dâhil), performans bütçeleri.

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint 0 sorun + depcruise "no dependency violations (15 modules, 12 dependencies)" · `npm run test` → **35/35 GEÇTİ** (7 dosya) · performans (ölçüm): sim adımı 0,00008 ms/tick (5000 tick; bütçe ≤1), snapshot 0,0130 ms/çağrı, hash 0,0080 ms/çağrı (bütçe ≤1, D-011) · `npm run build` → dist (index 1,86 KB + simWorker 3,37 KB; gzip toplam ~1,2 KB) · tarayıcı kanıtı: `vite preview` açık sekmede gerçek DOM çıktısı "M1 sim canlı: tick=900, gün=2, dönem=1, hash=f6cbbf9f" okundu (SimClient ana iş parçığında snapshot'ı aldı); süreç durduruldu, port 4173 serbest.

### Düzeltmeler (geliştirme sırasında)
- Ret edilen komutlar kuyruğa girmeden yalnız çağrı dönüşünde kalıyordu; retlerin olay günlüğüne de düşmesi sağlandı (explain geçmişi korundu).
- PRNG `nextU32` sonuc zincirinde düzeltme (rotl·9 çarpım sırası) — ilk koşuda yakalandı, altın test geçmeden önce.

### Bilinen sınırlar
- rng durumu yalnız bellek içi; serileştirmeye M2'de alınacak (kayıt/yükleme tam determinizmi için şart) — INTERFACES §3 işaretli.
- Playwright tarayıcıları hâlâ indirilmedi → `npm run e2e` **ÇALIŞTIRILMADI**; M1 tarayıcı kanıtı OpenCode browser sekmesiyle (headless-preview) sağlandı.

## [M0.0] — 2026-10-18

### Eklendi
- **Belge seti tamamlandı (12/12):** önceki oturumdan iletilen 6 belge diske yazıldı; eksik 6 belge (AGENTS, SYSTEM_SPEC, REQUIREMENTS, DESIGN_LANGUAGE, AI_DEVELOPMENT, README) ajanca, sahibin yetki devriyle sıfırdan yazıldı.
- **Karar zinciri kapatıldı:** D-002 fazlı online, D-007 Preact + signals, D-011 Transferable ArrayBuffer, D-013 ghost doğrulama, D-014 hedef cihaz profili, D-015 M/MVP etiket kuralı, D-016 dil kuralı, D-017 paket yöneticisi npm.
- **M0 iskele:** Vite + TypeScript strict + ESLint (flat) + dependency-cruiser katman kuralları + Vitest + Playwright iskeleti + `scripts/ip-check.mjs` (IP tarama) + CI şablonu (`.github/workflows/ci.yml`).
- **İlk çekirdek modül:** `src/core` (clamp, mix32) + ilk birim test 7 kontrol.
- `ASSETS_LICENSES.md` lisans defteri açıldı (8 devDependency lisansı gerçek veriden).

### Doğrulama kanıtı (2026-10-18)
`npm run typecheck` → exit 0 · `npm run lint` → ESLint temiz + depcruise "no dependency violations (5 modules)" · `npm run test` → 7/7 GEÇTİ · `npm run build` → dist üretti (ilk paket 0.58 KB gzip) · `npm run ip:check` → IP_CHECK_OK · `vite preview` HTTP 200 + başlık eşleşti; süreç PID ile durduruldu, port 4173 serbest.

### Düzeltmeler (geliştirme sırasında)
- ESLint flat config'e Node genel tanımı eklendi (`.cjs`/`.mjs` için).
- `ip-check` tarama gereci kendi dosyasını hariç tutacak şekilde istisnalandı (yasak listeyi içermek zorunda olduğu için).

### Bilinen engel
- Playwright tarayıcıları indirilmedi → `npm run e2e` bu makinede koşulamadı (**ÇALIŞTIRILMADI**; kurulum yapılınca ilk iş budur).
