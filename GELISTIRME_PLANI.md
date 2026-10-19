# GELISTIRME_PLANI.md — Ajan geliştirme planı (2026-10-19)

Durum: v0.2 · Bu plan `AI_DEVELOPMENT.md` §2 numaralı plan disiplinine göre yazıldı;
okuma sırası `AGENTS.md` → `PROJECT_STATE.md` → bu dosya şeklindedir. Plan sahibin
onayı olmadan yürütülür; her faz kendi GERÇEK SONUÇ doğrulamasıyla kapanır.

**Hedef (sahip beyanı, 2026-10-19):** tarayıcıda çalışan + internet üzerinden ortak
oynanan + *Cities: Skylines 2* türünde derinliğe sahip özgün şehir kurma oyunu.
**IP çizgisi (D-003) değişmedi:** CS2/Paradox/Colossal Order/Iceflake ad, varlık, kod,
ağ protokolü ve decompile içeriği kullanılmaz; yalnız tür genelinde tasarım dersleri
alınır. CS2'ye özgü hiçbir sayısal iddia doğrulanmadan bu plana girmez ([?] kuralı);
ölçüt metrikleri kendi kararımız olarak `DECISIONS.md`'ye yazılır.

## 0. Dayanak — bu oturumda ölçülen gerçek durum

| Ne | Komut | GERÇEK SONUÇ (2026-10-19, bu oturum) |
|---|---|---|
| Tip | `npm run typecheck` | exit 0 |
| Lint + katman | `npm run lint` | exit 0 — 101 modül / 226 bağımlılık, 0 ihlal |
| Test | `npm run test -- --maxWorkers=1` | **165/179 GEÇTİ · 14 BAŞARISIZ** (6 dosya) |
| Depo | `git status` | HEAD `fe0aa7c` (M5); **42 değişik + ~40 yeni dosya commit edilmedi** (M6, M7, M8 hazırlık, M9) |

> Bu tablo Faz 0 öncesi anlık görüntüdür; **Faz 0 kapandıktan sonraki güncel sonuç
> aşağıdaki "DURUM — KAPANDI" bloğundadır (test 181/181).**

`PROJECT_STATE.md` §25 "179/179" kaydı artık güncel değil; testler sonradan bozulmuş.

### 14 başarısız testin kök neden analizi (kanıta dayalı)

- `src/sim-api/config.ts` içinde `MAP_TILES` **16 → 32** değiştirilmiş; yorum satırı
  "D-033 ile" diyor, ancak `DECISIONS.md`'de **D-033 yok** (son kayıt D-032).
  D-021 ise "MAP_TILES=16 kilitli; büyütme M8'de ayrı karar" diyor.
  → Bu, AGENTS §1.3'e giren **kaydı olmayan bir değişiklik**; önce karar işlenmeli.
- **13 test bu değişiklik zinciriyle tutarlı** (tek tek kanıtlanacak):
  `stateCodec` (roads `16*16` bekliyor, 1024 geliyor), `worker` (`tiles` 16 bekliyor),
  `golden` (hash `d46a3cf640575f65` ≠ `f9c13ee90dc3de77`), `sim` (sınır dışı hücre
  artık geçerli), `infrastructure` 9 test (16 genişlikli fikstürler → `no_road_access`).
- **1 test haritadan bağımsız görünen ayrı kök neden:** `multiplayer` "üçüncü üyeyi
  reddeder" — `{accepted:false}` yerine `command.result` geliyor. Henüz kanıtlanmadı;
  Faz 0'da ayrıca araştırılacak (hipotez kur, "görelim" değişikliği yapma).

## Faz 0 — Yeşil taban ve depo güvenliği (ÖNCE; diğer her şey bunun üstüne)

**Takas (iki seçenek):**

- **A (önerilen): 32×32'yi tut ve kararla.** Gerekçe: `SYSTEM_SPEC.md` §5 hedefi zaten
  "4×4 tile × 8×8 hücre = 32×32 hücre"; D-030 gerekçesi de 16×16'nın yetersizliğini
  söylüyor. Yapılacak: `DECISIONS.md`'ye **D-033** yaz (D-021'i günceller), 32'ye göre
  test/fikstür/golden güncellenir (gerekçeli hash yeniden kilit — TESTING §2),
  `DESIGN_LANGUAGE.md`/`PROJECT_STATE.md` 16×16 satırları tazelenir, harita
  performans ölçümü `tests/integration/perf.test.ts`'e 32×32 bütçesi eklenir.
- **B: 16×16'ya geri al.** Daha az iş, D-021'e dokunmaz; ama spec çelişkisi ve
  "şehir alanı yetersiz" sorunu M8'e ertelenir.

**Adımlar (A seçeneğiyle):**
1. `multiplayer` 3. üye testi kök nedenini bul ve düzelt (TESTING §9: önce üreten test).
2. D-033 kararını yaz; test/fikstür/golden'ı 32×32'ye hizala (gerekçeli).
3. **Güvenlik kontrolü:** SECURITY/D-025 "4 KiB inbound mesaj (16×16 haritayı kapsar)"
   iddiasını 32×32 + `MAX_ROAD_CELLS=512` en büyük komutuyla ölç; gerekirse sınırı
   belge + test ile doğrula (SECURITY §9 güvenilmez girdi).
4. Tam zincir: typecheck · lint · test (tümü GEÇTİ) · build · ip:check · e2e.
5. Commit disiplini (yerel, sahibin 2026-10-18 yetkisiyle; tek mantıksal değişiklik
   tek commit): M6 sim → M7 kayıt/info → M8 görsel → M9 server/lobby → belgeler.
   ~2000 satırlık tek yığın bırakmak veri kaybı riskidir.

**Faz 0 DoD:** test **179/179** (veya 32'ye göre yeniden sayılmış tamamı), D-033 DECISIONS'ta, COMMIT'LER yerel depoda, PROJECT_STATE güncellenmiş.

**DURUM (2026-10-19) — KAPANDI (commit hariç):** D-033 yazıldı ve uygulandı; 14 test
kök-neden sınamasıyla düzeltildi; altın kilit `f9c13ee90dc3de77` gerekçeli yenilendi;
paket sınırı 8 KiB olarak ölçüldü ve belgeler düzeltildi. GERÇEK SONUÇ: typecheck 0 ·
lint 0 (101 modül) · test **181/181** · build 616.61 kB/gzip 162.12 kB · IP_CHECK_OK ·
E2E **16/16**. PROJECT_STATE §28 güncellendi. **Kalan tek madde:** mantıksal yerel
commit gruplaması sahibin onayına bağlı.

## Faz 1 — M7 kapanışı (kullanıcıya görünen güvenilirlik)

Sıra (değer/engel ölçütüyle):
1. **Kayıt yuvaları + sürüm migrasyonu** (FR-SAVE-002/003): çoklu yuva, envelope
   sürümü için çok sürümlü migrasyon matrisi, hash kabul testi.
   **DURUM (2026-10-19): TAMAM** — `src/persistence/` katmanı, zarf v2 + `ENVELOPE_MIGRATIONS`
   (v1→v2), panelde yuva seçimi + "Yuvadan yükle", drift/allowlist/migrasyon testleri.
   GERÇEK SONUÇ: typecheck 0 · lint 0 (101 modül) · test **190/190** · E2E **17/17** ·
   build 0 · IP_CHECK_OK. Altın hash değişmedi.
2. **Kalan info view'lar** (FR-INFO-002): hizmet kapsama/kirlilik; renk körü palet
   ölçümü + kontrast denetimi (info view'lar şu an renk bağımlı).
   **DURUM (2026-10-19): TAMAM (kapsam düzeltmesiyle)** — DESIGN_LANGUAGE §6.12/D-015'e göre
   hizmet kapsama/kirlilik view'ları M7 değil, genişleme dalgası (Faz 6'ya taşındı); M7 kalanı
   olan **palet + kontrast denetimi** yapıldı: `render/infoPalette.ts` tek renk kaynağı (legend +
   overlay), WCAG kontrast + Machado CVD benzetimi `infoPalette.test.ts` (10 test) ile ölçülü.
   GERÇEK SONUÇ: test **200/200**, E2E **17/17**, lint 102 modül, typecheck 0, IP_CHECK_OK.
3. **Milestones + vatandaş günlüğü** (FR-PROG-001, FR-CIT-002).
   **DURUM (2026-10-19): TAMAM** — kilometre taşları türetilmiş explain alanıdır
   (`sim/milestones.ts`, `CityExplain.milestones`): eşikler config'te (nüfus 100 =
   FR-BLD-001 ölçütü; kapsam ≥ 1/2 — mutluluk `servicesMean` ile aynı 5 hizmet
   ortalaması; bütçe ≥ 3 dönem + net ≥ 0 + kasa ≥ 0), koşul metni kilitliyken de
   görünür; **non-sticky** (koşul türevli, kilit FR-PROG-002 kapsamı). Vatandaş
   günlüğü **kanonik kayda girmez**: D-008/P6 gereği takip edilen hane için
   program `core/program.ts` saf işleviyle `(haneId, gün)` seed'inden türetilir
   (ağırlıklar config: 60/20/20), son 7 gün kaydı C15 panelinde yerelde üretilir;
   seçim `localStorage`'ta (anahtar `metropolis.citizen.tracked.v1`).
   Kanonik/hash/SAVE_KEYS değişmedi — golden `f9c13ee90dc3de77` aynen geçti.
   GERÇEK SONUÇ: unit **212/212**, E2E **25/25**, lint 106 modül, typecheck 0,
   IP_CHECK_OK.
4. **Erişilebilirlik + dar ekran** (FR-UI-005, NFR-ACC): klavye odağı, live region,
   1280×720 kadraj; onboarding akışının dar ekran doğrulaması.
   **DURUM (2026-10-19): TAMAM (kısayol eklemeden)** — FR-UI-005 kısayollar M9+
   kaldı; bu adım: `:focus-visible` odak halkası, `@media (prefers-reduced-motion:
   reduce)` ile animasyon/geçiş sıfırlama (index.html), HUD ipucu `role="status"`,
   yazma bağlamı yalıtımı (input/select'te kısayol devralınmaz), Tab odak
   gezinmesinin açılması (araç döngüsü korunur), girdi yalıtım denetimi ve 6
   panel × 15 çift örtüşme denetimi `accessibility.spec.ts` (5 test); kadraj
   testinde gerçek hata bulundu ve kök nedeni düzeltildi (HUD üst planda ~226px
   sürdüğü için çevrimiçi paneli `top:190→250px`).
   GERÇEK SONUÇ: unit **212/212**, E2E **25/25** (içinde a11y 5/5).
5. **i18n** (FR-UI-004): TR birincil + EN eş; eksik anahtar derleme hatası.

Her adım: birim testi ile başlar, §4 tam zincirle kapanır; `PROJECT_STATE` güncellenir.

## Faz 2 — M8 dikey dilim doğrulaması (kabul ölçütleri)

1. **Dengeleme:** boş haritadan 100 nüfus @1× 10 oyun günü (T2 bağlamı) ve 1000
   nüfus ≤15 dk; `SYNTHETIC_DEMAND` yerine M6 gerçek talebiyle ölç. Sonuç SYSTEM_SPEC
   sayılarına işlenir; gerekirse config katsayısı değişir (D-010).
2. **Performans:** 5 bin bina @60 FPS — D-014 hedef cihaz bu makine değil; yerel
   ölçüm yerel etiketiyle raporlanır, cihaz kanıtı ayrı işaretlenir. 32×32 harita +
   info overlay + prosedürel bina LOD/atlas/gece emissive işi burada.
3. **Kabul sandığı:** kaydet-yükle birebir (var, korunur), tüm HUD metriklerinde
   "neden" (Explain var; kalan metrikler tamamlanır), erişilebilirlik denetimi.
4. **Görsel doğrulama:** gerçek ekran görüntüsüyle onboarding/kadraj/gece kontrolü
   (D-031/D-032 zinciri gibi); dar ekran + 1920×1080.

## Faz 3 — M9 internet dağıtımı (hedefin "online" ekseni; D-002)

**Seçilen yol (sahibin beyanı, 2026-10-19): Cloudflare Quick Tunnel** — sadece sahip
ve arkadaşları kullanacak; tamamen ücretsiz şartı.

- **Doğrulanmış (resmî Cloudflare dokümanı + blog):** hesap/alan adı gerekmez; ücret
  yok; `cloudflared tunnel --url http://127.0.0.1:8787` komutuyla rastgele
  `trycloudflare.com` URL'i oluşur; süreç durunca URL kapanır (yeniden başlatınca
  yeni URL); `--allowed-mail` ile ücretsiz e-posta davetli erişim (arkadaşlar için).
- **Saha testi gerekenler (Faz 3'ün ilk adımı — kanıtlanana dek "planlı" sayılır):**
  WebSocket akışının tünelden geçmesi; `GAME_SAME_ORIGIN` Origin/Host eşleşmesinin
  tunnel başlığıyla çalışması; oda/komut/tick akışının iki farklı ağdan doğrulanması.
- **Bilinen kısıt:** URL kalıcı değil; oyun sunucusu açık kalmalı (sahibin makinesi
  açık) — "sadece ben ve arkadaşlarım" hedefiyle uyumlu, SLA iddiası yoktur.
- **Yedek:** `render.yaml` ücretsiz blueprint korunur; tunnel işe yaramazsa denenir.
- Kalıcı oda + kimlik: hâlâ Faz 7'ye bağlı; tunnel yalnız erişim yoludur.

## Faz 4 — Yayın öncesi (M8 sonrası; ROADMAP "Yayın öncesi")

Ad/ticari marka kontrolü (D-012, ≥3 aday) · hukuk danışmanlığı (D-003) · lisans
defteri denetimi · `npm run ip:check` + güvenlik gözden geçirmesi (`SECURITY.md`).

## Faz 5 — Ölçek mimarisi (hedef: km² mertebesi harita + binlerce bina)

Bu faz hedefe göre **yeni** açıldı; ROADMAP'te parçaları var, bütünü yok. Sıra:
1. **Harita büyütme geçiş kuralı:** her boyut değişikliği Faz 0'daki D-033 dersiyle —
   önce DECISIONS kararı (ölçümle), sonra test/fikstür/golden, sonra kod. Boyut
   hedefi sahip kararıdır (ör. 64×64/128×128 hücre; m² karşılığı DECISIONS'ta).
2. **Render ölçeği:** ARCHITECTURE §7'deki planın uygulanması — chunk'lı arazi mesh'i
   (tile/alt-tile), frustum + mesafe elemesi, yakın/orta/uzak LOD, doku atlası,
   gece emissive; ≤500 draw call bütçesi ölçümle (`TESTING.md` §7).
3. **Görsel ajanlar:** araç/yaya akışından örneklenen kozmetik, LOD'a bağlı instanced
   ajanlar (ARCHITECTURE §7; türün görsel çekirdeği — bugün yok, grep: 0 eşleşme).
4. **Sim ölçeği:** NFR-PERF-002 (≤8 ms/adım @50 bin nüfus) gerçek ölçümle kapatılır;
   SoA sistemleri artımlı çalışır, harita büyümesi transport/route maliyetini içerir.
5. **WebGPU** (ARCHITECTURE açık soru 5): WebGL2 bütçesi aşılırsa M8 sonrası değerlendirilir.

## Faz 6 — Sim derinliği (REQUIREMENTS C/S dalgası; sıralama hedefe göre öne alındı)

1. **Toplu taşıma ve trafik derinliği** (FR-ROAD-004 dünya fazı + özel araç/yaya
   akışı): türün oynanış çekirdeği; BFS/ağ temeli (`src/sim/networks.ts`) üzerine.
2. **Üretim zinciri + dış ticaret** (FR-ECO-003): ürün erişimi ağırlığını config'e
   girer (T5/§6.3'te ağırlık 0 olan terim dolar).
3. **Politikalar + hizmet yükseltmeleri** (FR-ECO-004, FR-SVC-002).
4. **Kalan 9 info view + 8 milestone ağaç** (FR-INFO-003, FR-PROG-002), imleç-bitişik
   tooltip derinliği.
5. **Mevsim/hava ve afetler** (FR-TIME-002/003; özellik bayrağıyla).
6. **Karma kullanım, signature binalar, köprü/tünel** (FR-BLD-003, FR-ROAD-004).

Her madde: sim saf modülü + sınır değeri testi + explain kaydı + deterministic golden
yeniden kilit gerekçesiyle; `SYSTEM_SPEC.md` önce güncellenir.

## Faz 7 — Online ölçek (hedefin "online" ekseninin tamamlanması)

1. **Farklı ağ + internet deploy** (Faz 3'ün devamı): gerçek WSS, latency/reconnect
   ölçümü; ücretsiz Render sınırlarıyla (750 saat/ay, uyku) saha doğrulaması.
2. **Kalıcı oda + bulut kayıt** (FR-ONL-001; restart'ta şehir kaybı kapanır) —
   ücretsiz sınırlar içinde depolama seçeneği sahip kararı.
3. **Kimlik/davet/kapasite** (FR-ONL-004): oda 2 oyuncu sınırı (SECURITY kaydı)
   hedefe göre yeniden değerlendirilir; tek Node process oda başına sim CPU maliyeti
   ölçülür, gerekirse oda-yoğunluk/kuyruk tasarımı DECISIONS'a girer.
4. **Çok oyunculu tutarlılık testleri:** uzun süreli ortak oda, iki+ oyuncu komut
   yarışı, reconnect yarışı; mevcut hash eşitleme E2E'si genişletilir.

## Açık riskler ve notlar

- **Vitest paralel bellek taşması:** yalnız `--maxWorkers=1` ile temiz geçiyor;
  `vitest.config.ts`'e yazılmalı ki her oturum hatırlamak zorunda kalmasın.
- **500 kB chunk uyarısı** (616.61 kB / gzip 162.12 kB) sürüyor; engel değil, M8
  performansında kod bölme/sekmelenme değerlendirilir.
- ~~`npm run e2e` bu oturumda ÇALIŞTIRILMADI~~ → **Faz 0'da koşuldu: 16/16 GEÇTİ.**
- **Quick Tunnel ücretsiz sınırı:** hesap yok, ücret yok; URL süreç sonunda kapanır,
  sunucu açık kalmalı; SLA/kalıcılık yok (kısıt sahibin "sadece biz kullanacağız"
  hedefiyle uyumlu).

## Kural: plan dışı iş yok

Her faz biterken `PROJECT_STATE.md` güncellenir; çalıştırılamayan doğrulama
**GERÇEK SONUÇ / ÇALIŞTIRILMADI / ENGELLENDİ** etiketiyle raporlanır.
