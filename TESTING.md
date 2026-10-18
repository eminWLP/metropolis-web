# TESTING.md

Durum: **v0.2 — strateji bağlayıcı; araç adları ARCHITECTURE onayı ile kesinleşti.** Komut/araçlar: Vitest, Playwright, ESLint + dependency-cruiser, pnpm (`ARCHITECTURE.md` §2, §12).

**Temel kural (`AGENTS.md`):** çalıştırılmamış testi "geçti" diye raporlama. Bir görev, ilgili testler **gerçekten çalıştırılıp geçmeden** tamamlanmış sayılmaz.

## 1. Test piramidi

| Katman | Araç | Ne test eder | Hız |
|---|---|---|---|
| Birim | Vitest | Saf sim kuralları, formüller, graf algoritmaları, PRNG, kayıt dönüşümleri | ms |
| Determinizm / altın-seed | Vitest | Aynı seed + komut günlüğü → aynı durum hash'i | sn |
| Dağılım | Vitest | Ajan davranış dağılımları (L6) | sn |
| Entegrasyon | Vitest (+ gerçek Worker) | Komut → sim → snapshot akışı; kayıt/yükleme | sn |
| Bileşen | Vitest + DOM ortamı | UI bileşenleri, `Explain`, i18n | sn |
| E2E | Playwright | Gerçek tarayıcıda tam akış | dk |
| Performans | Playwright + dahili profil HUD'ı | Bütçeler (§7) | dk |
| Erişilebilirlik | axe + elle denetim listesi | Kontrast, klavye, ARIA | dk |

## 2. Simülasyon testleri

- **Determinizm (NFR-DET-001):** sabit seed + sabit komut günlüğü ile N tick çalıştır; her 100 tickte hash'i altın dosyayla karşılaştır. Altın dosya yalnız **nedeni PR açıklamasında yazılıysa** güncellenir.
- **Kaydet-yükle (FR-SAVE-003):** durumu T anında kaydet → yükle → N tick ilerlet; kesintisiz N tick ile hash eşit olmalı.
- **Çapraz ortam:** aynı altın testler Chrome, Firefox ve Safari/WebKit'te çalışır (platforma bağlı matematik farkı tespiti — `SYSTEM_SPEC.md` §2).
- **Kural testleri:** her `SYSTEM_SPEC.md` kuralı (talep formülü, kapsama, seviye geçişi, terk, kapasite, tank/pompa) için sınır değer testleri. Yeni sim kuralı **testsiz eklenmez**.
- **Dağılım testleri (L6):** ölüm olaylarının gün saatlerine yayılması, yolculuk türü payları, doğum/ölüm oranları; beklenen aralıklar yapılandırmada; belirli bir saat aralığına yığılma testi başarısız olmalı.
- **Sınır durumları (`SYSTEM_SPEC.md` §15):** erişimsiz parsel, kilitli tile'da inşa, çakışan komutlar, bozuk kayıt, geride kalan sim.
- **Mülkiyet testleri (property-based):** rastgele komut dizileriyle değişmezler: bakiye tutarlılığı, graf bütünlüğü (yetim kenar yok), kimlik benzersizliği, hane üyesi ↔ ev eşleşmesi.
- **Büyük şehir ölçek testi (T9):** aynı mutlak iş açıkı yerine oran terimi; 50 bin nüfus sentetik kayıtla talep/mutluluk sapması sınırlı aralıkta kalır.

## 3. Render ve UI testleri

- **Render:** mantık (chunk üretimi, LOD seçimi, kamera sınırları) birim testlenir; görsel doğruluk için seçili sahnelerde ekran görüntüsü karşılaştırması (eşikli) — referans görüntüler yalnız **kendi çıktımızdan** üretilir, CS2 görüntüsü kullanılmaz.
- **UI:** C1–C18 kabul ölçütleri (`DESIGN_LANGUAGE.md` §4.3) bileşen/E2E testine dönüştürülür. Örnekler: talep çubuğu ≥3 faktör + öneri; kilitli öğenin nedeni her zaman görünür; aynı bildirim 30 sn içinde tekrarlanmaz; aynı tipte 20+ rozet kümelenir.
- **"Neden" kapsamı (P3):** her HUD metriği için, tıklanınca faktör listesi açıldığını doğrulayan tablo-güdümlü test.
- **i18n:** TR/EN anahtar eşitliği; eksik anahtar derleme/CI hatası; Türkçe büyük/küçük harf (İ/ı) testleri; sayı/para biçimleri.

## 4. Kayıt ve güvenlik testleri

- **Şema/migrasyon:** her şema sürümü için örnek eski kayıt dosyası depoda tutulur; yeni sürüm bunları yükler (FR-SAVE-001).
- **Bozuk girdi (fuzz):** rastgele/kısaltılmış/bozulmuş kayıt dosyaları, aşırı büyük dizi uzunlukları, sıkıştırma bombası; beklenen sonuç: güvenli reddetme, mevcut oyun etkilenmez (FR-SAVE-002, `SECURITY.md`).
- **Girdi temizliği:** şehir/vatandaş adı alanlarına HTML/script içeren değerler; arayüzde metin olarak görünmeli, çalıştırılmamalı.
- **Bağımlılık denetimi:** kilit dosyası ve bilinen açık taraması CI'da.

## 5. Erişilebilirlik ve uyumluluk

- Kontrast ≥4,5:1 (NFR-A11Y-001) otomatik; klavyeyle tam gezinme E2E; `prefers-reduced-motion` altında animasyon süresi 0.
- Isı haritası rampaları renk körü benzetimiyle gözden geçirilir; legend her zaman görünür.
- Tarayıcılar: Chrome/Edge/Firefox son 2 sürüm (NFR-COMP-001); WebGL2 yokluğunda anlaşılır hata ekranı.

## 6. Lisans ve IP denetimleri (otomatik)

- **Yasak ad taraması:** kaynak kod, varlık ve arayüz metinlerinde (belgeler hariç) CS2/Paradox/Colossal Order/Iceflake/Chirper markalarına ait adlar bulunursa CI başarısız olur. Yasak liste `AGENTS.md` §2 ve `DESIGN_LANGUAGE.md` §11–§12'den türetilir.
- **Varlık defteri:** depodaki her harici varlık/kütüphane `ASSETS_LICENSES.md`'de kayıtlı olmalı; kayıtsız dosya CI'ı kırar. (NFR-LIC-001)
- Bu denetimler hukuki güvence değildir; yayın öncesi hukuk danışmanlığı gerekir.

## 7. Performans ölçümü

Ölçülmeden "bütçe karşılandı" denmez (`AGENTS.md` §5). Ölçüm koşulları D-014 hedef cihaz profiliyle sabitlenmiştir: 4 çekirdek CPU (U serisi), dahili GPU (Intel UHD/Xe sınıfı), 8 GB RAM, 1920×1080, Chrome/Edge/Firefox son 2 sürüm; ölçüm geliştirme makinesinde davranış üzerindeki eşiklerle doğrulanır (tarayıcı profil numaraları).

| Metrik | Bütçe (`DESIGN_LANGUAGE.md` §9) | Nasıl ölçülür |
|---|---|---|
| FPS | 60 hedef, asgari 30 (tümleşik GPU) | Senaryo: 5 bin bina, kamera yörüngesi; kare süresi yüzdelikleri |
| Render süresi | ≤9 ms | Geliştirici HUD'ı / Performance API |
| UI süresi | ≤2 ms | Aynı |
| Sim adımı | ≤8 ms @ 50 bin nüfus | Worker içi zamanlayıcı; sentetik büyük şehir kaydı |
| Ana iş parçacığı sim yükü | ≤1 ms/kare | Snapshot alma maliyeti |
| Draw call / üçgen | ≤500 / ≤2–3 M | Render istatistikleri |
| Bellek | Sekme ≤1 GB; doku ≤256 MB | Tarayıcı bellek ölçümü |
| İlk yükleme | ≤15 MB gzip; ≤5 sn etkileşime hazır | Üretim derlemesi + ağ kısıtlama |
| Kayıt boyutu | ≤5 MB @ 50 bin nüfus | Sentetik kayıt |

Regresyon: sonuçlar CI'da kaydedilir; belirlenen eşiğin üstündeki bozulma uyarı verir.

## 8. Tamamlanmadan önce zorunlu doğrulama

Sırayla (`AI_DEVELOPMENT.md` §6):

1. Tip denetimi (`tsc --noEmit`, strict)
2. Lint + katman sınırı denetimi (dependency-cruiser)
3. Birim testleri (+ altın-seed)
4. İlgili entegrasyon testleri
5. UI değiştiyse: bileşen/E2E testi veya tarayıcıda elle doğrulama (nasıl yapıldığı raporda yazılır)
6. Render/sim değiştiyse: performans ölçümü
7. IP ve lisans denetimi

Raporda: **neyi çalıştırdın, sonuç ne, neyi çalıştıramadın.** Çalıştırılamayan adım "doğrulanmadı" diye yazılır.

## 9. Hata düzeltme kuralı

Hata düzeltmesi önce hatayı yeniden üreten **başarısız bir testle** başlar; düzeltme sonrası aynı test geçer ve kalıcı regresyon testi olarak kalır.

## 10. Henüz çözülmemiş

- Safari/WebKit'te Playwright ile performans ölçümünün güvenilirliği.
- Altın dosyaların depo içi boyut sınırı.
- Hedef cihaz profili bir kez gerçek ölçümle doğrulanır (M2'de ilk ölçümde gözden geçirilir).
