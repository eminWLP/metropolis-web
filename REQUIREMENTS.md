# REQUIREMENTS.md

Durum: **v0.1** · Bu belge ajanca yazıldı (sahip yetkisi: `PROJECT_STATE.md` §6.1); sahibin önceki oturum orijinali iletilirse onun metni geçerli olur ve bu sürüm gözden geçirilir.

## 1. Etiket sistemi

**Kapsam etiketi (T1/D-015 düzeltmesi — iki ayrı kavram):**

| Etiket | Anlamı |
|---|---|
| **M** | Dikey dilim (M1–M8): ROADMAP M8 çıkış ölçütlerini karşılamak için şart |
| **S** | MVP çıkışı = dikey dilim **+ ilk genişleme dalgası** (M9+ ilk sıra) |
| **C** | Sonraki fazlar (derinlik, dünya, ekonomi, duyusal) |
| **W** | Cila / isteğe bağlı |

**Kritiklik merdiveni (P1..P6):**

| Seviye | Anlamı | Referans örnek |
|---|---|---|
| P1 | Dünya temeli; yoksa sim/kurulum çalışmaz | Haneler (D-008 P1), yol/zon |
| P2 | Kritik sistem | Ekonomi, talep, hizmet ağı |
| P3 | Görünür sözleşme; iskeletten itibaren yerleşir, MVP sonuna dek tamamlanır | `Explain` (ARCHITECTURE §5) |
| P4 | Yardımcı düzeltme | Ayarlar, klavye |
| P5 | Genişleme derinliği | Yeni faz özellikleri |
| P6 | Cila | Lazy ajan detay davranışı (D-008 P6) |

## 2. İşlevsel gereksinimler (FR)

| ID | Ad | Kapsam | P | Milestone | Ölçüt (kabul tanımı) |
|---|---|---|---|---|---|
| FR-TIME-001 | Zaman modeli ve hız | M | P1 | M1 | Sabit adım; 0–3× hız; SYSTEM_SPEC §1 |
| FR-TIME-002 | Mevsim/hava parametreleri | C | P5 | M9+ | Config'te tanımlı, dikey dilimde kullanılmaz (T7) |
| FR-TIME-003 | Afetler | C | P5 | Sonraki faz | Özellik bayrağı kapalı; SYSTEM_SPEC §11 |
| FR-MAP-001 | Seed'li arazi | M | P1 | M2 | Aynı seed → aynı yükseklik matrisi |
| FR-CAM-001 | Orbit kamera | M | P1 | M2 | Zoom/döndür/harita sınırı; takılmadan çalışır |
| FR-CAM-002 | Sokak seviyesi kamera | C | P5 | Sonraki faz | — |
| FR-CAM-003 | Fotoğraf modu | C | P6 | Duyusal faz | UI gizleme + serbest kamera |
| FR-ROAD-001 | Yol çizim + ghost | M | P1 | M3 | Ghost, maliyet, "geçersiz — neden" tooltip (D-013) |
| FR-ROAD-002 | Sokak/Cadde ve yıkım | M | P1 | M3 | İki tipolt; yıkım komutu |
| FR-ROAD-003 | Kavşak ve akış | M | P1 | M3 | Tıkanıklık hız degrade eder (SYSTEM_SPEC §4) |
| FR-ROAD-004 | Grid/köprü/tünel | C | P5 | Dünya fazı | — |
| FR-ROAD-005 | Yol grafi erişim doğrulama | M | P1 | M3 | Erişimsiz hücre `no_road_access` explain döner |
| FR-ZONE-001 | Zonlama | M | P1 | M4 | 6 zon; fill/marquee/paint; sağ tık silme |
| FR-BLD-001 | Bina büyüme | M | P1 | M6 | Yalnız yol+zonla ilk 100 nüfus; k = min(5, ⌊D/20⌋) |
| FR-BLD-002 | Yaşam döngüsü | M | P1 | M6 | İnşaat/seviye/terk/yıkım testli (TESTING §2) |
| FR-BLD-003 | Signature binalar | C | P5 | Dünya fazı | — |
| FR-UTIL-001 | Elektrik ve su | M | P1 | M5 | Şebeke grafı; kesinti etkisi (SYSTEM_SPEC §8) |
| FR-UTIL-002 | Çöp | M | P2 | M5 | Üretim/toplama/birikim cezası |
| FR-SVC-001 | Hizmetler + kapsama | M | P1 | M5 | 5 hizmet; isokron; problem rozeti |
| FR-SVC-002 | Hizmet yükseltmeleri | S | P5 | MVP genişlemesi | Tier başına kapasite artışı |
| FR-CIT-001 | Haneler, göç, iş | M | P1 | M6 | Hane birincil birim (D-008); program seed §9 |
| FR-CIT-002 | Takip edilen vatandaş | M | P4 | M7 | Günlük kayıt + panel (C15); 7 günlük türevli program kaydı tamam (2026-10-19, `core/program.ts` + `ui/CitizenPanel.tsx`) |
| FR-CIT-003 | Mutluluk metrik | M | P2 | M6 | Fiilen aralık [26,88] (SYSTEM_SPEC §9) |
| FR-CIT-004 | Mahalle Panosu | S | P5 | MVP genişlemesi | Özgün sosyal akış |
| FR-ECO-001 | RCI talep | M | P2 | M6 | Oransal terimler (T9); explain kaydı |
| FR-ECO-002 | Bütçe/vergi/kredi | M | P2 | M6 | Sübvansiyonsuz döküm (D-009) |
| FR-ECO-003 | Üretim zinciri + ticaret | C | P5 | Ekonomi fazı | Ürün erişim ağırlığı config'e girer (T5 sonrası) |
| FR-ECO-004 | Politikalar | S | P4 | MVP genişlemesi | 3 politika (DESIGN_LANGUAGE §6.8; T6) |
| FR-INFO-001 | Info view altyapı + 3 view | M | P3 | M7 | Elektrik/Su/Arazi Değeri katmanı uygulanmış; palet/kontrast denetimi de tamam (2026-10-19); kalan view'lar D-015 genişlemesi |
| FR-INFO-002 | Isı haritası + legend | M | P3 | M7 | Üç katmanda renk legend'i var; erişilebilir palet + kontrast denetimi testli (2026-10-19, `infoPalette.test.ts`) |
| FR-INFO-003 | 12 info view | S | P3 | MVP genişlemesi | Kalan 9 view; DESIGN_LANGUAGE §6.12 |
| FR-PROG-001 | 3 milestone + mini ağaç | M | P4 | M7 | Koşullar config + explain; 3 milestone tamam, non-sticky türev (2026-10-19, `sim/milestones.ts`) |
| FR-PROG-002 | 8 milestone ağaç | S | P5 | MVP genişlemesi | — |
| FR-SAVE-001 | Otomatik kayıt | M | P2 | M7 | IndexedDB + dosya içe/dışa |
| FR-SAVE-002 | Bozuk kayıt güvenliği | M | P2 | M7 | Şema doğrulama; etkilenmez (SECURITY §2) |
| FR-SAVE-003 | Kaydet-yükle birebir | M | P1 | M7 | Hash eşitliği (TESTING §2) |
| FR-UI-001 | Araç çubuğu + durum makinesi | M | P1 | M3 | DESIGN_LANGUAGE §5.1 |
| FR-UI-002 | HUD metrikleri "neden" | M | P3 | M6 | Tüm HUD öğeleri tıklamada faktör listesi |
| FR-UI-003 | Genel `Explain` bileşeni | M | P3 | M6 | Tüm metriklerde yeniden kullanılır |
| FR-UI-004 | i18n TR/EN | M | P3 | M7 | Eksik anahtar derleme hatası |
| FR-UI-005 | Klavye kısayolları | C | P4 | M9+ | Ayar entegrasyonu; kendi tasarımımız |
| FR-AUD | Ses ve uyaranlı müzik | C | P6 | Duyusal faz | WebAudio prosedürel; hazır varlık yok |
| FR-ONL-001 | Bulut kayıt | C | P5 | Çevrimiçi faz (D-002 b) | SERVER tarafı doğrulama (SECURITY §10) |
| FR-ONL-002 | Paylaşılabilir şehir | C | P5 | Çevrimiçi faz | Tahmin edilemez kimlik |
| FR-ONL-003 | İnternet çok oyunculu ortak şehir | C | P1 | M9 | Farklı ağlardaki en az iki oyuncu aynı sunucu otoriteli şehre katılır; doğrulanmış komutlar ortak sırada uygulanır; bağlantı kopması sonrası yeniden eşitleme yapılır. **Yerel iki-browser E2E ve reconnect snapshot UI'sı var; farklı ağ deployment/latency kabulü açık.** |
| FR-ONL-004 | Oda ve davet akışı | C | P2 | M9 | Oda oluştur/katıl/ayrıl, özel davet kodu, erişim yetkisi ve oda ömrü. **Browser UI + iki kişilik oda prototipi var; production auth/kalıcı oda açık.** |
| FR-ONL-005 | İnternet dağıtımı ve düşük maliyet hedefi | C | P2 | M9 | Ücretsiz geliştirme/prototip yolu; üretim barındırma/ölçek maliyeti ölçülür ve açıkça raporlanır. **Render free blueprint hazır; gerçek dış ağ dağıtımı henüz yapılmadı.** |

## 3. İşlevsel olmayan gereksinimler (NFR)

| ID | Ad | Kapsam | Ölçüt |
|---|---|---|---|
| NFR-DET-001 | Determinizm | M | Aynı seed + komut → aynı hash; altın-seed (TESTING §2) |
| NFR-PERF-001 | Görüntü yeterliği | M | 60 FPS hedef, asgari 30; render ≤9 ms; UI ≤2 ms (TESTING §7, D-014 cihaz) |
| NFR-PERF-002 | Sim yenilenme bütçesi | M | Sim adım ≤8 ms @50 bin; ana iş parçacığı ≤1 ms/kare (D-005 Worker) |
| NFR-OBS-001 | Geliştirici HUD | M | Sim ms, render ms, draw call, üçgen, bellek, hash (ARCHITECTURE §11) |
| NFR-MAINT-001 | Kod sürdürülebilirliği | M | Katman sınırları dependency-cruiser; DOSYA bütçesi ~100–250 satır (AGENTS §4) |
| NFR-A11Y-001 | Erişilebilirlik | M | Kontrast ≥4,5:1; klavye; `prefers-reduced-motion` — klavye gezinme + odak halkası + live region + reduced-motion E2E testli (2026-10-19, `accessibility.spec.ts`); FR-UI-005 kısayollar M9+ |
| NFR-COMP-001 | Tarayıcı uyumu | M | Chrome/Edge/Firefox son 2; WebGL2 yoksa anlaşılır hata |
| NFR-LIC-001 | Lisans/IP denetimi | M | ASSETS_LICENSES defteri + `ip:check` CI |
| NFR-SEC-001 | Şifre ve girdi güvenliği | M | SECURITY §2/§3 kontrolleri kodla zorlanmalı |

## 4. Kapsam haritası (özet)

| Kilometre taşı | Öne çıkan gereksinimler |
|---|---|
| M0 | NFR-MAINT-001 iskelet, NFR-LIC-001 hattı |
| M1 | FR-TIME-001, NFR-DET-001, NFR-PERF-002 |
| M2 | FR-MAP-001, FR-CAM-001, NFR-PERF-001 ilk ölçüm |
| M3 | FR-ROAD-001/002/003/005, FR-UI-001 |
| M4 | FR-ZONE-001 |
| M5 | FR-UTIL-001/002, FR-SVC-001 |
| M6 | FR-BLD-001/002, FR-CIT-001/003, FR-ECO-001/002, FR-UI-002/003 |
| M7 | FR-SAVE-001/002/003, FR-INFO-001/002, FR-PROG-001, FR-CIT-002, FR-UI-004, NFRSEC-001 |
| M8 | Tüm M etiketli maddelerin birlikte doğrulaması (TESTING §7) |

Değişim kuralı: kapsam etiketi yalnız DECISIONS boyunca değişir (gerekçe kayıtlı); kritiklik tertibi ölçümfe çıkalabilir.

## 5. Ürün vizyonu ve sınırlar

Ürün hedefi internet üzerinden arkadaşlarla birlikte oynanan, tarayıcı tabanlı şehir kurma oyunudur. Oyuncular aynı dünyada yol, imar, hizmet ve bütçe kararlarını paylaşır. Mevcut uygulama tek oyunculu geliştirme dilimidir; FR-ONL-003..005 sonraki çevrimiçi milestone'da uygulanır. Herhangi bir mevcut oyunun kodunu, paketlerini, ağ trafiğini, varlıklarını veya marka sunumunu tersine mühendislikle elde etmek kapsam dışıdır; özgün sim ve ağ sözleşmeleri geliştirilir (D-003).
