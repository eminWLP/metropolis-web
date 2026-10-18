# INTERFACES.md — Şema ve Sınır Yüzeyleri

Durum: **v0.3 (M3)** · Bu dosya; komut, snapshot, ağ ve kayıt şemalarının **adres defteridir** (Metropol Online kılavuzundaki rolün karşılığı). Her şema değişikliğinde güncellenir; bir sınır tek yerde tanımlanır.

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
```

- Komut tanım yerleri: `src/sim-api/commands.ts` (tip) + `src/core/rules.ts` (saf doğrulama) + `src/sim/step.ts` (sim'de otoriter uygulama).
- `id` istemci-benzersiz; sim idempotentliği `id` üzerinden sağlanır (DESIGN_LANGUAGE §4).
- **Yol hücresi (M3):** satır-majör indeks (x + y * tiles); hücre kümesi komutla taşınır, çizim şekli UI sorumluluğudur. `kind`: 1 sokak, 2 cadde (snapshot `roads` dizisiyle aynı kodlama). BUILD_ROAD mevcut hücreyi tür değişimiyle yükseltir; REMOVE_ROAD boş hücreyi sessiz sayar (olay `cleared=N` bildirir).
- **Zon hücresi (M4):** satır-majör indeks; `kind` 1..6 = RD, RY, CD, CY, IND, OFF (snapshot `zones` ile aynı kodlama; eşleme `ZONE_KINDS`, aile `ZONE_FAMILIES`). Zonlar **yalnız yol-cep hücresinde** geçerlidir (SYSTEM_SPEC §6); applyCommands politika katmanı tüm hücreler yol-cepli değilse komutu bütünüyle reddeder (all-or-nothing) → `no_road_access`. Bina taşıyan hücreye farklı tür zon → `occupied`. Aynı tür yeniden boyama sessiz no-op sayılır (olay `changed=0`); CLEAR_ZONE binalı hücrede reddedilir; BULLDOZE bina + zon'u birlikte kaldırır, yola dokunmaz (olay `touched` bildirir).
- **Ret ölçütleri (tablo):**
  - Şekil bozuksa → `{ ok: false, code: "bad_shape", detail }` (komut değil / id-tick eksik / kuyruk dolu).
  - Tip bilinmiyorsa → `code: "unknown_command"`.
  - Aralık dışıysa → `code: "bad_payload"` (SET_SPEED: speed 0..3 dışı; BUILD_ROAD: kind 1..2 dışı, `cells` dizi değil/boş/tekrarlı, hücre harita dışı, sayı `MAX_ROAD_CELLS=512` üstü; yol komutu için `bounds` iletilmedi; ZONE: kind 1..6 dışı, `cells` kısıtları aynı, sayı `MAX_ZONE_CELLS=2048` üstü; CLEAR_ZONE/BULLDOZE: `cells` kısıtları aynı).
  - Yol doğrulama hata metinleri (INTERFACES sözleşme metni): `harita sınırları iletilmedi`, `hücre dış aralık: N`, `hücre listesi dizi değil`, `hücre listesi boş`, `hücre listesi tekrarlı: N`, `hücre sayısı üst sınır aşıyor: N > 512`, `kind dış aralık: V`. Zon komutları aynı metin kümesini `N > 2048` ve `kind dış aralık: V` (1..6) ile kullanır.
- **Akış:** `SimClient.enqueue` → worker `ENQUEUE` → sim `applyCommands` (kuyruk + ret listesi + ret olayı) → sonraki `STEP_N` başında otoriter yeniden doğrulama + uygulama. Ret edilen komut kuyruğa girmez; `COMMAND_REJECTED` olayı düşer.
- **Yol olayları (M3):** `ROAD_BUILT` (`cells=N changed=N kind=K`) ve `ROAD_CLEARED` (`cells=N cleared=N`); olayın tick'i = komutların adım başında toplu işlendiği oyun tick'i.
- **Zon/bina olayları (M4):** `ZONE_SET` (`cells=N changed=N kind=K`), `ZONE_CLEARED` (`cells=N cleared=N`), `BULLDOZED` (`cells=N removed=N zonesCleared=N`); bina yaşam döngüsü `BUILDING_STARTED`/`BUILDING_COMPLETED`/`BUILDING_LEVEL_UP` (`id= hücre= sev=`) ve `BUILDING_ABANDONED` (`id= stres=N`). Bina seri biçimi sabit sıralı demettir: `[id, cell, kind, level, state, occupancy, readyDay, stressDays]`; `state` 0 inşaat, 1 etkin, 2 terk.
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
  rejections: CommandRejection[],
  simStepMs?: number         // yalnız STEP_N yanıtlarında; tanısal, hash'e girmez
}
```

- Kanonik serileştirme anahtar sırası (hash girdisi): `seed, tick, speed, applied, rng, tiles, roads, zones, buildings, nextBuildingId, pending, events`.
- Takvim alanları (`day`/`period`/`hour`) ve sayaçlar (`zonesVersion`, `roadsVersion`, `buildingsVersion`) türetilmiştir ve hash'e **girmez**. rng durumu **M2'den beri**, yol haritası **M3'ten beri**, zon haritası + bina listesi **M4'ten beri** serileştirme parçasıdır (`roads`/`zones` kanonik formda base64 metin; `buildings` sabit sıralı demet dizisi) — kayıt/yükleme birebir determinizmi için şart; eski kayıtlarda `rng`/`tiles`/`roads`/`zones`/`buildings` yoksa deserialize sırasıyla sıfır-durum / varsayılan harita / boş yol / boş zon / boş bina dizisi kullanır.
- **M4 altın hash:** boş harita + SYNTHETIC_DEMAND ile 25 gün (setSpeed(3) × 75 adım) koşusunun kilitli karması `207867983b7eb2f7`; şema büyümesi bu karmayı değiştirir ve testteki gerekçe yorumuyla yeniden kilitleme yapılır (tests/unit/golden.test.ts).
- Info view alanları yalnız aktif view'a girer (SYSTEM_SPEC §12); M1'de yok.

## 4. Kayıt şeması (M7'de)

- `{ schemaVersion, seed, tick, rngState, config, world }` (SYSTEM_SPEC §14); migrasyon defteri M7'de bu dosyada açılır.
- M1'de geçici sürüm: `canonicalSerialize` çıktısı (rng hariç); M7'de gerçek kayıt şeması devreye girer.

## 5. Değişiklik disiplini

- Her şema değişikliği: bu dosyada satır + CHANGELOG girişi + (etkilendiyse) SYSTEM_SPEC/ARCHITECTURE hizası + test.
- Şema ögeleri sürümsüzleştirilemez; `schemaVersion` artışı yalnız migrasyon ile.
