# INTERFACES.md — Şema ve Sınır Yüzeyleri

Durum: **v0.6 (M7 hazırlık)** · Bu dosya; komut, snapshot, ağ ve kayıt şemalarının **adres defteridir**. Her şema değişikliğinde güncellenir; bir sınır tek yerde tanımlanır.

## 1. Çekirdek API yüzeyi (M0-M1)

`src/core` (saf, katmansız — ARCHITECTURE §3):

| Sembol | İmza | Kullanım |
|---|---|---|
| `clamp` | `(value: number, min: number, max: number) => number` | Sınır sabitleme; sim ve UI ortak |
| `mix32` | `(state: number, value: number) => number` | 32-bit karışım |
| `seedRng` | `seedRng(seed: number) => RngState` | xoshiro128** durum üretimi (mix32 zinciri; akış ayrımı M2'de) |
| `nextU32` | `nextU32(rng: RngState) => number` | durum yerinde ilerler; u32 çıktı (allocation yok) |
| `nextFloat01` | `(rng: RngState) => number` | [0,1); tek bölme ile |
| `nextIntBelow` | `(rng: RngState, bound: number) => number` | [0,bound); modulus önyargısı reddetme ile giderilir |
| `fnv1a64` / `fnv1a64Text` | `(bytes Uint8Array) / (text string) => string` | durum hash'i; 16 haneli hex; hot path dışı (BigInt) |
| `validateCommand` | `(input: unknown, bounds?: CommandBounds) => Validation` | paylaşılan saf doğrulama (D-013): ana iş parçığı ön-onay + sim nihai; `CommandBounds = { cellCount, maxRoadCells, maxZoneCells }` (M4: yol/zon komut gruplarının fizik sınırları ayrıştırıldı; core config'e erişmez) |

Uygulama yerel kuralları: pin hot path'te yalnız integer/bitwise işlemler; `Math.random`/`Date.now` yasak (SYSTEM_SPEC §2).

## 2. Komut şeması (M1-M4 — UYGULANMIŞ)

```
Command  = { id: string, tick: number, type: CommandName, payload }
CommandName = { SET_SPEED payload { speed: 0|1|2|3 } }
            | { BUILD_ROAD payload { cells: number[], kind: 1|2 } }     // M3
            | { REMOVE_ROAD payload { cells: number[] } }              // M3
            | { ZONE payload { cells: number[], kind: 1..6 } }         // M4
            | { CLEAR_ZONE payload { cells: number[] } }               // M4
            | { BULLDOZE payload { cells: number[] } }                 // M4
            | { BUILD_SERVICE payload { cells: [cell], kind: 1..8 } }  // M5
```

- Komut tanım yerleri: `src/sim-api/commands.ts` (tip) + `src/core/rules.ts` (saf doğrulama) + `src/sim/step.ts` (sim'de otoriter uygulama).
- `id` istemci-benzersiz; sim idempotentliği `id` üzerinden sağlanır (DESIGN_LANGUAGE §4).
- **Yol hücresi (M3):** satır-majör indeks (x + y * tiles); hücre kümesi komutla taşınır, çizim şekli UI sorumluluğudur. `kind`: 1 sokak, 2 cadde (snapshot `roads` dizisiyle aynı kodlama). BUILD_ROAD mevcut hücreyi tür değişimiyle yükseltir; REMOVE_ROAD boş hücreyi sessiz sayar (olay `cleared=N` bildirir).
- **Zon hücresi (M4):** satır-majör indeks; `kind` 1..6 = RD, RY, CD, CY, IND, OFF (snapshot `zones` ile aynı kodlama; eşleme `ZONE_KINDS`, aile `ZONE_FAMILIES`). Zonlar **yalnız yol-cep hücresinde** geçerlidir (SYSTEM_SPEC §6); applyCommands politika katmanı tüm hücreler yol-cepli değilse komutu bütünüyle reddeder (all-or-nothing) → `no_road_access`. Bina taşıyan hücreye farklı tür zon → `occupied`. Aynı tür yeniden boyama sessiz no-op sayılır (olay `changed=0`); CLEAR_ZONE binalı hücrede reddedilir; BULLDOZE bina + zon'u birlikte kaldırır, yola dokunmaz (olay `touched` bildirir).
- **Ret ölçütleri (tablo):**
  - Şekil bozuksa → `{ ok: false, code: "bad_shape", detail }` (komut değil / id-tick eksik / kuyruk dolu).
  - Tip bilinmiyorsa → `code: "unknown_command"`.
  - Aralık dışıysa → `code: "bad_payload"` (SET_SPEED: speed 0..3 dışı; BUILD_ROAD: kind 1..2 dışı, `cells` dizi değil/boş/tekrarlı, hücre harita dışı, sayı `MAX_ROAD_CELLS=512` üstü; yol komutu için `bounds` iletilmedi; ZONE: kind 1..6 dışı, `cells` kısıtları aynı, sayı `MAX_ZONE_CELLS=2048` üstü; CLEAR_ZONE/BULLDOZE: `cells` kısıtları aynı; BUILD_SERVICE: kind 1..8 dışı → `hizmet kind dış aralık: V`, `cells` tek eleman zorunlu → `hizmet yerleşimi tek hücre gerektirir: N`, hücre kısıtları aynı).
  - Yol doğrulama hata metinleri (INTERFACES sözleşme metni): `harita sınırları iletilmedi`, `hücre dış aralık: N`, `hücre listesi dizi değil`, `hücre listesi boş`, `hücre listesi tekrarlı: N`, `hücre sayısı üst sınır aşıyor: N > 512`, `kind dış aralık: V`. Zon komutları aynı metin kümesini `N > 2048` ve `kind dış aralık: V` (1..6) ile kullanır; hizmet komutu bunlara `hizmet kind dış aralık: V` (1..8) ve `hizmet yerleşimi tek hücre gerektirir: N` eklerini kullanır.
- **Akış:** `SimClient.enqueue` → worker `ENQUEUE` → sim `applyCommands` (kuyruk + ret listesi + ret olayı) → sonraki `STEP_N` başında otoriter yeniden doğrulama + uygulama. Ret edilen komut kuyruğa girmez; `COMMAND_REJECTED` olayı düşer.
- **Yol olayları (M3):** `ROAD_BUILT` (`cells=N changed=N kind=K`) ve `ROAD_CLEARED` (`cells=N cleared=N`); olayın tick'i = komutların adım başında toplu işlendiği oyun tick'i.
- **Zon/bina olayları (M4):** `ZONE_SET` (`cells=N changed=N kind=K`), `ZONE_CLEARED` (`cells=N cleared=N`), `BULLDOZED` (`cells=N removed=N zonesCleared=N`); bina yaşam döngüsü `BUILDING_STARTED`/`BUILDING_COMPLETED`/`BUILDING_LEVEL_UP` (`id= hücre= sev=`) ve `BUILDING_ABANDONED` (`id= stres=N`). Bina seri biçimi sabit sıralı demettir: `[id, cell, kind, level, state, occupancy, readyDay, stressDays]`; `state` 0 inşaat, 1 etkin, 2 terk.
- **Hizmet/altyapı yerleşimi (M5):** `BUILD_SERVICE` **tek hücreli**dir; `kind` 1..8 = 1 polis istasyonu, 2 hastane, 3 itfaiye, 4 okul, 5 park, 6 elektrik santralı, 7 su pompası, 8 çöp deposu (`SERVICE_POLICE..SERVICE_GARBAGE` sabitleri). applyCommands öncü politikası: hücre yol/zon/bina/hizmet taşıyorsa komut **kuyruğa girmez** (`occupied`), yol-cep yoksa `no_road_access` (tek hücre olduğundan all-or-nothing zon semantiğiyle aynı sonucu verir); adım başında otoriter yeniden doğrulama korunur. Tesis, `BULLDOZE` ile birlikte kaldırılır (`SERVICE_REMOVED cell=`); kuruluma `SERVICE_BUILT cell= kind=` olayı eşlik eder. Tesis seri biçimi sabit sıralı demettir: `[id, cell, kind]`; `serviceVersion` serviceCells içerik değişince artar. Yerleşme/bakım maliyetleri config'te (`SERVICE_COST`, `SERVICE_UPKEEP`) ve M6'da kasaya bağlanır. Kapsama alanı yalnız `SERVICE_COVER_KINDS` (1..5) için üretilir ve **hash'e girmez** (türetilmiş); `SERVICE_COVER_RADIUS` yol-adımı derinliğidir (SYSTEM_SPEC §7). Şebeke: tüketici yetkisi `power`/`water` haritalarına işlenir (SYSTEM_SPEC §8, INTERFACES §3).
- Sabitler: ret kodu kümesi `RejectionCode = "bad_shape" | "unknown_command" | "bad_payload" | "no_road_access" | "occupied"`; komut kuyruğu sınırı `MAX_PENDING_COMMANDS = 256`, yol komutu hücre sınırı `MAX_ROAD_CELLS = 512`, zon komutu hücre sınırı `MAX_ZONE_CELLS = 2048` (`src/sim-api/config.ts`).

## 3. Snapshot şeması (M1-M4 — UYGULANMIŞ)

```
Snapshot = {
  id: string,                // isteğin id'si (eşleştirme)
  tick: number, day: number, period: number, hour: number,
  speed: number,             // uygulanmış hız (0..3)
  tiles: number,             // harita kenarı (M3; render ve ghost aynı ölçeği okur)
  hash: string,              // 16 hane FNV-1a 64 (hex)
  json: string,              // kanonik serileştirme (metnin kendisi)
  bytes: ArrayBuffer,        // utf8(json) — worker postMessage transfer listesinde (D-011)
  roads: Uint8Array,         // yol haritası kopyası (M3); transfer listesinde (D-011)
  zones: Uint8Array,         // zon haritası kopyası (M4); transfer listesinde (D-011)
  serviceCells: Uint8Array,  // hizmet/altyapı haritası, 0 yok / kind 1..8 (M5); transfer listesinde (D-011)
  power: Uint8Array,         // türetilmiş elektrik hücre şarjı, 0/1 (M5); transfer listesinde (D-011)
  water: Uint8Array,         // türetilmiş su hücre şarjı, 0/1 (M5); transfer listesinde (D-011)
  serviceVersion: number,    // serviceCells içerik sürümü (hash'e girmez)
  garbageBuffer: number,     // çöp pasoğu tamponu (M5)
  currentHappiness: number,  // türetilmiş mutluluk skoru (M6); hash'e girmez
  stats: CityStats,          // türetilmiş toplulaştırma (M6); hash'e girmez
  explain: CityExplain,      // açıklanabilir faktörler + milestones (M6/M7); hash'e girmez
  households: HouseholdSummary[], // türetilmiş hane özeti id/buildingId/birthDay/lifeDays (M7); hash'e girmez
  rejections: CommandRejection[],
  simStepMs?: number         // yalnız STEP_N yanıtlarında; tanısal, hash'e girmez
}
```

- **Türetilmiş explain/hane alanları (M7):** `explain.milestones` (`sim/milestones.ts`; eşikler config'te, SYSTEM_SPEC §13, non-sticky) ve snapshot'ın `households` **özet alanı** (`HouseholdSummary` listesi; C15 paneline beslenir) kanonik yazıma, hash'e, ağ protokolüne ve kayıt zarfına **girmez** (worker→main structured clone yeni alanı bedava taşır; `NETWORK_PROTOCOL_VERSION` değişmez). Ad benzerliğine dikkat: kanonik formdaki `households` anahtarı farklı bir şeydir — ham hane demet dizisidir (`[id, buildingId, birthDay, lifeDays, deathBand]`, `serialize.ts`) ve hash'e **girer**.

- Kanonik serileştirme anahtar sırası (hash girdisi; M6 ile genişledi, 2026-10-19'da doğrulandı): `seed, tick, speed, applied, rng, tiles, roads, zones, serviceCells, serviceBuildings, nextServiceId, garbageBuffer, power, water, buildings, nextBuildingId, households, nextHouseholdId, money, happiness, storedHappiness, budget, pending, events`.
- Takvim alanları (`day`/`period`/`hour`) ve sayaçlar (`zonesVersion`, `roadsVersion`, `buildingsVersion`, `serviceVersion`) türetilmiştir ve hash'e **girmez**. rng durumu **M2'den beri**, yol haritası **M3'ten beri**, zon haritası + bina listesi **M4'ten beri**, hizmet haritası + tesis demetleri + çöp tamponu + türetilmiş `power`/`water` şebeke haritaları **M5'ten beri** serileştirme parçasıdır (`roads`/`zones`/`serviceCells`/`power`/`water` kanonik formda base64 metin; `serviceBuildings`/`buildings` sabit sıralı demet dizisi) — kayıt/yükleme birebir determinizmi için şart; eski kayıtlarda `rng`/`tiles`/`roads`/`zones`/`serviceCells`/`serviceBuildings`/`garbageBuffer`/`power`/`water`/`buildings` yoksa deserialize sırasıyla sıfır-durum / varsayılan harita / boş yol / boş zon / boş hizmet / 0 tampon / türetilmiş şebekenin yeniden hesabı / boş bina dizisi kullanır. `power`/`water` kanonik formdadır ama türetilmiştir: hash'ten önce `refreshInfrastructure` tazeleyerek eski/bozuk kayıt değerini düzeltir (SYSTEM_SPEC §8 "yerel ağlar hash'e girer").
- **M5 altın hash:** golden.test.ts senaryosunun (seed 42, boş harita, `SET_SPEED 2`, 900 sim tick = 1 oyun günü) kilitli karması `0dc32e7aeb4d7bca`; kilit zinciri: M1 `33ac916964e5046d` → M2 `9ac0b540665fff31` → M3 `935b792161b4b222` → M4 `207867983b7eb2f7` → M5 `0dc32e7aeb4d7bca`. Şema büyümesi bu karmayı değiştirir ve testteki gerekçe yorumuyla yeniden kilitleme yapılır (tests/unit/golden.test.ts). [Düzeltme: M4 girişindeki "25 gün / setSpeed(3) × 75 adım" senaryo tanımı gerçek testle uyuşmuyordu; senaryo buradaki tek ve doğru tanımdır.]
- Snapshot `power`/`water` hücre alanları bağlı haritayı taşır; elektrik/su görünümü seçilince render bunları sınıflandırır. Kaynak yokken sim bu altyapıya kısıt uygulamaz, UI bunu arıza diye boyamaz. Arazi değeri render katmanında D-028 formülüyle türetilir; snapshot/state/hash alanı değildir. Alan seçici aktarım optimizasyonu açıktır.

## 4. Kayıt şeması (M7'de)

- `{ schemaVersion, seed, tick, rngState, config, world }` (SYSTEM_SPEC §14); migrasyon defteri M7'de bu dosyada açılır.
- M1'de geçici sürüm: `canonicalSerialize` çıktısı (rng hariç); M7'de gerçek kayıt şeması devreye girer.

### M7 hazırlık — mevcut kanonik JSON hydrate sınırı

- `deserializeState(json)` kayıt/snapshot girdisini sim durumuna dönüştürmeden önce 5 MiB UTF-8 üst sınırı, JSON nesne şekli, kök alan beyaz listesi, harita hücre kodu/uzunluğu, kimlik/demet tutarlılığı, hane-bina doluluğu, bekleyen komut şeması ve olay boyutu doğrulaması yapar.
- Desteklenen güncel alanlar `src/sim/stateCodec.ts` içindeki `SAVE_KEYS` listesinde tutulur. Bilinmeyen alan (gelecek `schemaVersion` dahil) sessizce yoksayılmaz; desteklenmeyen biçim olarak reddedilir.
- Hane dizisinin bulunmadığı eski kanonik biçim, bina doluluklarından deterministik sentetik ömürlü hane satırlarına migrate edilir; eski kayıtta rng yoksa seed'den akış yeniden kurulur; eklenmemiş eski haritalar sıfır haritaya migrate edilir. Diğer kayıp temel alanlar varsayılanla doldurulmaz; required alanlar reddedilir. Bu geçici uyumluluk, tam `{ schemaVersion, ... }` envelope tasarımını M7 işi olmaktan çıkarmaz.
- Hydrate edilen durum başarısızsa yeni bir `SimState` döndürülmez; çağıran mevcut dünya durumunu değiştirmeden hatayı ele almalıdır. 5 MiB üst sınır M7 ölçümüyle gözden geçirilir.

## 5. Değişiklik disiplini

- Her şema değişikliği: bu dosyada satır + CHANGELOG girişi + (etkilendiyse) SYSTEM_SPEC/ARCHITECTURE hizası + test.
- Şema ögeleri sürümsüzleştirilemez; `schemaVersion` artışı yalnız migrasyon ile.

## 6. Çok oyunculu protokol v1 (M9 ilk dilim, D-025)

WebSocket yolu `/multiplayer`; 8 KiB üstü (`MAX_NETWORK_PACKET_BYTES`) client mesajı kapatılır — sınır 32×32'de en büyük geçerli komut (tam harita `CLEAR_ZONE`) ölçülerek doğrulanır (`networkLimits.test`). Her JSON paketinde `type` + 1..64 karakter `requestId` vardır. Browser kendi komut id/tick/peer id'sini seçemez.

| Yön | Paket | Alanlar / anlam |
|---|---|---|
| Client → server | `room.create` | `requestId`; oda kurar ve çağıranı ekler |
| Client → server | `room.join` | `requestId`, `roomCode`; ikinci üyeyi ekler |
| Client → server | `room.resume` | `requestId`, `roomCode`, `resumeToken`; 60 sn içinde aynı koltuğu ve güncel state'i geri alır |
| Client → server | `room.leave` | `requestId`; koltuğu bırakır |
| Client → server | `session.ping` | `requestId`; açık ama boşta kalan ücretsiz hosting oturumunu canlı tutar |
| Client → server | `command.submit` | `requestId`, `command:{type,payload}`; server tick/id/sequence ekler, core rules ile doğrular |
| Server → room | `room.joined` | protokol sürümü, oda/peer/resume token, `tick`, son sequence, `hash`, canonical `state` |
| Server → room | `command.accepted` | monoton `sequence`, server-id'li/tick'li normalized command, post-enqueue `hash` |
| Server → submitter | `command.result` | `accepted`, kabul edilmiş sequence/hash veya ret code/detail; tekrarlanan requestId aynı sonucu alır |
| Server → room | `room.clock` | authoritative `tick`, son sequence ve hash; canonical tam durum yalnız join/resume'da gönderilir |
| Server → room | `room.peer` | başka oyuncunun `joined`, `disconnected` veya `left` presence durumu |
| Server → client | `session.pong` | keepalive `requestId` eşlemesi; oda state'ini değiştirmez |

Browser `src/app/multiplayerClient.ts` gelen frame'leri tek Promise kuyruğunda işler. `room.joined.state`, Worker'ın strict `deserializeState` doğrulamasından geçip `SYNC` ile yüklenir; `command.accepted` worker aynasına uygulanır; `room.clock.tick` kadar `STEP_N` ilerletilir. Her aşamada snapshot hash sunucu hash'iyle eşleşmezse istemci online mutasyonu sürdürmez ve yeniden bağlanma hatası gösterir. Sunucu oturumu kopunca sim local moda kendi kendine dönmez; panelden resume veya açık yerel moda dönüş gerekir.

Oda kodu 96-bit kriptografik rastgele bearer davetidir; resume secret 256-bit'tir ve server yalnız SHA-256 özetini tutar. Bu protokol authentication/account, kalıcı oda, TLS terminasyonu veya yatay ölçek sözleşmesi değildir. Server-only test dikişi `advanceRoom` ağ API'si değildir.

## 7. Yerel şehir kaydı (M7 kısmi)

- IndexedDB: database `metropolis-city-save`, object store `saves`, anahtarlar `autosave | slot-1..3` (`persistence/citySave.ts` `SAVE_SLOT_IDS`); değer `{ format: "metropolis-city-save", version: 2, state: string, savedAt: number | null }`. Yazım daima v2'dir; okuma `ENVELOPE_MIGRATIONS` matrisiyle v1'i de kabul eder (v1'de `savedAt` yoktur → `null`), diğer/kesirli sürümler ve `savedAt`'siz v2 reddedilir.
- `state` alanı `canonicalSerialize` çıktısıdır; sim state şeması hydrate allowlist ve invariant kontrollerinden geçer. Envelope sürümü yalnız dış dosya biçimini sürürler; bu, tam sim şeması migrasyon tablosu değildir (hâlâ açık, INTERFACES §3 / stateCodec).
- Autosave yeni oyun gününde ve elle kaydetmede yazılır; elle kaydet/yükle seçilen yuvaya yönelir (yuva kimliği uygulama sınırında `isSaveSlotId` allowlist'inden geçer), yuvadan yükleme doğrulamadan sonra kaynak yuvayı koruyarak şehri otomatik yuvaya yazıp sayfayı yeniler. Açılışta hydrate başarısız olursa kayıt silinir, yeni şehir açılır, hata gösterilir.
- Dosya içe aktarımı önce biçim/boyut denetimi, sonra geçici Worker hydrate doğrulaması yapar. Yalnız başarılı doğrulamadan sonra otomatik yuva IndexedDB transaction'ıyla değiştirilir; reddedilen dosya mevcut kayda dokunmaz.
- Sim state gövdesi UTF-8 olarak 5 MiB, dış zarf 5 MiB + 256 bayt üst sınırına sahiptir. Multiplayer odası istemci yerel kaydına otomatik yazılmaz.
