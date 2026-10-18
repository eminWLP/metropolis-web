# AI_DEVELOPMENT.md — Yapay Zeka Ajanlarıyla Geliştirme Protokolü

Durum: **v0.1** · Bu dosya ajanca yazıldı (sahip yetkisi: `PROJECT_STATE.md` §6.1). Bu dosyada okuyan her ajan — kimliği/model fark etmeksizin — aynı kurallara bağlıdır.

**Sahibin açık direk kuralları (2026-10-18):** her adım düşünülmüş olacak; %100 eminlik ve kanıt olmadan işlem yapılmayacak. Bu dosya o direğin süreçteki uygulamasıdır.

## 1. Oturum akışı (her ajan, her oturum)

1. `PROJECT_STATE.md` okunur — nerede duruyor, ne bekleniyor.
2. Dokunulacak dosyaların **tamamı** okunur; çağıranlar/çağrılanlar görülür.
3. Önemsiz olmayan işte 2–6 adımlık numaralı plan yazılır; iki yol varsa takas gösterilir.
4. Uygulama küçük, mantıksal tek gruplar hâlinde yapılır.
5. Doğrulama (§4) çalıştırılır; başarısızsa §6 protokolü.
6. `PROJECT_STATE.md` güncellenir; rapor GERÇEK SONUÇ etiketleriyle verilir.

## 2. Planlama disiplini

- Mimari takas, ölümcül risk, kapsamı şişiren ekleme = sahibe sorulur; kalan durumda tek satır varsayım belirtilip devam edilir.
- Depoda mevcut yardımcı varsa yeniden icat edilmez; referans verilen dosya/anahtar önce doğrulanır.
- Kapsam daraltma yasağı: dört özellikten üçünü sessizce yapmak yok; yapılamıyorsa gerekçesiyle raporlanır.

## 3. Uygulama kuralları

- `AGENTS.md` §4–§7 + `ARCHITECTURE.md` §3 katman tablosuna tam uyum.
- Sim değişikliği determinizm zincirini etkiliyorsa `SYSTEM_SPEC.md` §2 maddeleri yeniden okunur; hash dosyası güncellemesi gerekçesiz katılmaz.
- Yeni bağımlılık çözülmez: önce gerekçe DECISIONS + lisans defteri, sonra kurulum.
- Geçici yorum (`TODO`, stub) bırakılmaz; istisnada gerekçe oturum raporunda.

## 4. Doğrulama (tamamlanma kanıtı)

| Numara | Ne | Komut | Kabul |
|---|---|---|---|
| 1 | Tip | `npm run typecheck` | exit 0 |
| 2 | Lint + katman | `npm run lint` | exit 0 |
| 3 | Test | `npm run test` | tümü GEÇTİ; sayaç raporlanır |
| 4 | Derleme | `npm run build` | dist üretiyor; açık hata yok |
| 5 | IP tarama | `npm run ip:check` | IP_CHECK_OK |
| 6 | E2E | `npm run e2e` | tarayıcı kuruluysa çalıştı **gerçek**, değilse ÇALIŞTIRILMADI yazılır |

Hiçbir madde atlanmaz; çalıştırılamayan madde **nedeniyle birlikte** ENGELLENDİ/ÇALIŞTIRILMADI etiketi alır. UI/render/sim değişimlerinde `TESTING.md` §7 ölçümüne göre rapor eklenir.

## 5. Belge güncelleme yükümlülüğü

- Oturum sonunda `PROJECT_STATE.md` her zaman güncellenir.
- Davranış sözleşmesi değiştiyse `SYSTEM_SPEC.md` (önce) + `INTERFACES.md`/`CHANGELOG.md` (açıldığında) güncellenir.
- Karar verildiğinde `DECISIONS.md` girişi yazılır; öneri/kabul durumları net.

## 6. Hata düzeltme protokolü

1. Hatanın tamamı ve stack tamamı okunur;ilk satıra aldanmaz.
2. Hatayı yeniden üreten **başarısız bir test** önce yazılır (TESTING §9); düzeltme sonra gelir.
3. Kök neden hipotez olmadan "görelim" değişikliği yapılmaz.
4. Düzeltme sonrası **aynen o** komut tekrar çalışır; geçtiği görülür.
5. Üç hipotez sonuç vermezse durup hangi yolların elendiği raporlanır.

## 7. Halüsinasyon karşı denge

- Eğitim verisinden API/isim/bayrak çıkarımı doğrulanmadan kullanılmaz; sürüme duyarlı API'ler resmi dokümandan teyit edilir.
- [?] etiketli iddia süreçte koda girmez (AGENTS §1.3).
- "Muhtemelen geçer" ibaresi kanıt değildir; yalnız gerçek komut çıktısı kanıt olur.

## 8. Pratik pasif kurallar

- Büyük iş küçük parçalara bölünür; tek dev yanıt yerine birkaç küçük düzenleme tercih edilir.
- Durum üreten çıktı dosyalarına zaman damgası veya UUID eklenir (aynı dizine ikinci yazımda sessiz veri kaybı önlemi).
- UI metinlerinde emoji yok; ikon SVG (`src/ui/icons`).
- Kullanıcının aktif süreçleri yanlışlıkla öldürülmez; başlatılan dev sunucusunun PID'i izlenerek kapatılır.
