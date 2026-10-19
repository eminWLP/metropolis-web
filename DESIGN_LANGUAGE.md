# DESIGN_LANGUAGE.md

Durum: **v0.1** · Bu belge ajanca yazıldı (sahip yetkisi: `PROJECT_STATE.md` §6.1). Sahibin önceki oturum metni iletirse bu sürümle birleştirilir. **Görüntü kalitesi stratejisi kendi özgün analizimizdir:** her kanca `TESTING.md` §7 bütçe satırına bağlıdır; ölçülmemiş hiçbir lever "karşılandı" sayılmaz.

**Kimlik ilkesi:** CS2'den alınan yalnız `ilhamdır` (kavram düzeyi); görsel kimlik özüdür (D-003). Bu belgeye yeni CS2 iddiası girmiştir — doğrulama kaydı yalnız `PROJECT_STATE.md` §3'tedir.

## 1. Görsel kimlik — "Sıcak Verimli Kent"

- Ton: yaz ikindisi ışığı; tozlu pastel yüzeyler (beton, tuğla, kiremit) üzerine doygun ikili aksan (asfalt grisi üzerinde turuncu ve teal).
- Şekil dili: alçak poligon, düz yüzey, keskin silüet; ayrıntı dayatması yerine **okunur değişkenlik** (kat sayısı, çatı tipi, cephe vurgusu bir binayı ayırt eder).
- Malzeme ayrımı renk ve gölge ile; doku süsü yok. Tüm binalar tek küçük paylaşılan atlas kullanır (§9 bütçe).

## 2. Kamera ve ölçek

- Varsayılan: eğik kuşbakışı orbit kamera; 16×16 başlangıç haritasında 36 birim kadraj mesafesi; zoom üç seviye (şehir, mahalle, yakın — mesafe eşikleri config'te); harita sınırında yumuşak durdurma.
- Sokak seviyesi kamera sonraki faz (FR-CAM-002); fotoğraf modu FR-CAM-003.

## 3. Görüntü kalitesi stratejisi (kancalar)

### 3.1 Renk hattı
- Çıktı sRGB; tonemapping ACESFilmic; exposure config'te. Bu iki ayar, maliyeti neredeyse sıfırken prosedürel içeriğe "ışık bütünlüğü" kazandırır.

### 3.2 Binalar (LOD zinciri)
- Yakın: gerçek mesh (taban + kat modülleri + üç çatı tipi).
- Orta: katlar birleştirilmiş daha basit mesh.
- Uzak: instanced kutu silüet + çatı rengi (impostor); mesafe eşikleri config.
- Cephe çeşitliliği vertex color ile; tek 1024 px paylaşılan atlas; gece pencere emissive (paylaşılan doku + saat eğrisi).
- **Mevcut M4–M8 prototipi:** D-029 kapsamındaki prosedürel, tek geometri vertex renkli cepheler ve tür/seviye/durum instanced batch'i. Atlas, LOD zinciri ve emissive pencereler gelecek görsel derinlik işidir; bu prototip onları henüz uygulamaz.

### 3.3 Işık
- Tek yönlü Güneş + hemisphere dolgu; gölge tek 2048 harita, kameraya bağlı odak; 2 kaskad M2'de ölçülür (hedef ≤1,5 ms; aşılırsa tek kaskad + mesafe kısıtı).
- Gün/gece: elevation/azimuth eğrisi config LUT'tadır (SYSTEM_SPEC §2 determinizmi; anında fonksiyon hesabı yok).

### 3.4 Atmosfer
- Uzak mesafede fog ve doygunluk düşüşü; silüet katmanları şehri derin gösterir. Vignette veya dramatik post şişirmesi yok.

### 3.5 Araç ve yaya
- Instanced kozmetik ajanlar; akıştan örneklenir; yakın seviyede tip/renk, uzakta nokta. LOD eşikleri config'te.

### 3.6 Su/yeşil/dağ
- Düşük poligon + gradient; dalga animasyonu sonraki faz. Yeşil alanlar tek instanced küme mesh.

### 3.7 Post-processing
- Bloom yalnız "İyi" kalitesinde ve düşük eşikle (her yerde bloom yasak); FXAA tüm kalitelerde; SSAO M2 ölçümünde değerlendirilir (bütçe altındaysa "İyi"de kalıcı).

### 3.8 Kalite presetleri (Otomatik / İyi / Dengeli / Hızlı)
- Otomatik: ilk FPS örneklemesine göre seçim; kullanıcı seçimi override edilir.
- Tüm presetler aynı sim sonucunu verir; render kalitesi değişir, determinizm etkilenmez.

## 4. UI dili

- Paneller: düz yarı saydam koyu zemin + 12 px radius; **backdrop-filter kullanılmaz** (GPU maliyeti; bilinçli karar).
- Tıklanabilir hedefler ≥32 px; ikon + metin ikilisi; ESC ve sağ tık her araçta iptal.
- Komut kimliği aynıysa tekrar gönderim idempotenttir (UI komut üretir, sim doğrular; D-006).
- Üst sağda durum çubuğu (C1) ve tek info view menüsü (C5) — önceki [?] sorusunun çözümü kendi kararımızla yapıldı (§12).

### 4.3 Bileşen listesi (C1–C18)

| ID | Bileşen | Not |
|---|---|---|
| C1 | Üst durum çubuğu | Para/tarih/nüfus/hız |
| C2 | RCI talep çubuğu | + Explain |
| C3 | Araç çubuğu | Kategoriler; rakam kısayolları FR-UI-005'te |
| C4 | Ghost önizleme + neden tooltip | FR-ROAD-001 |
| C5 | Info view menüsü | M'de 3, MVP genişlemesinde 12 giriş |
| C6 | Bina/hücre denetçisi | Seçim paneli + explain |
| C7 | Hizmet kapsama paneli | Problem rozetleri |
| C8 | Bütçe penceresi | Gelir-gider dökümü |
| C9 | Mutluluk/istatistik paneli | Fiilen aralık gösterimi |
| C10 | Politikalar penceresi | MVP genişlemesi (§6.8) |
| C11 | Gelişim ağacı | Milestone koşulları; şehir paneli Gelişim bölümü iddia listesiyle (2026-10-19, FR-PROG-001) |
| C12 | Kaydet/yükle menüsü | Otomatik kayıt listesi |
| C13 | Ayarlar | Grafik/ses/i18n/erişilebilirlik |
| C14 | Bildirim akışı | Kümelenme kuralı TESTING §3 |
| C15 | Takip edilen vatandaş paneli | FR-CIT-002; select + 7 günlük program kaydı (2026-10-19, `ui/CitizenPanel.tsx`) |
| C16 | Onboarding katmanı | 5 görev |
| C17 | Toast | Otomatik kayıt bildirimi dahil |
| C18 | Geliştirici HUD | NFR-OBS-001 |

### 4.4 Token'lar

| Token | Değer |
|---|---|
| `--bg-panel` | #101317 @ %88 |
| `--ink` | #E8E4DA |
| `--accent` | #E8722C |
| `--accent-2` | #2CC7B2 |
| `--zone-r / -c / -i / -o` | #7BB661 / #4C7FBE / #D9A03C / #8A6FB8 |
| `--risk-high / -mid / -low` | #C64756 / #E0B04B / #5F9E6E |
| radius | 12 panel · 8 düğme |
| spacing | 4 / 8 / 12 |
| yazı yığını | sistem yazarı (Segoe UI / Roboto tarzı stack); web fontu kararı M9+ |

Kural: semantik renk yalnız token'dan gelir; sahne rengi UI'da yeniden kodlanmaz.

### 4.7 Onboarding (C16)

İlk oturumda 5 görev: (1) ilk yol, (2) zon dolgusu, (3) elektrik santrali, (4) sağlık hizmeti yerleşimi, (5) şehir durumu/göç izlemi. Her görevin "neden" açıklaması vardır; atlama her zaman açıktır. İlk dört görev snapshot'taki gerçek yol/zon/hizmet verisiyle ilerler. Rehber tercihi tarayıcıda saklanır; sim durumuna etki etmez.

**Uygulama durumu (2026-10-19):** İlk oturum rehberi uygulanmıştır (`src/ui/onboardingPanel.ts`); ilk yol, zon, santral, sağlık hizmeti ve şehir durumu paneli sıralı olarak izlenir.

## 5. Araç durum makinesi

`idle → tool(seçildi) → aim(ghost) → commit | cancel`.

- Geçersiz hedefte ghost yarı saydam kırmızı; neden balon C4'te; sim reddiyeti `explain` alanıyla gösterilir (D-013: ön-onay ana iş parçacığında, nihai karar sim'de).
- Çift tıklama ile araç kilidi durumu TESTING'de test edilir.

## 6. İçerik kapsamı

### 6.3 Talep faktörleri (T3 çözümü)
Faktör listesi burada **tutulmaz**; sim davranışının ana kaynağı `SYSTEM_SPEC.md` §5'tir. Burada yalnız HUD gösterim sırası tanımlıdır: pozitif terimler üstte, negatif terimler altta, işaret ikonlarıyla.

### 6.8 Politikalar (T6 / D-015)
- Dikey dilimde politika yok; MVP genişlemesinde üç: (1) Yeşil Şebeke — çevre cezası -, elektrik maliyeti +; (2) Toplu Taşıma Teşviği — kavşak cezası -, bakım +; (3) Yeşil Alan Bakımı — çekicilik +, bakım +. Tüm etkiler config'te.

### 6.12 Info view listesi — 12 (MVP genişlemesi)

Elektrik · Su · Arazi Değeri · Kirlilik · Trafik Yoğunluğu · Hizmet Kapsaması · Mutluluk · Nüfus Yoğunluğu · Zon Talebi · Çöp Birikimi · Borç Durumu · Gelişim İzleme — ilk üçü dikey dilimde (M7) gelir. Liste kendi kararımızdır (CS2 listesinin kopyası değildir).

**Zon hücre derinliği:** çözüldü — hücre 80 m, tek derinlik, alt-parsel yok (SYSTEM_SPEC §3).

**Uygulama durumu (2026-10-19):** Elektrik, su ve arazi değeri bilgi görünümleri hücre katmanı + renk legend'iyle uygulandı. Arazi değeri D-028'deki özgün görsel puandır. **Palet ve kontrast denetimi kapatıldı:** renkler `render/infoPalette.ts`'te tek doğruluk kaynağıdır (legend + overlay paylaşır, legend sınırları eklendi); WCAG kontrast ve Machado (2009) dichromasi benzetimi `tests/unit/infoPalette.test.ts` ile ölçülür (FR-INFO-002). Kalan bilgi görünümleri (12 listenin geri kalanı) D-015 genişleme dalgasındadır; tam erişilebilirlik denetimi (klavye/dar ekran) açıktır.

## 7. Erişilebilirlik

- Isı haritası rampaları renk körü benzetiminde gözden geçirilir; legend zorunlu (FR-INFO-002).
- Kontrast ≥4,5:1 otomatik denetim (TESTING §5); `prefers-reduced-motion` varsa animasyon süresi 0.

## 8. Ses (FR-AUD, sonraki faz)

- WebAudio prosedürel: araç, şantiye ve bildirim efektleri; esas müzik şeridi ambiyans katmanı; ses seviyeleri config (otomatik çalma yok — SECURITY §5).

## 9. Performans bütçeleri

| Metrik | Hedef | Ölçüm |
|---|---|---|
| Render | ≤9 ms | TESTING §7 |
| UI | ≤2 ms | TESTING §7 |
| Sim adım | ≤8 ms @50 bin | TESTING §7 |
| Draw call / üçgen | ≤500 / ≤2–3 M | renderer istatistiği |
| Bellek | Sekme ≤1 GB; doku ≤256 MB | Tarayıcı ölçümü |
| İlk yükleme | ≤15 MB gzip | Üretim derlemesi |
| Kayıt boyutu | ≤5 MB @50k | Sentetik kayıt |
| Gölge | ≤1,5 ms (2 kaskad) | M2 ölçümü |

Bu tablodaki hiçbir hedef, ölçülmüş değer olmadan "karşılandı" yazılmaz (AGENTS §1.5).

## 10. Dikey dilim çıkış ölçütleri (M8)

1. Boş haritadan **1000 nüfus ≤10 oyun günü @1×** (T2 sabitlemesi).
2. **5 bin bina @60 FPS**, hedef cihaz profili D-014.
3. **Kaydet-yükle sonrası hash birebir** (NFR-DET-001).
4. **Tüm HUD metrikleri "neden" gösteriyor** (FR-UI-002/003).

## 11. IP çizgileri

- Yasak ad taraması `scripts/ip-check` CI'da (`TESTING.md` §6; belgeler hariç kaynak/asset/yazı).
- [?] etiketli CS2 davranışı kod veya dengeye girmez; [T] ikincil kaynakla doğrulanır (PROJECT_STATE §3).
- Çözülmüş (ripped/decompiled) CS2 içerik yok; "ilham" yalnız kavram düzeyinde; isimlendirmeler özgündür.

## 12. [?] sorularının durumu (kendi kararlarımızla çözüldü)

| Eski soru | Çözüm |
|---|---|
| Üst-sağ HUD ve info view erişimi | C1 üst çubuk + tek C5 menüsü |
| Tam info view listesi | §6.12 (12 liste, bizim seçim) |
| Zon hücre derinliği | 80 m tek derinlik (SYSTEM_SPEC §3) |

Yeni [?] soru göründüğünde önce PROJECT_STATE §6'ya yazılır; çözüm kanıtlanmadan koda giremez.
