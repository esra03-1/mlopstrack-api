# MLOpsTrack – Proje Tanıtımı

**Proje Adı:** MLOpsTrack – Yapay Zeka Ekipleri İçin Görev ve Deney Yönetim API'si
**Ders / Kapsam:** Node.js Backend Programlama – Bitirme Projesi
**Teknolojiler:** Node.js, Express.js, fs/promises (dosya tabanlı JSON kalıcılık), Postman, node:test

---

## 1. Projenin Amacı

Yapay zeka projeleri klasik yazılım projelerinden farklı olarak çok aşamalı bir yaşam döngüsüne sahiptir: verinin toplanıp temizlenmesi, modelin eğitilmesi, hiperparametre optimizasyonu, değerlendirme ve son olarak modelin canlı ortama alınması. Bu aşamalarda çok sayıda mühendis farklı modeller ve veri setleri üzerinde paralel olarak çalışır.

**MLOpsTrack**, bu süreçteki görevlerin, sorumlu mühendislerin ve ilgili model/veri seti bilgilerinin tek bir merkezden takip edilmesini sağlayan bir **REST API** sunar. Amaç; ekip liderlerinin "Hangi görev hangi aşamada?", "Kimin iş yükü fazla?", "Eğitim aşamasında kaç yüksek öncelikli görev var?" gibi sorulara tek bir istekle yanıt alabilmesidir.

## 2. Senaryo

Bir yapay zeka ve yazılım şirketi; görüntü işleme (YOLOv8 ile gıda tespiti), doğal dil işleme (Türkçe duygu analizi), ses sınıflandırma (ESC-10) ve büyük dil modeli optimizasyonu (LLaMA-3-8B quantization) gibi projeler yürütmektedir. Şirket bu projelerdeki görevleri e-tablolar ve mesajlaşma uygulamaları üzerinden takip ettiği için:

- Görevlerin hangi ML aşamasında olduğu net değildir,
- Mühendisler arasındaki iş yükü dağılımı görülememektedir,
- Hangi görevin hangi model ve veri setiyle ilişkili olduğu kaybolmaktadır.

MLOpsTrack bu sorunu çözmek için her görevi **durum (status)**, **öncelik (priority)**, **ML aşaması (stage)**, **sorumlu mühendis (assignee)**, **model (modelName)** ve **veri seti (dataset)** bilgileriyle birlikte saklar ve bu alanlar üzerinden filtreleme, arama ve raporlama sunar.

Sistem, 4 mühendise atanmış ve ML yaşam döngüsünün tüm aşamalarını kapsayan 6 gerçekçi görevle birlikte gelir:

| Görev | Aşama | Durum | Mühendis |
|---|---|---|---|
| Custom-Food-v2 veri setinin temizlenmesi | data-prep | completed | Ayşe Yılmaz |
| YOLOv8n ile gıda tespiti modelinin eğitilmesi | training | in-progress | Mehmet Kaya |
| Türkçe NLP duygu analizi veri setinin etiketlenmesi | data-prep | pending | Zeynep Demir |
| ESC-10 ses sınıflandırıcısının hiperparametre optimizasyonu | evaluation | completed | Ayşe Yılmaz |
| LLaMA-3-8B modelinin 4-bit quantization ile optimize edilmesi | evaluation | in-progress | Can Öztürk |
| YOLOv8n modelinin FastAPI ile canlıya alınması | deployment | pending | Mehmet Kaya |

## 3. Sistem Özeti

### 3.1 Mimari

Proje, sorumlulukların net ayrıldığı **katmanlı mimari** ile geliştirilmiştir:

| Katman | Görevi |
|---|---|
| **Routes** | URL ve HTTP metotlarını ilgili controller fonksiyonlarına bağlar |
| **Middlewares** | Loglama, doğrulama ve merkezi hata yönetimi |
| **Controllers** | HTTP isteğini alır, servisi çağırır, standart yanıtı döndürür |
| **Services** | İş mantığı: filtreleme, sıralama, sayfalama, arama, raporlama |
| **Data (fileStore)** | `tasks.json` dosyasına güvenli okuma/yazma |

İstek akışı: `İstemci → Logger → JSON Parser → Route → (Validation) → Controller → Service → tasks.json`

### 3.2 Temel Özellikler

1. **CRUD işlemleri:** `POST`, `GET`, `PUT`, `DELETE` ile görev yönetimi (`/tasks`).
2. **Gelişmiş sorgulama:** Durum, öncelik ve ML aşamasına göre birlikte kullanılabilen filtreler; sayfalama (`page`, `limit`) ve artan/azalan sıralama (`sort=createdAt` / `sort=-createdAt`).
3. **Arama:** Başlık, açıklama, model adı ve veri seti alanlarında büyük/küçük harf duyarsız anahtar kelime araması.
4. **Mühendis bazlı listeleme:** `/tasks/assignee/:name`.
5. **Raporlama:** Tamamlanan ve bekleyen görev raporları; toplam görev, tamamlanma oranı, durum/öncelik/aşama dağılımları ve mühendis bazlı iş yükünü içeren genel özet (`/reports`).
6. **Middleware'ler:**
   - *Logger:* Her isteğin metodu, endpoint'i, durum kodu, yanıt süresi (ms) ve zaman damgası hem konsola hem `logs/requests.log` dosyasına yazılır.
   - *Validation:* Zorunlu alanlar ve enum değerleri doğrulanır; tüm hatalar alan bazlı bir dizi halinde `400 Bad Request` ile döndürülür.
   - *Error Handler:* Geçersiz JSON, bulunamayan rota (404) ve beklenmeyen hatalar (500) tek merkezden standart formatta yanıtlanır.
7. **Kalıcı veri:** Veriler `fs/promises` ile `src/data/tasks.json` dosyasına yazılır ve sunucu yeniden başlatıldığında korunur. Yazmalar aynı sunucu sürecinde sıraya alınır. Geçici dosya yeniden adlandırılamazsa doğrudan yazma kullanılır.
8. **Standart yanıt formatı:** Tüm yanıtlar `{ success, message, data | errors }` yapısındadır.

### 3.3 Kalite ve Test

- Node.js yerleşik test koşucusu (`node:test`) ile **17 otomatik uçtan uca test** (`npm test`) — CRUD, filtreleme, sıralama, arama, Türkçe isim eşleştirmesi, raporlar, hata durumları ve eşzamanlı yazma senaryoları.
- Postman koleksiyonu: 6 klasörde 34 istek ve her istek için otomatik doğrulama script'leri.
- Kurulum yalnızca `npm install && npm start` gerektirir; harici veritabanı bağımlılığı yoktur.

## 4. Sonuç

MLOpsTrack; REST prensiplerine uygun endpoint tasarımı, katmanlı mimari, middleware kullanımı, merkezi hata yönetimi ve dosya tabanlı kalıcı veri yönetimi konularını gerçek bir ML ekibi senaryosu üzerinde bir araya getirmektedir. Proje, ileride MongoDB/PostgreSQL gibi bir veritabanına, JWT tabanlı kimlik doğrulamaya veya deney metriklerinin (accuracy, mAP, WER) takibine kolayca genişletilebilecek şekilde tasarlanmıştır; yalnızca `fileStore` katmanının değiştirilmesi, veri kaynağını değiştirmek için yeterlidir.
