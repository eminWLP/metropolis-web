# src/sim — Sim çekirdeği yerel kuralları

Bu ağaç **deterministik sim'in tek sahibidir**; Worker içinde çalışır (ARCHITECTURE §3-§4).

- **Saf ve deterministik:** `Date.now()`, `Math.random()`, `performance.now()` sim mantığında yasak; zaman damgası dışarıdan (komut tiki, istek sayısı) gelir. Ölçüm (perf.test) tanısal alanda kalır, hash'e girmez.
- **Hash disiplini:** durum serileştirmesi `serialize.ts`'de tek yerde; anahtar sırası değiştirilmez — değiştirilmesi **şema değişikliğidir**: INTERFACES §3 + altın-seed test gerekçesi + CHANGELOG mutlaka güncellenir.
- **rng:** `createSimState`'in ana akışı sim adımlarında kullanılır; arazi gibi türetilmiş üretimler **kendi izole akışını** kullanır (`terrain.ts` örneği). Ana akış türetime asla harcanmaz.
- **Şebeke modeli** (`networks.ts`): bileşen/kavşak/kapasite/rota türetilmiş değer üretir — deterministiktir ama hash'e girmez; hash yalnız durumdur (serialize.ts). Komşu tarama sırası sabittir; değiştirilmesi rota determinizmini bozar.
- **Komutlar:** `applyCommands` retlerde hem ret listesi döndürür hem COMMAND_REJECTED olayı yazar; kimse sessizce düşürülmez.
- **Satır bütçesi:** adım motoru (`step.ts`) büyürse bölünmeden sistem dosyalarına ayrılır (AGENTS §4); her modül ~100-250 satır.
- **Doğrulama:** bu modüldeki her davranış birim testli olmalı; `npx vitest run tests/unit/sim.test.ts tests/unit/golden.test.ts` hız geri besleme zincirdir.
