# 🧠 MLOpsTrack API

> Yapay zeka ve ML ekipleri için görev ve deney yönetim sistemi REST API'si

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![Tests](https://img.shields.io/badge/tests-16%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

**MLOpsTrack**, bir yapay zeka şirketinde **veri hazırlama → model eğitimi → değerlendirme → canlıya alma** süreçlerindeki görevleri, projeleri ve mühendis sorumluluklarını tek bir REST API üzerinden yönetmek için geliştirilmiş, katmanlı mimariye sahip bir Node.js / Express uygulamasıdır.

Harici veritabanı gerektirmez: veriler `src/data/tasks.json` dosyasında `fs/promises` ile kalıcı olarak saklanır; sunucu yeniden başlatılsa bile korunur.

---

## ✨ Öne Çıkan Özellikler

- **Tam CRUD** – ML görevlerini oluşturma, listeleme, güncelleme, silme
- **Gelişmiş sorgulama** – `status`, `priority`, `stage` filtreleri (birlikte kullanılabilir), sayfalama ve artan/azalan sıralama
- **Arama** – `title`, `description`, `modelName`, `dataset` alanlarında büyük/küçük harf duyarsız arama
- **Raporlama** – tamamlanan/bekleyen görev raporları, durum/öncelik/aşama dağılımı ve mühendis bazlı iş yükü özeti
- **Middleware katmanı** – istek loglama (konsol + `logs/requests.log`), doğrulama, merkezi hata yönetimi
- **Güvenli dosya yazımı** – eşzamanlı isteklerde veri kaybını önleyen yazma kilidi ve atomik yazma
- **Standart yanıt formatı** – `{ success, message, data | errors }`
- **Otomatik testler** – Node.js yerleşik test koşucusu ile 16 uçtan uca test (ek bağımlılık yok)
- **Postman koleksiyonu** – 34 hazır istek ve otomatik test script'leri

---

## 🚀 Kurulum ve Çalıştırma

**Gereksinim:** Node.js 18 veya üzeri

```bash
# 1. Depoyu klonlayın
git clone https://github.com/esra03-1/mlopstrack-api.git
cd mlopstrack-api

# 2. Bağımlılıkları yükleyin
npm install

# 3. Sunucuyu başlatın
npm start
```

Sunucu varsayılan olarak **http://localhost:3000** adresinde çalışır. Farklı port için: `PORT=4000 npm start` (Windows PowerShell: `$env:PORT=4000; npm start`).

| Komut | Açıklama |
|---|---|
| `npm start` | Sunucuyu başlatır |
| `npm run dev` | Dosya değişikliklerinde otomatik yeniden başlatır (`node --watch`) |
| `npm run seed` | `tasks.json` dosyasını 6 örnek görevle sıfırlar |
| `npm test` | Otomatik API testlerini çalıştırır (gerçek veri dosyasına dokunmaz) |

---

## 🗂️ Klasör Mimarisi

```
mlopstrack-api/
├── server.js                         # Giriş noktası – HTTP sunucusunu başlatır
├── package.json
├── MLOpsTrack_Postman_Collection.json
├── src/
│   ├── app.js                        # Express yapılandırması ve middleware sırası
│   ├── config/
│   │   └── constants.js              # Enum değerleri, varsayılanlar, limitler
│   ├── routes/
│   │   ├── taskRoutes.js             # /tasks rotaları
│   │   └── reportRoutes.js           # /reports rotaları
│   ├── controllers/
│   │   ├── taskController.js         # HTTP katmanı (istek/yanıt)
│   │   └── reportController.js
│   ├── services/
│   │   ├── taskService.js            # İş mantığı: filtreleme, sıralama, sayfalama, CRUD
│   │   └── reportService.js          # Raporlama ve istatistikler
│   ├── middlewares/
│   │   ├── loggerMiddleware.js       # İstek loglama (konsol + dosya)
│   │   ├── validateTaskMiddleware.js # Gövde doğrulama
│   │   └── errorHandler.js           # 404 ve merkezi hata yönetimi
│   ├── utils/
│   │   ├── AppError.js               # Özel hata sınıfı
│   │   ├── asyncHandler.js           # Async hata yakalayıcı
│   │   ├── fileStore.js              # Kalıcı JSON veri katmanı (kilit + atomik yazma)
│   │   └── response.js               # Standart başarı yanıtı
│   └── data/
│       ├── tasks.json                # Kalıcı veri dosyası
│       └── seed-tasks.json           # Başlangıç verileri (npm run seed)
├── scripts/
│   └── seed.js
├── test/
│   └── api.test.js                   # Uçtan uca testler (node:test)
├── logs/
│   └── requests.log                  # Otomatik oluşturulur
└── docs/
    ├── PROJE_TANITIM.md
    ├── API_DOKUMANTASYONU.md
    └── TEST_SENARYOLARI.md
```

**İstek akışı:** `Route → (Validation Middleware) → Controller → Service → fileStore → tasks.json`

---

## 📦 Veri Modeli (Task)

| Alan | Tip | Zorunlu | Açıklama |
|---|---|---|---|
| `id` | string (UUID) | otomatik | `crypto.randomUUID()` ile üretilir |
| `title` | string | ✅ | En az 3 karakter |
| `description` | string | ✅ | En az 5 karakter |
| `status` | `pending` \| `in-progress` \| `completed` | – | Varsayılan: `pending` |
| `priority` | `low` \| `medium` \| `high` | ✅ | |
| `assignee` | string | ✅ | Sorumlu ML mühendisi |
| `stage` | `data-prep` \| `training` \| `evaluation` \| `deployment` | – | Varsayılan: `training` |
| `modelName` | string \| null | – | Örn. `YOLOv8n`, `LLaMA-3-8B` |
| `dataset` | string \| null | – | Örn. `ESC-10`, `Custom-Food-v2` |
| `createdAt` | ISO tarih | otomatik | |
| `updatedAt` | ISO tarih | otomatik | Her güncellemede yenilenir |

---

## 🔌 Endpoint Tablosu

### Görevler

| Metot | Endpoint | Açıklama | Başarılı | Hata |
|---|---|---|---|---|
| `POST` | `/tasks` | Yeni görev oluştur | 201 | 400 |
| `GET` | `/tasks` | Görevleri listele (filtre, sayfalama, sıralama) | 200 | 400 |
| `GET` | `/tasks/search?keyword=` | Anahtar kelimeyle ara | 200 | 400 |
| `GET` | `/tasks/assignee/:name` | Mühendise göre listele | 200 | – |
| `GET` | `/tasks/:id` | Görev detayı | 200 | 404 |
| `PUT` | `/tasks/:id` | Görev güncelle | 200 | 400, 404 |
| `DELETE` | `/tasks/:id` | Görev sil | 200 | 404 |

**`GET /tasks` query parametreleri:**

| Parametre | Örnek | Açıklama |
|---|---|---|
| `status` | `?status=completed` | Duruma göre filtre |
| `priority` | `?priority=high` | Önceliğe göre filtre |
| `stage` | `?stage=training` | ML aşamasına göre filtre |
| `page`, `limit` | `?page=1&limit=10` | Sayfalama (varsayılan 1 / 10, maks. limit 100) |
| `sort` | `?sort=createdAt`, `?sort=-createdAt` | Artan / azalan (`-`) sıralama. Alanlar: `createdAt`, `updatedAt`, `title`, `priority`, `status`, `stage`, `assignee` |

### Raporlar

| Metot | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/reports/completed` | Tamamlanan görev sayısı ve listesi |
| `GET` | `/reports/pending` | Bekleyen görev sayısı ve listesi |
| `GET` | `/reports/summary` | Toplam görev, tamamlanma oranı, durum / öncelik / aşama dağılımı, mühendis iş yükü |

### Sistem

| Metot | Endpoint | Açıklama |
|---|---|---|
| `GET` | `/` | API bilgisi ve endpoint listesi |
| `GET` | `/health` | Sağlık kontrolü |

Detaylı istek/yanıt örnekleri: [docs/API_DOKUMANTASYONU.md](docs/API_DOKUMANTASYONU.md)

---

## 🧪 Örnek `curl` Komutları

```bash
# Yeni görev oluştur
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
    "description": "Whisper-small modelinin Common Voice Türkçe veri setiyle fine-tune edilmesi.",
    "priority": "high",
    "assignee": "Elif Şahin",
    "stage": "training",
    "modelName": "Whisper-small",
    "dataset": "CommonVoice-TR"
  }'

# Tüm görevler
curl http://localhost:3000/tasks

# Birleşik filtre + sıralama + sayfalama
curl "http://localhost:3000/tasks?status=in-progress&priority=high&sort=-createdAt&page=1&limit=5"

# ML aşamasına göre filtre
curl "http://localhost:3000/tasks?stage=training"

# Arama
curl "http://localhost:3000/tasks/search?keyword=yolo"

# Mühendise göre görevler (boşluk -> %20)
curl "http://localhost:3000/tasks/assignee/Mehmet%20Kaya"

# Tekil görev
curl http://localhost:3000/tasks/7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02

# Güncelle
curl -X PUT http://localhost:3000/tasks/7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02 \
  -H "Content-Type: application/json" \
  -d '{
    "title": "YOLOv8n ile gıda tespiti modelinin eğitilmesi",
    "description": "Eğitim tamamlandı, mAP@0.5 = 0.87",
    "priority": "high",
    "assignee": "Mehmet Kaya",
    "status": "completed"
  }'

# Sil
curl -X DELETE http://localhost:3000/tasks/<GOREV_ID>

# Raporlar
curl http://localhost:3000/reports/completed
curl http://localhost:3000/reports/pending
curl http://localhost:3000/reports/summary
```

> **Windows PowerShell notu:** PowerShell'de `curl`, `Invoke-WebRequest` takma adıdır. Yukarıdaki komutlar için `curl.exe` kullanın veya Postman koleksiyonunu tercih edin.

---

## 📐 Yanıt Formatı

```json
// Başarılı
{ "success": true, "message": "Görev başarıyla oluşturuldu.", "data": { } }

// Hatalı
{
  "success": false,
  "message": "Doğrulama hatası: Gönderilen görev verisi geçersiz.",
  "errors": [{ "field": "priority", "message": "priority alanı zorunludur. Geçerli değerler: low, medium, high" }]
}
```

| Kod | Durum |
|---|---|
| 200 | Başarılı |
| 201 | Kaynak oluşturuldu |
| 400 | Doğrulama hatası / geçersiz JSON / geçersiz query |
| 404 | Görev veya rota bulunamadı |
| 413 | İstek gövdesi çok büyük |
| 500 | Beklenmeyen sunucu hatası |

---

## 📝 Loglama

Her istek konsola (durum koduna göre renkli) ve `logs/requests.log` dosyasına yazılır:

```
[2026-12-06T11:50:31.375Z] POST /tasks 201 - 12.41 ms
[2026-12-06T11:50:31.402Z] GET /tasks?status=completed 200 - 3.08 ms
[2026-12-06T11:50:31.420Z] GET /tasks/olmayan-id 404 - 1.92 ms
```

---

## 📬 Postman

`MLOpsTrack_Postman_Collection.json` dosyasını Postman'de **Import** ile içe aktarın. Koleksiyon; CRUD, filtreleme, arama, raporlama ve hata senaryolarını içeren 6 klasör ve her istek için otomatik test script'leri barındırır. "Yeni Görev Oluştur" isteği, oluşan ID'yi `{{taskId}}` değişkenine otomatik kaydeder.

Adım adım test rehberi: [docs/TEST_SENARYOLARI.md](docs/TEST_SENARYOLARI.md)

---

## 📸 Postman Test Ekran Görüntüleri

### 1. Yeni Görev Ekleme – `POST /tasks` → 201 Created
![Yeni Görev Ekleme - 201](screenshots/01-post-create-task.png)

### 2. Tüm Görevleri Listeleme – `GET /tasks` → 200 OK
![Tüm Görevleri Listeleme - 200](screenshots/02-get-all-tasks.png)

### 3. Tekil Görev Detayı – `GET /tasks/:id` → 200 OK
![Tekil Görev Detayı - 200](screenshots/03-get-task-detail.png)

### 4. Görev Güncelleme – `PUT /tasks/:id` → 200 OK
![Görev Güncelleme - 200](screenshots/04-put-update-task.png)

### 5. Görev Silme – `DELETE /tasks/:id` → 200 OK
![Görev Silme - 200](screenshots/05-delete-task.png)

### 6. Genel Sistem Özeti Raporu – `GET /reports/summary` → 200 OK
![Genel Sistem Özeti Raporu - 200](screenshots/06-get-reports-summary.png)

### 7. Eksik Veri / Validation Hatası – `POST /tasks` → 400 Bad Request
![Eksik Veri / Validation Hatası - 400](screenshots/07-post-validation-error.png)

---

## 📚 Dokümanlar

- [Proje Tanıtımı](docs/PROJE_TANITIM.md)
- [API Dokümantasyonu](docs/API_DOKUMANTASYONU.md)
- [Test Senaryoları](docs/TEST_SENARYOLARI.md)

## 📄 Lisans

MIT
