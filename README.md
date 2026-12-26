# LAVİ Sanat Atölyesi

Konya, Meram’daki LAVİ Sanat Atölyesi için sanat galerisi, sanatçı arşivi ve yönetim paneli.
Astro (SSR) + SQLite + GSAP ile kuruldu; harici bir CMS veya veritabanı sunucusu gerekmez.

- Sanatçı: **Arzu Tüybek**
- Adres: Yenişehir, Umurbey Sk. 8D, 42090 Meram / Konya
- Instagram: [@art.by.arzu](https://www.instagram.com/art.by.arzu/)
- Telefon / WhatsApp: 0505 713 93 31
- E-posta: arzumath42@gmail.com

## Tasarım

Görsel dil **"Ufuk"**: sanatçının deniz, marina ve gün batımı resimlerinden çıkan bir tuval fikri.
Gece laciverti zemin, tuval kremi, gün batımı kızılı, altın ve turkuaz; başlıklarda Bodoni Moda,
arayüzde Archivo. Açılışta yükselen güneş, ufuk çizgisi ve suya yansıyan LAVİ yazısı; eserler
"duvar etiketi" düzeninde (numara, ad, teknik, ölçü, fiyat) sunulur. Galeri, sanatçı, atölye ve
iletişim sayfaları aynı sistemi kullanır.

Eser fotoğrafları Sanat Gezgini'ndeki Arzu Tüybek koleksiyonundan çekilmiştir:

```bash
npm run import:products
```

Komut görselleri indirir, WebP'ye çevirir ve ölçü/fiyat/teknik eşleşmesiyle eserlere bağlar.

## Hızlı başlangıç (Windows)

`baslat.cmd` dosyasına çift tıklayın. Bağımlılıkları kurar, sunucuyu açar ve tarayıcıyı
`http://localhost:4321` adresinde başlatır.

Terminalden:

```bash
npm install
npm run dev
```

- Site: http://localhost:4321
- Panel: http://localhost:4321/panel

İlk giriş bilgileri `.env` dosyasındadır (`ADMIN_EMAIL` / `ADMIN_PASSWORD`). Parolayı burada
yazmıyoruz; dosyayı açıp okuyabilirsiniz.

İlk girişten sonra **panel → Kullanıcılar** bölümünden parolayı değiştirin.

İkinci hesap (Arzu Tüybek) `.env` içindeki `ARZU_EMAIL` / `ARZU_PASSWORD` alanlarıyla oluşturulur:

```bash
npm run user:add
```

Bu komut hesap yoksa ekler, varsa parolayı ve yetkiyi günceller. Geçici parolayı ilk girişten
sonra değiştirin.

## İçerik yönetimi

Panelden yönetilenler:

| Bölüm | Ne yapar |
| --- | --- |
| Eserler | Fotoğraf yükleme, fiyat, ölçü, teknik, durum, yayın/taslak |
| Sergiler | 49 kayıtlık arşiv; açıklama ve fotoğraf ekleme |
| Etkinlikler | Gerçek etkinlik eklenince takvimde görünür |
| Yazılar | Markdown blog yazıları |
| Mesajlar | İletişim formundan gelenler; okundu/sil/yanıtla |
| Ayarlar | İletişim, metinler, çalışma saatleri, görseller, fiyat gösterimi |
| Kullanıcılar | Tam yetkili ve editör hesapları |

**Yetki farkı:** Tam yetkili hesap her şeyi yapar. Editör hesabı eser, sergi, etkinlik, yazı ve
mesajları yönetir; ayarlar ve kullanıcılar bölümünü görmez. Arzu Tüybek için editör hesabı
açabilirsiniz; ikinize de tam yetki vermek isterseniz iki hesabı da “Tam yetki” yapın.

### Fotoğraf ekleme

İki yol var:

1. **Tek tek:** Panel → Eserler → Düzenle → “Eser fotoğrafı” → dosya seç. Telefonla çekilen
   fotoğraf doğrudan yüklenebilir. Görsel otomatik olarak 640 / 1200 / 2400 px WebP’ye çevrilir,
   gereksiz meta veriler temizlenir.
2. **Toplu:** Fotoğrafları `_medya/eserler`, `_medya/atolye`, `_medya/sanatci` gibi klasörlere
   bırakın, `npm run media` çalıştırın. Hazır dosyalar `_medya/_hazir/` altında oluşur; panelden
   ilgili kayda ekleyin.

Önerilen fotoğraf ölçüsü: uzun kenar en az 1600 px. JPG, PNG, WebP ve HEIC desteklenir.

## Alan adı (domain) güncelleme

Domain alındığında **kod değişikliği gerekmez.** Tek yerden yapılır:

1. Panel → Ayarlar → **Site adresi** alanına `https://lavisanatatolyesi.com` yazın, kaydedin.
2. Ayrıca sunucudaki `.env` içine `SITE_URL=https://lavisanatatolyesi.com` ekleyin.

Bu adres canonical etiketlerde, Open Graph görsellerinde, sitemap ve robots dosyasında kullanılır.
Panel ayarı boşsa `.env` değeri geçerlidir.

## Yayına alma (kendi sunucu)

Gereksinim: Node 24+.

```bash
npm install
npm run build
PORT=4321 SITE_URL=https://lavisanatatolyesi.com npm start
```

`npm start`, `dist/server/entry.mjs` dosyasını çalıştırır. Süreci ayakta tutmak için PM2:

```bash
npm install -g pm2
pm2 start dist/server/entry.mjs --name lavi --update-env
pm2 save
pm2 startup
```

Nginx örneği:

```nginx
server {
  server_name lavisanatatolyesi.com www.lavisanatatolyesi.com;

  client_max_body_size 25m;

  location / {
    proxy_pass http://127.0.0.1:4321;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

HTTPS için Certbot: `certbot --nginx -d lavisanatatolyesi.com -d www.lavisanatatolyesi.com`.

**Yedekleme:** şu iki şey yeterli:

- `data/lavi.db` (tüm içerik ve mesajlar)
- `data/uploads/` (yüklenen görseller)

Günde bir kez kopyalamak için cron örneği:

```bash
0 3 * * * tar -czf /yedek/lavi-$(date +\%F).tar.gz /var/www/lavi/data
```

## Dosya düzeni

```
src/
  components/      Navbar, Footer, Frame (fotoğraf alanı), kartlar
  layouts/         Base (site), PanelLayout (yönetim)
  lib/             db, auth, medya, içerik sorguları, SEO şemaları
  pages/           Tüm sayfalar + /api + /media
  styles/          global.css, admin.css
  scripts/         GSAP animasyonları ve arayüz etkileşimleri
  middleware.ts    Oturum koruması + güvenlik başlıkları
data/              lavi.db ve uploads (git’e girmez)
public/            favicon, OG görseli
scripts/           seed, medya dönüştürme, QA
_medya/            Fotoğraf bırakma alanı
```

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Üretim derlemesi |
| `npm start` | Derlenmiş siteyi çalıştırır |
| `npm run seed` | Veritabanı özeti |
| `npm run user:add` | `.env`’deki ikinci hesabı oluşturur/günceller |
| `npm run import:products` | Sanat Gezgini koleksiyonundan eser fotoğraflarını çeker |
| `npm run media` | `_medya` içindeki fotoğrafları WebP’ye çevirir |
| `npm run typecheck` | Astro + TypeScript kontrolü |
| `npm run qa:shots` | Sayfa ekran görüntüleri (`_qa/`) |
| `npm run qa:e2e` | Form, lightbox, panel ve yükleme testi |

## Bilinçli sınırlar

- **Online ödeme / sepet yok.** Eser satışı iletişim üzerinden yürüyor. iyzico/PayTR hesabı
  açıldığında ayrı bir faz olarak eklenebilir.
- **E-posta bildirimi yok.** Mesajlar panelde birikir. SMTP istenirse eklenebilir.
- **Demo etkinlik yok.** Takvimde yalnızca gerçekten eklenen etkinlikler görünür.
- **Harita tıklayınca yüklenir.** Google Maps iframe’i ziyaretçi onayı olmadan çalışmaz; bu yüzden
  çerez/izleme yükü oluşmaz.
- Eser fotoğrafları yüklenene kadar sitede kasıtlı olarak beyaz “Fotoğraf yakında” çerçeveleri
  görünür; başka sanatçıların görselleri kullanılmaz.

## Güvenlik notları

- Panel oturumu HttpOnly + SameSite=Lax çerezle tutulur, 30 gün geçerlidir.
- Formlarda CSRF doğrulaması, girişte hız sınırı, iletişim formunda bot tuzağı vardır.
- Parolalar scrypt ile özetlenir; düz metin saklanmaz.
- Yayında mutlaka HTTPS kullanın; panel parolasını güçlü tutun.
- Varsayılan parolayı ilk girişte değiştirin; Arzu Tüybek için ayrı hesap açın.
