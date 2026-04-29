# Vita Luce — Müşteri & Seans Takip Programı

Vita Luce wellness merkezi için müşteri, seans, ödeme ve paket takibi yapan
hafif (statik) web uygulaması. **Sunucu ve veritabanı gerektirmez** —
GitHub Pages üzerinde ücretsiz çalışır.

[**Canlı demo'ya git →**](https://<KULLANICI_ADI>.github.io/vitaluce-takip/) *(linki repo Pages ayarlarından sonra güncelleyin)*

---

## Özellikler

| Sekme | Açıklama |
|---|---|
| **Pano** | Aktif müşteri, bu ay seans/gelir, açık bakiye, bu haftaki seanslar, geciken takipler. |
| **Müşteriler** | VL### üye numarası, ad, telefon, e-posta, durum, kayıt tarihi. Otomatik seans/bakiye hesabı. |
| **Seanslar** | Her seans için müşteri, hizmet, eğitmen, ücret, durum, ödeme durumu. |
| **Ödemeler** | Tüm ödeme kayıtları, fatura durumu, ödeme yöntemi, hizmet bağlantısı. |
| **Paketler** | Çoklu seans paketi (ör. Reformer 12 seans) — kullanılan/kalan otomatik. |
| **Takip** | Aramalar, ödeme hatırlatmaları, doğum günleri, vs. — vade ile takip. |
| **Raporlar** | Aylık hizmet bazında gelir tablosu, en çok ödeme yapan 10 müşteri. |

Tüm veriler **tarayıcıda yerel olarak (localStorage)** saklanır. JSON ile dışa/içe aktarılır.

---

## Hızlı Başlangıç (kullanıcı için)

1. Web tarayıcısında [canlı linki](https://<KULLANICI_ADI>.github.io/vitaluce-takip/) açın.
2. Sağ üstteki sekmelerden istediğiniz alana gidin.
3. "+ Yeni" butonu ile kayıt ekleyin. Veriler otomatik kaydedilir.
4. Yedek almak için sağ üstte **Dışa Aktar** → JSON dosyası indirilir.
5. Başka bir cihazda devam etmek için **İçe Aktar** ile yükleyin.

> 💡 **İpucu:** Her hafta sonu Dışa Aktar dosyasını ekibinizle paylaşın
> ya da repo `data/seed.json` dosyasını commit ederek senkronize edin.

---

## Kurulum (geliştirici için)

### 1. Repo'yu klonlayın
```bash
git clone https://github.com/<KULLANICI_ADI>/vitaluce-takip.git
cd vitaluce-takip
```

### 2. Yerelde çalıştırın
Statik bir site olduğu için herhangi bir HTTP sunucusu yeterli:
```bash
# Python ile
python3 -m http.server 8080
# veya Node
npx serve .
```
Sonra `http://localhost:8080` adresine gidin.

### 3. GitHub Pages'e deploy edin
1. Repo'yu GitHub'a push edin.
2. **Settings → Pages** sekmesine gidin.
3. **Source: GitHub Actions** seçin.
4. `.github/workflows/pages.yml` dosyası mevcut — push ile otomatik deploy olur.
5. Birkaç dakika içinde `https://<KULLANICI_ADI>.github.io/vitaluce-takip/` adresinde yayında olur.

---

## Proje Yapısı

```
vitaluce-takip/
├── index.html              # Tek sayfa uygulaması
├── css/styles.css          # Vita Luce marka renkleri
├── js/
│   ├── store.js            # localStorage tabanlı veri katmanı
│   ├── ui.js               # Yardımcı fonksiyonlar (format, modal, toast)
│   ├── views.js            # Sekme render'ları
│   └── app.js              # Olay yönetimi, ana kontrolcü
├── data/seed.json          # İlk veri (mevcut müşteri & ödemelerle dolu)
├── .github/workflows/
│   └── pages.yml           # GitHub Pages otomatik deploy
└── README.md
```

---

## Veri Modeli

`data/seed.json` yapısı:

```json
{
  "version": 1,
  "clients":  [{ "id": "VL001", "name": "...", "status": "Aktif", ... }],
  "sessions": [{ "id": "S0001", "clientId": "VL001", "date": "2026-01-22", ... }],
  "payments": [{ "id": "P0001", "clientId": "VL001", "amount": 5600, ... }],
  "packages": [{ "id": "PKG-VL001-01", "total": 12, "start": "2026-01-22", ... }],
  "followUps":[{ "id": "T0001", "due": "2026-05-04", "status": "Açık", ... }],
  "services": [{ "name": "Reformer Pilates", "price": 4500, ... }],
  "settings": { "currency": "₺", ... }
}
```

---

## Ekip Çalışması Akışı

Bu uygulama **statik** olduğu için her kullanıcı kendi tarayıcısında çalışır.
Birden fazla kişinin aynı veriyi paylaşması için iki seçenek vardır:

### Seçenek A — Manuel Senkronizasyon (önerilen başlangıç)
1. Bir kişi "ana editör" olarak belirlenir.
2. Değişiklikler haftalık **Dışa Aktar** ile JSON olarak indirilir.
3. JSON repo'ya `data/seed.json` olarak commit edilir.
4. Ekibin geri kalanı tarayıcı önbelleğini temizleyip sayfayı yeniler — yeni veri yüklenir.

### Seçenek B — Backend Ekleme (büyüdükçe)
İleride gerçek zamanlı ekip senkronizasyonu için:
- **Supabase** (ücretsiz katman, PostgreSQL) — en kolay yol.
- **Firebase Firestore** — Google ekosistemi.
- **Cloudflare D1 + Workers** — yüksek hız.

`store.js` katmanı tek bir `fetch` çağrısıyla bunlardan herhangi birine bağlanacak şekilde tasarlandı.

---

## Geliştirme Yol Haritası

- [ ] Seans takvim görünümü (haftalık ızgara)
- [ ] Doğum günü hatırlatmaları
- [ ] WhatsApp / SMS hatırlatma şablonları
- [ ] CSV import (Excel'den toplu yükleme)
- [ ] Çok kullanıcılı backend (Supabase entegrasyonu)
- [ ] PWA / offline desteği
- [ ] Yetkilendirme (yönetici / asistan rolleri)
- [ ] PDF makbuz dökümü

---

## Lisans

Özel kullanım — Vita Luce. Detaylar için ekiple iletişime geçin.

---

## Katkı

1. Fork → branch (`feature/yeni-ozellik`) → PR.
2. JS için linter yok, ama tutarlı stil bekleriz (2 boşluk, tek tırnak).
3. Türkçe etiketler kullanın (kullanıcı arayüzü Türkçedir).
