# src/sim — Sim çekirdeği yerel kuralları

Bu ağaç **deterministik sim'in tek sahibidir**; Worker içinde çalışır (ARCHITECTURE §3-§4).

- **Saf ve deterministik:** `Date.now()`, `Math.random()`, `performance.now()` sim mantığında yasak; zaman damgası dışarıdan (komut tiki, istek sayısı) gelir. Ölçüm (perf.test) tanısal alanda kalır, hash'e girmez.
- **Hash disiplini:** kanonik yazım/hash/snapshot `serialize.ts`; hydrate/migrate `stateCodec.ts`; ikili codec `base64.ts`. Anahtar sırası değiştirilmez — değiştirilmesi **şema değişikliğidir**: INTERFACES §3 + altın-seed test gerekçesi + CHANGELOG mutlaka güncellenir.
- **rng:** `createSimState`'in ana akışı sim adımlarında kullanılır; arazi gibi türetilmiş üretimler **kendi izole akışını** kullanır (`terrain.ts` örneği). Ana akış türetime asla harcanmaz.
- **Şebeke modeli** (`networks.ts`, `infrastructure.ts`): bileşen/kavşak/kapasite/rota ve elektrik/su şarjı türetilmiş değer üretir — deterministiktir. `power`/`water` kanonik forma girer (hash'lenir) ama türevdir: her hash/snapshot öncesi `refreshInfrastructure` tazeler (INTERFACES §3); kapsama grid'leri hash'e girmez, snapshot'a taşınmaz. Komşu tarama sırası sabittir; değiştirilmesi rota/şarj determinizmini bozar.
- **Komutlar:** `applyCommands` retlerde hem ret listesi döndürür hem COMMAND_REJECTED olayı yazar; kimse sessizce düşürülmez.
- **Satır bütçesi:** adım motoru (`step.ts`) büyürse bölünmeden sistem dosyalarına ayrılır (AGENTS §4); her modül ~100-250 satır.
- **Doğrulama:** bu modüldeki her davranış birim testli olmalı; `npx vitest run tests/unit/sim.test.ts tests/unit/golden.test.ts` hız geri besleme zincirdir.
