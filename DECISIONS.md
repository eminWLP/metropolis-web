# DECISIONS.md

Önemli mimari ve ürün kararları. Önemsiz kararlar buraya yazılmaz.

**Durumlar:** `Kabul` (bağlayıcı) · `Önerildi` (bağlayıcı değil) · `Açık` (henüz karar yok).
Karar değişirse eskisi silinmez; `Yerine geçti: D-xxx` notu eklenir.

**Yetki notu (2026-10-18):** Proje sahibi bu tarihten itibaren projeyi ajan devretti ("şu an proje senin; her adımı düşünerek planla; %100 emin ve kanıtlı olmadan işlem yapma"). Bu yetkiyle aşağıdaki kapalı kararlar kabul edildi; sahibin ilk açık itirazı kararı geri alabilir (geri alınma, sıradaki hafta sonuna dek gerçekleşseydi bile yazılı önceden mevcut plan zarar görmeyecek biçimde revize edilir).

| ID | Durum | Başlık |
|---|---|---|
| D-001 | Kabul | Web'de çalışan özgün şehir kurma oyunu |
| D-002 | Kabul | Yerel dikey dilim → internet çok oyunculu ortak şehir hedefi |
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
| D-021 | Yerine geçti: D-033 | Harita alanı MAP_TILES=16 kilitli (M4) |
| D-022 | Kabul | Sağ tık semantiği zon aracında hücre silme (M4) |
| D-023 | Kabul | BUILD_SERVICE tek hücreli yerleşim + şebeke kısıt modeli (M5) |
| D-024 | Kabul | Hizmet rozet UX'i ve kapsama overlay'i M5-M6 tarihçesi (M5) |
| D-025 | Kabul | M9 ilk çevrimiçi transport ve oda otoritesi prototipi |
| D-033 | Kabul | Harita alanı MAP_TILES=32 (D-021'i günceller) |

---

## D-001 — Web'de çalışan özgün şehir kurma oyunu · Kabul
- **Karar:** Proje tarayıcıda çalışan, şehir kurma türünün genel tasarım derslerini özgün sistemlerle yorumlayan oyundur. Belirli ticari oyunu taklit etme veya onun tersine mühendisliği hedef değildir.
- **Gerekçe:** Kullanıcı 2026-10-19'da çevrimiçi CS2-benzeri vizyonu belirtti; repo D-003/AGENTS §1.2 kaynak kodu, protokol ve varlık tersine mühendisliğini yasaklıyor. Bu nedenle hedef tür düzeyinde özgün uygulanır.
- **Sonuç:** Marka/arayüz/varlık/protokol kopyası yok; ürün, kod, görsel dil ve sim parametreleri özgün geliştirilir.

## D-002 — İnternet ortak şehir · Kabul · 2026-10-19 güncellemesi
- **Karar:** Ürün vizyonu farklı ağlardaki oyuncuların aynı tarayıcı şehir dünyasını paylaşmasıdır. Sıra: M0-M8 oynanabilir tek oyunculu şehir dilimi; ardından M9 sunucu otoritesi, oda/davet ve iki istemcili ağ prototipi; sonra reconnect, ölçek ve yayın sertleştirmesi. LAN'a bağlı kalınmaz.
- **Gerekçe:** Kullanıcının hedefi doğrudan web üzerinden online şehir oyunudur. Sunucu otoritesi deterministik sim ve mevcut komut modelini hile/çatışma kontrolüyle birleştirir. Ücretsiz prototip/hosting hedefi vardır; ücretsiz üretim kapasitesi varsayılmaz ve ölçülür.
- **Sonuç:** FR-ONL-003..005 M9 gereksinimleridir. Sunucu/transport ürünü bu kayıtta sabitlenmez; M9 spike'ında resmi güncel doküman, lisans, maliyet, oda modeli ve reconnect testiyle seçim yapılır. Eski Metropol Online ya da üçüncü taraf projelerden kod/credential/protokol kopyalanmaz.
- **Yetki kaydı:** Kullanıcının açık ürün hedefi, 2026-10-19.

## D-025 — Sunucu otoriteli WebSocket ilk prototip · Kabul · 2026-10-19
- **Karar:** M9 uygulaması Node.js sunucusunda `ws@8.22.0`, tarayıcı tarafında yerleşik WebSocket API'si ve sürümlü JSON zarfı (protocolVersion=1) kullanır. Sunucu mevcut saf `validateCommand` + `applyCommands` + `stepSim` hattını kullanır. Her kabul edilen komuta sunucu monoton sıra numarası ve `net-N` kimliği verir; istemci `tick`, `id` veya oyuncu kimliğini seçemez.
- **Gerekçe:** İnternet ortak şehir, çift istemci komut otoritesi ve reconnect M9'un merkezidir. WebSocket çift yönlü sürekli iletişim sağlar; Node tarafı MIT lisanslı, tarayıcı istemcisine paket eklemeden çalışır. `ws` 8.22.0 GitHub yayını 2026-09-26'dır (14 günlük bekleme geçildi); paket sürüm/lisans npm kayıtlarında doğrulandı. Güvenlik sınırları küçük prototip parametreleriyle sınırlandı.
- **Güvenlik/işletim:** loopback varsayılan (`127.0.0.1`); uzak bind için `GAME_ALLOW_REMOTE=true`; Origin tam eşleşme allowlist'i; inbound mesaj sınırı ~~4 KiB~~ **8 KiB** (`MAX_NETWORK_PACKET_BYTES`; 2026-10-19 D-033 ölçümü: 32×32 tam harita zon komutu 4 KiB'i aşıyor, `networkLimits.test` kapsar); sıkıştırma kapalı; oda başına 2 oyuncu, en çok 64 oda/128 bağlantı; 40 mesaj/10 sn/bağlantı; 96-bit oda kodu, 256-bit resume token (yalnız SHA-256 özeti saklanır), 60 sn reconnect. Production için TLS reverse proxy, kalıcı depolama, kimlik/hesap, IP bazlı rate-limit, izleme ve abuse politikası gerekir.
- **Sınırlar:** Bu geliştirme prototipi tek süreçte bellekte çalışır; oda verisi sunucu kapanınca kaybolur; gerçek farklı ağ/production dağıtımını veya kullanıcıya dönük lobby UI'ını henüz kanıtlamaz.
- **Kanıt:** `src/server/*`, `tests/integration/multiplayer.test.ts`; iki bağımsız WebSocket istemcisi aynı oda ve kabul sırasını görür, reconnect snapshot alır, yabancı Origin/opt-in'siz remote bind reddedilir, oda kapasitesi sınanır, aynı requestId tekrarında işlem tek kez uygulanır.

## D-026 — Browser authoritative oda aynası · Kabul · 2026-10-19
- **Karar:** Online browser, worker simini sunucu otoritesine alternatif olarak işletmez; `room.joined` canonical state'i doğrulanmış `SYNC` ile yükler, `command.accepted` ve `room.clock` olaylarını sırayla uygular, her snapshot hash'ini doğrular. Oda bağlantısı kesilince sim ilerlemesi donar; kullanıcı resume veya yerel moda geçişi açıkça seçer.
- **Gerekçe:** Server authoritative tek şehir kaynağı tutarken mevcut render/UI ve Worker sim kodunu tekrar kullanmak, ayrı bir online renderer ve ikinci sim uygulaması oluşturmadan ilk dikey dilimi gerçek browser akışına bağlar.
- **Sınırlar:** Playwright kanıtı aynı makine/origin'dedir. Bu karar gerçek internet erişimi, farklı ağ gecikmesi, TLS, production kimlik doğrulaması veya persistent room'u kanıtlamaz.
- **Kanıt:** `src/app/multiplayerClient.ts`, `src/worker/simWorker.ts`, `tests/e2e/multiplayer.spec.ts`; iki browser page oda kurup katılır ve aynı server tick/hash onayını görür.

## D-027 — Ücretsiz tek-origin prototip hosting · Kabul · 2026-10-19
- **Karar:** İlk kamuya açık deneme için Render Free tek Node web service hedeflenir; aynı process derlenmiş UI'ı ve WebSocket'i sunar, `onrender.com` alt alan adıyla TLS kullanılır. `render.yaml` ücretsiz plan, health endpoint, `GAME_SAME_ORIGIN` ve ephemeral `dist` kullanımını bildirir.
- **Gerekçe:** Render'ın resmi güncel dokümanı Free Web Services ve statik siteleri desteklediğini, gelen WebSocket'leri kabul ettiğini ve ücretsiz public subdomain verdiğini söylüyor. Cloudflare Durable Objects planı en az $5/ay olduğundan bu hedefe uygun değil.
- **Ücretsiz plan sınırı:** 750 instance saati/workspace/ay (diğer free servislerle ortak), inactivity sonrası sleep, sınırlı build/bandwidth kotası. Ücretli servis, veritabanı ve custom domain eklenmez. Kullanıcı ödeme yöntemi eklemezse kota aşımında servis kapanabilir; odaya ait sim state'i yalnız bellekte olduğundan restart veya deploy şehir kaybettirir.
- **Uygulama:** `src/server/staticFiles.ts`, `GAME_SAME_ORIGIN`, `PORT` desteği, 60 sn `session.ping` heartbeat ve Render uyku dönüşü için 90 sn bağlantı bekleme süresi.
- **Sınırlar:** Blueprint hazırdır, dış Render hesabı/deployment yapılmadı; ayrı ağ kabul testi ve free quota davranışı production ortamında doğrulanmalıdır.
- **Kaynak:** [Render ücretsiz hizmetler](https://render.com/docs/free), [Render WebSocket](https://render.com/docs/websocket), [Render FAQ/billing](https://render.com/docs/faq), [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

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

## D-021 — HARİTA alanı MAP_TILES=16 M4'te kilitli · Kabul (M4) · Yerine geçti: D-033 (2026-10-19)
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

## D-028 — Arazi değeri bilgi görünümü · Kabul (M7, 2026-10-19)
- **Karar:** Arazi değeri yalnız render'da hesaplanan özgün bir 25–100 görsel puandır: taban 25; komşu yol +20; üretici var ve hücre bağlıysa elektrik +15/su +15; Manhattan yarıçapı 2 içinde bulunan farklı kamu hizmeti türü başına +5 (polis, sağlık, itfaiye, eğitim, park); üst sınır 100. Üretici yoksa ilgili altyapı bonusu sıfırdır, ceza yoktur. Tesis türleri puanlanan kamu hizmeti kategorilerine girmez.
- **Gerekçe:** Görünüm mevcut snapshot verisini anlaşılır bir harita katmanına dönüştürürken simin dengesine ve kanonik state'ine yeni bir etki eklememelidir. Puan ölçeği ve katkılar proje içi tasarım kararıdır; CS2 mekaniği veya sayısal iddiası değildir.
- **Kanıt:** `infoViewData.test.ts` taban/yol ve altyapı/hizmet birleşimini sınar; `service.spec.ts` panel legend'ini browser'da doğrular. Puan `sim`, kayıt veya hash girdisine eklenmez.
- **Yetki kaydı:** Proje sahibinin geliştirme yetkisi kapsamında ajan kararı; 2026-10-19.

## D-029 — Özgün prosedürel bina cepheleri ve instancing · Kabul (M8 hazırlık, 2026-10-19)
- **Karar:** Bina aileleri proje içinde prosedürel düşük poligon kütle, çatı, pencere/cephe vurgusu ve inşaat iskelesiyle üretilir; terk edilmiş binalar ayrı yüzey rengi taşır. Her tür/seviye/durum için geometri önbelleklenir; aynı görsel stili paylaşan binalar tek `InstancedMesh` draw batch'inde çizilir. Yeni paket, harici model, doku veya CS2 kaynağı kullanılmaz.
- **Gerekçe:** Tek tip kutular mahalle silüetini okunmaz kılıyordu. Prosedürel varyantlar özgün görsel dili korur; ortak geometri ve instancing mevcut 16×16 harita bütçesinde geometri üretim yükünü ve draw call sayısını azaltır.
- **Kanıt:** `buildingGeometry.test.ts` zon aileleri, bounds, yüzey normal yönü ve inşaat/terk renklerini denetler; `buildings.test.ts` bir binanın tek instanced mesh'e girdiğini, geometri önbelleğinin yeniden kullanımını ve eski instance buffer'larının dispose edilmesini doğrular. 256 örnek bina ölçümünde 12 stil batch'i, 13.67 ms ilk kurulum ve 0.41 ms ortalama sıcak yenileme gözlendi; GPU FPS hedef cihazında ayrıca ölçülmedi.
- **Yetki kaydı:** Proje sahibinin geliştirme yetkisi kapsamında ajan kararı; 2026-10-19.

## D-030 — Başlangıç kamera kadrajı · Kabul (M8 hazırlık, 2026-10-19)
- **Karar:** Orbit kameranın varsayılan mesafesi 60'tan 36 dünya birimine indirilir.
- **Gerekçe:** 16×16 geliştirme haritası 1920×1080 ekranın çok küçük kısmını kaplıyor ve oyuncuya boş/uzak bir sahne izlenimi veriyordu. Sim alanını büyütmeden ilk bakışta arazi ve inşa alanı daha okunur olur; zoom ile kullanıcı uzaklaşabilir.
- **Kanıt:** `orbit.test.ts` varsayılan mesafeyi sabitler; tarayıcı E2E yol çizimi akışını korumalıdır. Hedef cihaz performans ve dar ekran kadrajı ayrıca gözlenmelidir.
- **Yetki kaydı:** Proje sahibinin geliştirme yetkisi kapsamında ajan kararı; 2026-10-19.

## D-031 — Gece arazisi okunurluğu · Kabul (M8 hazırlık, 2026-10-19)
- **Karar:** Gece hemisphere dolgu ışığı 0.95, ambient dolgu ışığı 0.78 olur; gün ışığı arttıkça mevcut geçiş sürer.
- **Gerekçe:** Gerçek 1900×900 tarayıcı görüntüsünde gece arazisinin rengi neredeyse siyahtı ve grid dışında topoğrafya seçilemiyordu. Yüksek dolgu ışığı sim saatini değiştirmeden zeminin okunurluğunu artırır.
- **Kanıt:** `lighting.test.ts` gece parametrelerini korur; gerçek tarayıcı ekran görüntüsü değişiklik sonrası gözle kontrol edilir. FPS etkisi D-014 cihazında ayrıca ölçülmelidir.
- **Yetki kaydı:** Proje sahibinin geliştirme yetkisi kapsamında ajan kararı; 2026-10-19.

## D-032 — Arazi renk rampası · Kabul (M8 hazırlık, 2026-10-19)
- **Karar:** Arazi vertex renk rampası `#617a46` alçak zemin ile `#c4ad72` yüksek zemin arasında karışır. Malzeme vertex renklerini doğrudan gösterir; eğim gölgesi ve gün ışığı çarpanı topografyayı korur.
- **Gerekçe:** Gerçek gece tarayıcı görüntüsünde PBR ışık/gölge hesabı küçük arazinin renklerini neredeyse siyaha indirdi. Palet renklerini bozmadan temel vertex rengini göstermek ve gün/gece parlaklığını açıkça yönetmek sahne okunurluğunu artırır.
- **Kanıt:** `mapMesh.test.ts` renk rampasının önceki koyu değerden açık olduğunu ve yüzeyin WebGL aydınlatma hesabına bağlı olmadığını denetler; gece tarayıcı görüntüsü tekrar gözlenir.
- **Yetki kaydı:** Proje sahibinin geliştirme yetkisi kapsamında ajan kararı; 2026-10-19.

### D-032 uygulama ayrıntısı
- MeshBasicMaterial yüzey rengi vertex renklerinden gelir; arazi normaline göre `0.72..1.0` eğim çarpanı topografik hacmi korur. Parlaklık `0.55..1.0` gün ışığıyla değişir. Böylece gölge haritası koyu zemini ezmezken gün/gece görünür kalır; yol/bina katmanları değişmez.

## D-033 — Harita alanı 32×32 hücre · Kabul (M8, 2026-10-19)
- **Karar:** `MAP_TILES = 32` (1024 hücre) kalıcı harita boyutudur; D-021'in 16 kilidi bu kararla güncellenir. Geçiş test/fikstür/altın-hash güncellenerek yapılır.
- **Gerekçe:** `SYSTEM_SPEC.md` §5'in hedef ızgarası zaten "4×4 tile × 8×8 hücre = 32×32 hücre" (kenar ~2,56 km); 16×16 alan şehir ölçeği için yetersizdi (`PROJECT_STATE.md` §24, D-030 gerekçesi). Sahibin onayı 2026-10-19: "32 kalsın".
- **Kanıt:** Kanonik şemaya `tiles` ve `roads` (base64) girdiği için altın-seed hash'i **kasıtlı** değişti (TESTING §2 gerekçe şartı bu kararla karşılanır). Satır-boyutuna bağlı test fikstürleri `state.tiles` üzerinden boyuttan bağımsız hale getirildi. D-014 hedef cihazda 1024 hücre render/sim performans ölçümü M8'de açıktır; ölçülmeden "bütçe karşılandı" denmez.
- **Yetki kaydı:** Sahibin açık onayı (2026-10-19, "1: 32 kalsın").

## D-034 — Milestone'lar non-sticky türev; vatandaş günlüğü kanona girmez · Kabul (M7, 2026-10-19)
- **Karar:** FR-PROG-001 üç milestone **türetilmiş** alan olarak `explain.milestones`'ta yaşar (koşul anlık; ulaşıldı işaret ileri-geri gidebilir — sticky değil). FR-CIT-002 vatandaş günlüğü **türevli** üretilir: `(haneId, gün)` seed'li saf `core/program.ts`, C15 panelde son 7 gün; takip tercihi `localStorage` (`metropolis.citizen.tracked.v1`). İkisi de kanonik state'e, hash'e, kayıt zarfına ve ağ protokolüne girmez.
- **Gerekçe:** (a) Sticky kilit/kanonik journal kanonik şema büyütür → INTERFACES §3 anahtar sırası + stateCodec `SAVE_KEYS` + golden re-lock töreni gerektirir ve bu kilometre taşının değeri için ağır; (b) çok oyunculuda "takip edilen hane" oda başına paylaşılmaz istemci tercihidir — kanona girerse ikinci peer farklı hane takip edip oda hash'ini koparır; (c) program sim adımında gereklidir sayılmaz (P6/D-008: bireysel davranış yalnız takip edilen hane için üretilir); (d) sticky istenirse FR-PROG-002 ağaç işinde kasıtlı şema büyümesi olarak yapılır.
- **Kanıt:** `tests/unit/milestones.test.ts` sınır değerleri (99/100 nüfus; tam 1/2 kapsam; dönem 2→3; net/kasa eksi kapıları), `tests/unit/program.test.ts` determinizm/dağılım, `tests/unit/golden.test.ts` `f9c13ee90dc3de77` aynen geçiyor (kanonik dokunulmadığının kanıtı), `tests/integration/worker.test.ts` snapshot alanların akışı, `tests/e2e/progress.spec.ts`.
- **Yetki kaydı:** Sahip yetki verdi (2026-10-18 oturumunda ajan geliştirme yetkisi); açık itiraz kararı geri alır.

## D-024 — Hizmet/altyapı rozet UX'i ve kapsama overlay'i · Kabul (M5; overlay M7'ye ertelendi)
- **Karar:** M5 problem görselleştirme üçlüsü: (a) yol-cepsiz hizmet tesisine kırmızı rozet (`0xe4544a`) — tesis işlevsizdir; (b) santral varken elektriksiz etkin binaya sarı rozet (`0xffd54a`), pompa varken susuz binaya mavi rozet (`0x59b7ff`), ikisi birlikte olduğunda üst üste; (c) HUD `altyapı` çip satırı: `altyapı: santral N · pompa N · karanlık N · susuz N · çöp N` (sayısal metin, emoji yok — DESIGN_LANGUAGE). Elektrik/su ısı haritası overlay'leri bilgi katmanı işidir (SYSTEM_SPEC §12, FR-INFO "yalnız aktif view") → **M7 info view diliminde bağlanır**; M5 yalnız işaretçi rozetlerini üretir (`src/render/services.ts`; serviceVersion/buildingsVersion kapılı rebuild, geometri dispose disiplini korunur).
- **Gerekçe:** M5 çıkış ölçütü "yetersiz altyapıda bina etkilenir + ikon" bireysel rozetle karşılanır; overlay ise tüm haritaya yayılan renk analizidir ve FR-INFO-001 sözleşmesini gerektirir — M7'de tek yerden bağlamak iki kanal yerine tek kanal üretir.
- **Kanıt:** e2e service.spec çip satırı açılışı ve santral kurulduktan sonra çipte `santral 1` görünmesi; rozet mantığının işlevsel karşılığı infrastructure.test kapsama doğrulamalarıyla (`isCellCovered=false`) kanıtlı; görsel rozet birim testi yazılmadı (render katmanı görsel kanıtı e2e + tarayıcı akışına bırakıldı).
- **Yetki kaydı:** Sahip yetki verdi (2026-10-18, DECISIONS başındaki not); açık itiraz kararı geri alır.
