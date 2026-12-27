/**
 * LAVİ — açılış verisi.
 * Eser adları, teknikleri, ölçüleri, fiyatları ve sergi arşivi
 * Sanat Gezgini'ndeki yayımlanmış Arzu Tüybek profilinden alınmıştır.
 * Görseller yüklenene kadar sitede "görsel bekleniyor" çerçevesi görünür.
 * Panelden her kayıt düzenlenebilir, silinebilir ve yeni kayıt eklenebilir.
 */

export interface SeedArtwork {
  slug: string;
  title: string;
  series: string | null;
  year: number | null;
  technique: string;
  dimensions: string;
  category: 'akrilik' | 'yagli-boya';
  price: number | null;
  status: 'available' | 'reserved' | 'sold';
  position: number;
  featured?: number;
}

const marina = (n: number, dimensions: string, price: number, position: number, featured = 0): SeedArtwork => ({
  slug: n === 0 ? 'marina-serisi' : `marina-serisi-${n}`,
  title: 'Marina Serisi',
  series: 'Marina Serisi',
  year: null,
  technique: 'Tuval üzerine akrilik',
  dimensions,
  category: 'akrilik',
  price,
  status: 'available',
  position,
  featured,
});

export const SEED_ARTWORKS: SeedArtwork[] = [
  marina(1, '80 × 80 cm', 75000, 10, 1),
  marina(2, '50 × 50 cm', 36000, 20),
  marina(3, '50 × 50 cm', 36000, 30),
  marina(4, '80 × 80 cm', 75000, 40),
  marina(5, '50 × 50 cm', 36000, 50),
  marina(6, '50 × 50 cm', 36000, 60),
  marina(7, '50 × 50 cm', 36000, 70),
  marina(8, '50 × 50 cm', 36000, 80),
  marina(9, '50 × 50 cm', 36000, 90),
  marina(10, '50 × 50 cm', 36000, 100),
  marina(11, '50 × 50 cm', 36000, 110),
  marina(12, '60 × 130 cm', 85000, 120, 1),
  marina(13, '30 × 30 cm', 18000, 130),
  marina(14, '30 × 30 cm', 18000, 140),
  marina(15, '50 × 50 cm', 36000, 150),
  marina(16, '50 × 50 cm', 36000, 160),
  marina(17, '50 × 50 cm', 36000, 170),
  marina(0, '80 × 80 cm', 75000, 180),
  {
    slug: 'bodrum-kalesi',
    title: 'Bodrum Kalesi',
    series: null,
    year: null,
    technique: 'Tuval üzerine akrilik',
    dimensions: '60 × 130 cm',
    category: 'akrilik',
    price: 85000,
    status: 'available',
    position: 190,
    featured: 1,
  },
  {
    slug: 'isimsiz-yagli-boya-80x105',
    title: 'İsimsiz',
    series: null,
    year: 2014,
    technique: 'Tuval üzerine yağlı boya',
    dimensions: '80 × 105 cm',
    category: 'yagli-boya',
    price: 80000,
    status: 'available',
    position: 200,
  },
  {
    slug: 'isimsiz-yagli-boya-65x95',
    title: 'İsimsiz',
    series: null,
    year: 2016,
    technique: 'Tuval üzerine yağlı boya',
    dimensions: '65 × 95 cm',
    category: 'yagli-boya',
    price: 65000,
    status: 'available',
    position: 210,
  },
  {
    slug: 'isimsiz-yagli-boya-67x117',
    title: 'İsimsiz',
    series: null,
    year: 2015,
    technique: 'Tuval üzerine yağlı boya',
    dimensions: '67 × 117 cm',
    category: 'yagli-boya',
    price: 70000,
    status: 'available',
    position: 220,
    featured: 1,
  },
  {
    slug: 'isimsiz-akrilik-75x145',
    title: 'İsimsiz',
    series: null,
    year: null,
    technique: 'Tuval üzerine akrilik',
    dimensions: '75 × 145 cm',
    category: 'akrilik',
    price: 90000,
    status: 'available',
    position: 230,
  },
  {
    slug: 'isimsiz-akrilik-77x107',
    title: 'İsimsiz',
    series: null,
    year: null,
    technique: 'Tuval üzerine akrilik',
    dimensions: '77 × 107 cm',
    category: 'akrilik',
    price: 75000,
    status: 'available',
    position: 240,
  },
  {
    slug: 'isimsiz-yagli-boya-77x107',
    title: 'İsimsiz',
    series: null,
    year: null,
    technique: 'Tuval üzerine yağlı boya',
    dimensions: '77 × 107 cm',
    category: 'yagli-boya',
    price: 75000,
    status: 'available',
    position: 250,
  },
  {
    slug: 'isimsiz-akrilik-60x40',
    title: 'İsimsiz',
    series: null,
    year: null,
    technique: 'Tuval üzerine akrilik',
    dimensions: '60 × 40 cm',
    category: 'akrilik',
    price: 35000,
    status: 'available',
    position: 260,
  },
];

export interface SeedExhibition {
  year: number;
  title: string;
  venue: string;
  city: string;
  type: 'group' | 'solo' | 'fair' | 'workshop' | 'project';
  note?: string;
}

/** Sanat Gezgini'ndeki yayımlanmış sergi ve çalıştay listesi. */
export const SEED_EXHIBITIONS: SeedExhibition[] = [
  { year: 2003, title: 'Karma Sergi', venue: 'Konya Devlet Güzel Sanatlar Galerisi', city: 'Konya', type: 'group' },
  { year: 2005, title: 'Karma Sergi', venue: 'Konya Devlet Güzel Sanatlar Galerisi', city: 'Konya', type: 'group' },
  { year: 2006, title: 'Karma Sergi', venue: 'Konya Devlet Güzel Sanatlar Galerisi', city: 'Konya', type: 'group' },
  { year: 2007, title: 'Karma Sergi', venue: 'Konya Devlet Güzel Sanatlar Galerisi', city: 'Konya', type: 'group' },
  { year: 2008, title: 'İkili Karma Sergi', venue: 'Konya Vergi Dairesi N. Altan Tufan Sanat Galerisi', city: 'Konya', type: 'group' },
  { year: 2014, title: 'Karma Sergi', venue: 'Konya Türe Sanat Galerisi', city: 'Konya', type: 'group' },
  { year: 2016, title: 'Karma Sergi', venue: 'Konya Türe Sanat Galerisi', city: 'Konya', type: 'group' },
  { year: 2016, title: 'Ostraka Sanat Festivali ve Çalıştayı', venue: 'Ostraka Sanat Festivali', city: 'Şarm El Şeyh, Mısır', type: 'workshop' },
  { year: 2017, title: 'Orontes Sanat Çalıştayı ve Sergisi', venue: 'Orontes Çalıştayı', city: 'Hatay', type: 'workshop' },
  { year: 2017, title: 'Balance Karma Sergi', venue: 'Balance', city: 'İstanbul, Maçka', type: 'group' },
  { year: 2018, title: 'Uluslararası Kağıt İşler Sergisi', venue: 'Kağıt İşler Sergisi', city: 'Paris, Fransa', type: 'group' },
  { year: 2018, title: 'II. Uluslararası Sanatçılar Buluşması', venue: 'Tarsus Çalıştayı ve Sergisi', city: 'Mersin, Tarsus', type: 'workshop' },
  { year: 2018, title: 'Ruhunu Özgür Bırak', venue: 'Güray Müze', city: 'Nevşehir, Avanos', type: 'group' },
  { year: 2018, title: 'Ege’de Sonbahar Esintisi', venue: 'Grup Sergisi', city: 'Selanik, Yunanistan', type: 'group' },
  { year: 2018, title: 'Renkler Konuşsun', venue: 'Konya Medaş Sanat Galerisi', city: 'Konya', type: 'solo' },
  { year: 2018, title: 'Yağlıboya Karakalem Çalıştayı ve Karma Sergi', venue: 'Nomia Hotel', city: 'Bodrum', type: 'workshop' },
  { year: 2018, title: 'Karma Sergi', venue: 'Konya Medaş Sanat Galerisi', city: 'Konya', type: 'group' },
  { year: 2019, title: 'NEÜ Geleneksel Sanatlar Sergisi', venue: 'Konya Medaş Sanat Galerisi', city: 'Konya', type: 'group' },
  { year: 2019, title: 'Orontes 4. Uluslararası Çağdaş Sanat Festivali', venue: 'Artantakya, Hatay Kültür Merkezi', city: 'Hatay', type: 'workshop' },
  { year: 2020, title: 'Bulaşıcı Olan İyiliktir', venue: 'Portart-Tev Korona Kahramanları Destek Projesi', city: 'Online', type: 'project' },
  { year: 2020, title: 'Uluslararası Karma Sergi', venue: 'Artantakya', city: 'Hatay', type: 'group' },
  { year: 2020, title: 'Online Müzayede ve Sergi', venue: 'Mavi Çizgi Sanat', city: 'Online', type: 'group' },
  { year: 2020, title: 'Sonbahar Sergisi', venue: 'Post Art Online', city: 'Online', type: 'group' },
  { year: 2020, title: 'Uluslararası Online Resim Sergisi', venue: 'Xart Platform', city: 'Online', type: 'group' },
  { year: 2020, title: 'Berceste', venue: 'Selçuklu Kongre Merkezi', city: 'Konya', type: 'solo' },
  { year: 2021, title: '3. Online Karma Sanat Eserleri Müzayedesi', venue: 'Galeridali', city: 'Online', type: 'group' },
  { year: 2021, title: '3. Online Karma Sanat Sergisi', venue: 'Artdistx', city: 'Online', type: 'group' },
  { year: 2021, title: '4. Online Karma Sanat Eserleri Müzayedesi', venue: 'Galeridali', city: 'Online', type: 'group' },
  { year: 2021, title: 'Uluslararası Online Resim Sergisi', venue: 'Xart Platform', city: 'Online', type: 'group' },
  { year: 2021, title: '2. Erciyes Sanat Günleri Jürili Karma Sergi', venue: 'Erciyes Üniversitesi', city: 'Kayseri', type: 'group' },
  { year: 2021, title: '1. Uluslararası Sanat Çalıştayı', venue: 'İzmir Tınaztepe Üniversitesi', city: 'İzmir', type: 'workshop' },
  { year: 2022, title: 'Uluslararası Jürili Karma Sergi', venue: 'Marmara, Süleyman Demirel ve Yıldız Teknik Üniversiteleri', city: 'İstanbul / Isparta', type: 'group' },
  { year: 2022, title: 'Cumhuriyet Bayramı Sergisi', venue: 'TES ve Konya Medaş Sanat Galerisi iş birliği', city: 'Konya', type: 'group' },
  { year: 2022, title: 'Evreni Anlama Kongresi Resim Sergisi', venue: 'UNESCO ve Selçuk Üniversitesi iş birliği', city: 'Konya', type: 'group' },
  { year: 2023, title: 'Propaganda', venue: 'Uluslararası Jürili Karma Sergi', city: 'Online', type: 'group' },
  { year: 2023, title: 'Clayart Uluslararası Online Yeni Yıl Sergisi', venue: 'Clayart', city: 'Online', type: 'group' },
  { year: 2023, title: 'Cumhuriyetin 100. Yılı Online Karma Çağdaş Sanat Sergisi', venue: 'Online', city: 'Online', type: 'group' },
  { year: 2023, title: '19 Mayıs Uluslararası Çevrimiçi Karma Sergi', venue: 'Marmara, Süleyman Demirel ve Yıldız Teknik Üniversiteleri', city: 'Online', type: 'group' },
  { year: 2023, title: 'Mutluluğun Resmi Cumhuriyet Sanat Çalıştayı ve Sergisi', venue: 'Uluslararası Adana Sanat Günleri', city: 'Adana', type: 'workshop' },
  { year: 2024, title: 'Artankara 10. Uluslararası Çağdaş Sanat Fuarı', venue: 'Artankara', city: 'Ankara', type: 'fair' },
  { year: 2024, title: 'Dünya Sanat Günü Uluslararası Çevrimiçi Karma Sergi', venue: 'Online', city: 'Online', type: 'group' },
  { year: 2024, title: '19 Mayıs Uluslararası Çevrimiçi Karma Sergi', venue: 'Marmara, Süleyman Demirel ve Yıldız Teknik Üniversiteleri', city: 'Online', type: 'group' },
  { year: 2024, title: 'Denizcilik ve Deniz Sevdası', venue: 'İstanbul Deniz Müzesi', city: 'İstanbul', type: 'group' },
  { year: 2024, title: 'Harmoni', venue: 'Konya Medaş Sanat Galerisi', city: 'Konya', type: 'group' },
  { year: 2024, title: 'Dokunuşlar', venue: 'Galeri Suart', city: 'Ankara', type: 'group' },
  { year: 2024, title: 'Birtakım Sanatsal Faaliyetler', venue: 'Sergimiz.com', city: 'Ankara', type: 'group' },
  { year: 2024, title: 'Yeni Yıl Karma Sergi', venue: 'Mavi Çizgi Sanat Galerisi', city: 'Ankara', type: 'group' },
  { year: 2025, title: 'Artankara 11. Uluslararası Çağdaş Sanat Fuarı', venue: 'Artankara', city: 'Ankara', type: 'fair' },
  { year: 2025, title: 'Harmoni 2', venue: 'Konya Medaş Sanat Galerisi', city: 'Konya', type: 'group' },
];

const ARTIST_BIO = `Karadeniz Ereğli’sinde doğdu. 2000 yılında Selçuk Üniversitesi Matematik Bölümü’nde lisans eğitimini tamamlayarak öğretmenlik hayatına başladı.

2000–2002 yılları arasında Destegül Güzel Sanatlar Merkezi’nde Sadrettin Özçimi’den ebru dersleri aldı. 2004 yılında Selçuk Üniversitesi Fen Bilimleri Enstitüsü Matematik Bölümü’nde yüksek lisans eğitimini tamamladı.

2002–2007 yılları arasında İl Kültür ve Turizm Müdürlüğü’nün düzenlediği Konya Devlet Güzel Sanatlar Galerisi’nde İbrahim Rızayev atölyesinde resim dersleri aldı. 2012–2018 yılları arasında Prof. Dr. Orhan Cebrailoğlu atölyesinde resim, desen, kompozisyon, sanat felsefesi ve tasarım üzerine eğitim aldı.

2021 yılında Necmettin Erbakan Üniversitesi Sosyal Bilimler Enstitüsü Geleneksel Türk Sanatları Bölümü’nde ikinci yüksek lisans eğitimine başladı. 2024 yılında Necmettin Erbakan Üniversitesi Eğitim Bilimleri Enstitüsü Resim-İş Alanında üçüncü yüksek lisansına başladı, halen eğitimine devam ediyor.`;

const ARTIST_STATEMENT = `Eserlerinde insanlara ve olaylara odaklı figüratif bir yaklaşım yerine, bazen bir deniz manzarası bazen deniz gören bir şehir siluetinden yola çıkar. Mekân derinliği içinde küçük soyutlamalara yer vererek, hikâyesi izleyene bırakılmış renkleri özgün bir biçimde tuvaline aktarır.`;

export const SEED_SETTINGS: Record<string, string> = {
  site_url: '',
  studio_name: 'LAVİ Sanat Atölyesi',
  tagline: 'Renk, tuval ve sessizlik.',
  hero_intro:
    'Konya Meram’da bir sanat atölyesi. Öğrencilerin resimleri, atölye üretimi ve sergi arşivi bir arada.',
  about_short:
    'Yenişehir’de, Umurbey Sokak’ta; tuval, boya ve kâğıdın düzenini koruyan bir çalışma alanı. Duvarlarda Arzu Tüybek’in eserleri, raflarda atölyenin arşivi.',
  about_long:
    'LAVİ, Konya Meram’da yer alan bir sanat atölyesi. Arzu Tüybek’in resim çalışmalarına ve atölye üretimine ev sahipliği yapar. Bu sayfalarda atölyenin eserlerini, sanatçının işlerini ve yıllara yayılan sergi arşivini bulabilirsiniz.\n\nAtölyedeki eserleri yakından görmek, fiyat ve müsaitlik sormak için ziyaret öncesi iletişime geçmeniz yeterli.',
  address: 'Yenişehir, Umurbey Sk. 8D, 42090 Meram / Konya',
  address_line: 'Umurbey Sk. 8D',
  address_region: 'Yenişehir, Meram / Konya',
  email: 'arzumath42@gmail.com',
  phone: '+90 505 713 93 31',
  phone_raw: '+905057139331',
  whatsapp: '905057139331',
  instagram: 'art.by.arzu',
  hours_note: 'Pazartesi – Cumartesi, 11.00–18.00 · Pazar kapalı',
  hours_json: '[{"days":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],"opens":"11:00","closes":"18:00"}]',
  visit_note: 'Ziyaret öncesi telefon veya WhatsApp’tan haber verin.',
  show_prices: '1',
  price_note: 'Fiyatlar bilgilendirme amaçlıdır; güncel bilgi için iletişime geçin.',
  artist_name: 'Arzu Tüybek',
  artist_bio: ARTIST_BIO,
  artist_statement: ARTIST_STATEMENT,
  artist_bio_personal: '',
  artist_bio_source: 'https://sanatgezgini.com/collections/sanatci-arzu-tuybek',
  hero_image: '',
  atelier_image: '',
  atelier_1: '',
  atelier_2: '',
  atelier_3: '',
  artist_image: '',
  home_note: 'Güncel paylaşımlar için Instagram: @art.by.arzu.',
  map_note: 'Harita, Google Maps üzerinden yüklenir. Yüklemeden önce üçüncü taraf çerezi çalışmaz.',
  footer_note:
    'LAVİ Sanat Atölyesi · Konya. Eserler ve atölye arşivi. Sitedeki görseller ve metinler izinsiz kullanılamaz.',
};
