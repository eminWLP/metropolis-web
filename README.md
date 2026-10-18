# Metropolis Web

Tarayıcıda çalışan, Cities: Skylines II'den **ilham alan** (birebir kopya değil, özgün kimlikli) şehir kurma oyunu. MVP sunucusuz tek oyunculudur; deterministik simülasyon Web Worker'da çalışır.

| | |
|---|---|
| Durum | Belgeler tamam (12/12 diskte); **M0 iskele aşamasındayken kod başlıyor** |
| Teknoloji | TypeScript strict + Vite · three.js (M2) · Preact + signals (M4 UI) · Vitest · Playwright |
| Sim | Deterministik, sabit 100 ms adım; ayrıntı `SYSTEM_SPEC.md` |
| Çok oyunculu | MVP'de yok (D-002 fazlı); bulut fazı M9+ |
| Lisans | Kendi kodu + üçüncü taraf kayıtları `ASSETS_LICENSES.md` (M0) |

## Belgeler (okuma sırası)

1. `AGENTS.md` — ajan kılavuzu/çalışma kuralları
2. `PROJECT_STATE.md` — canlı durum
3. `SYSTEM_SPEC.md` — sim davranış sözleşmesi
4. `ARCHITECTURE.md` — katmanlar, iş parçaları, veri akışı
5. `REQUIREMENTS.md` — FR/NFR gereksinimler ve etiketler
6. `DESIGN_LANGUAGE.md` — görüntü kalitesi stratejisi + UI bileşenleri
7. `TESTING.md` — doğrulama stratejisi ve bütçeler
8. `SECURITY.md` — güvenlik kuralları
9. `DECISIONS.md` — karar logu
10. `ROADMAP.md` — M0–M8 kilometre taşları
11. `AI_DEVELOPMENT.md` — ajan görev akışı
12. `INTERFACES.md` / `CHANGELOG.md` — ilk kodla açılacak

## Geliştirme (M0'dan sonra)

```bash
npm install        # bağımlılıklar
npm run dev        # geliştirme sunucusu
npm run typecheck  # TS strict denetimi
npm run lint       # ESLint + katman denetimi (dependency-cruiser)
npm run test       # Vitest
npm run build      # üretim derlemesi (dist/)
npm run ip:check   # yasak ad taraması (IP koruması)
```

## Kurallar

- Kod tanımlayıcıları İngilizce; dokümanlar/kullanıcı metinleri Türkçe; commit mesajı Türkçe.
- CS2/Paradox markası, görüntüsü veya çözülmüş içeriği projeye girmez (`scripts/ip-check` denetler).
- Ajanlar çalışmaya başlamadan önce `AGENTS.md` ve `PROJECT_STATE.md` okumak zorundadır.
