# Metropolis Web

Tarayıcıda çalışan, özgün kimlikli çevrimiçi ortak şehir kurma oyunu. Uzun vadeli hedef farklı ağlardaki oyuncuların aynı şehri kurup yönetmesidir. Mevcut oyun UI'ı tek oyunculu dilimidir; ayrı Node WebSocket sunucu prototipi mevcut ama UI ile henüz birleşmedi. Cities: Skylines II veya başka bir oyunun markalı/çözümlenmiş içeriği, kodu ya da protokolü kullanılmaz.

| | |
|---|---|
| Durum | M0–M6 sim çekirdeği; M7 yerel kayıt + elektrik/su/arazi değeri harita görünümleri kısmi; M9 browser lobby ve ortak oda sim aynası var |
| Teknoloji | TypeScript strict + Vite · three.js (M2) · Preact + signals (M4 UI) · Vitest · Playwright |
| Sim | Deterministik, sabit 100 ms adım; ayrıntı `SYSTEM_SPEC.md` |
| Çok oyunculu | M9: Node sunucu, 2 kişilik oda, sıralı komut, reconnect snapshot ve browser lobby; internet TLS deployment, production auth ve kalıcı oda açık (D-025) |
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

## Hızlı başlatma (Windows)

Masaüstündeki **Metropolis Web** kısayolu arayüzü (`http://localhost:5173`) ve oda sunucusunu (`127.0.0.1:8787`) başlatır, sağlık kontrollerinden sonra tarayıcıyı açar. Geliştirme konsolları ayrı pencerelerde görünür; uygulamayı kapatırken ikisini de kapatın. İlk çalıştırmada eksik npm paketleri `package-lock.json` üzerinden `npm ci` ile yüklenir.

Kısayol `start-metropolis.ps1` dosyasını çağırır. Node.js ve npm ücretsizdir; bu yerel başlatma adımı ücretli bir servis veya bulut hesabı kullanmaz. Farklı ağlardaki oyunculara internet üzerinden sunmak için ücretsiz bir host/domain yolu ayrıca kurulup doğrulanmalıdır.

## Ücretsiz internet prototipi

`render.yaml`, tek bir Render Free Node web service'i için blueprint'tir. Tek servis hem derlenmiş UI'ı hem WebSocket'i sunar; `onrender.com` alt alan adı ve TLS kullanıldığı için özel alan adı ya da ek proxy gerekmez. Kaynak kodunu bir Git sağlayıcısına gönderip Render'da **New Blueprint** ile depoyu bağlayın; ücretli plan, veritabanı veya custom domain eklemeyin. Oyun sunucusu `PORT` üzerinden dinler, `GAME_SAME_ORIGIN` yalnız aynı hosttan gelen browser WebSocket bağlantısını kabul eder.

## Şehir kaydı

Yerel şehir IndexedDB'ye oyun günü başına otomatik kaydedilir. Ekranın sağ altındaki **Şimdi kaydet**, **Dosyaya aktar** ve **Dosyadan yükle** düğmeleriyle kaydı yönetebilirsin. İçe aktarılan dosya worker'da yüklenmeden önce şema ve boyut denetiminden geçer. Tek kayıt yuvası bu prototipin sınırıdır; çevrimiçi oda state'i sunucuda tutulur ve istemcinin yerel otomatik kaydına kopyalanmaz.

Harita sol-altındaki **Bilgi görünümü** düğmeleri elektrik ve su bağlantısını hücre renkleriyle, Arazi Değeri ise özgün ve görsel amaçlı 25–100 puan tahminini gösterir. Arazi puanı yol erişimi, çalışan altyapı ve yakın hizmet türlerinden türetilir; sim ekonomisini veya hash'i etkilemez. Kaynak santral veya pompa yokken elektrik/su paneli bu kaynağın simde kısıt olarak çalışmadığını belirtir.

Proje ve yerel geliştirme akışı ücretsiz araçlara dayanır. İnternet üzerinden çok oyunculu prototip için `render.yaml` ücretsiz katmanı hedefler; gerçek deployment henüz yapılmadı ve ücretsiz planların kota/uyku sınırları vardır. Ücretli servis veya ödeme yöntemi eklemeyin.

Render free kullanımı workspace başına aylık toplam 750 instance saatiyle sınırlıdır ve hizmet 15 dakika inbound HTTP/WebSocket etkinliği olmazsa uyur. Oyun istemcisi açık WS bağlantısında 60 saniyede bir heartbeat yollar. Kota ve build/bandwidth sınırları aşılırsa ödeme yöntemi eklemeyin; Render belgelerine göre ödeme yöntemi yoksa servis ücretlendirilmek yerine devre dışı kalır. Oda durumu bellektedir, servis yeniden başlarsa şehir sıfırlanır. Bu ücretsiz prototip yolu production SLA veya kalıcı kayıt sunmaz. Ayrıntılar: [free plan](https://render.com/docs/free), [WebSocket](https://render.com/docs/websocket), [billing FAQ](https://render.com/docs/faq).

Çevrimiçi sunucu prototipini ikinci terminalde çalıştır:

```bash
npm run server      # 127.0.0.1:8787; sağlık: /health; WebSocket: /multiplayer
```

Uzak arabirim varsayılan olarak kapalıdır. Yerel prototip dışında çalıştırmak için reverse proxy/TLS ve açık origin listesi gerekir: `GAME_HOST=0.0.0.0`, `GAME_ALLOW_REMOTE=true`, `GAME_ALLOWED_ORIGINS=https://oyun.example`. Bu sunucu henüz production hizmeti değildir.

## Kurallar

- Kod tanımlayıcıları İngilizce; dokümanlar/kullanıcı metinleri Türkçe; commit mesajı Türkçe.
- CS2/Paradox markası, görüntüsü veya çözülmüş içeriği projeye girmez (`scripts/ip-check` denetler).
- Ajanlar çalışmaya başlamadan önce `AGENTS.md` ve `PROJECT_STATE.md` okumak zorundadır.
