# Metin ve Veri

Araç seç, metnini yapıştır veya dosyanı aç. Sonucu kopyala ya da araçta sunulan biçimde indir. [Metin ve Veri araçlarını aç](https://dogukaska.github.io/metin-veri/)

- Kelime, karakter ve yaklaşık okuma süresini say. Boşlukları ve tekrarları temizle, satırları Türkçe sırala. [Sayaç](https://dogukaska.github.io/metin-veri/?arac=sayac) · [Metin Temizleyici](https://dogukaska.github.io/metin-veri/?arac=temizle)
- Metinden bağlantı ve e-posta ayıkla. URL’deki takip etiketlerini temizle. [Bağlantı ve E-posta Ayıkla](https://dogukaska.github.io/metin-veri/?arac=ayikla) · [Bağlantıyı Temizle](https://dogukaska.github.io/metin-veri/?arac=baglanti)
- İki metni karşılaştır veya JSON’u doğrula ve biçimlendir. [İki Metni Karşılaştır](https://dogukaska.github.io/metin-veri/?arac=diff) · [JSON Doğrula ve Biçimlendir](https://dogukaska.github.io/metin-veri/?arac=json)
- CSV’nin ilk satırını başlık kabul ederek eksik hücreleri ve yinelenen satırları bul. [CSV Veri Kontrolü](https://dogukaska.github.io/metin-veri/?arac=tablo)
- CSV ve XLSX’i dönüştür. CSV hücreleri XLSX’e metin olarak aktarılır. XLSX’ten CSV’ye tek bir çalışma sayfası aktarılır. CSV, Excel biçimlendirmesini ve formüllerini korumaz. [CSV ↔ Excel](https://dogukaska.github.io/metin-veri/excel/)

Metin ve dosyalar tarayıcıda işlenir.

CSV için [PapaParse](https://github.com/mholt/PapaParse) (MIT), Excel için [SheetJS CE 0.20.3](https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz) (Apache 2.0) kullanılır. Lisans bildirimleri `vendor/` dizinindedir.
