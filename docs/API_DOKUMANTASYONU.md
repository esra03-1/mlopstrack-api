# MLOpsTrack – API Dokümantasyonu

**Base URL:** `http://localhost:3000`
**İçerik tipi:** `Content-Type: application/json`

Başarılı yanıtlar `data`, hata yanıtları `errors` alanını içerir. Listeleme uçları ayrıca `count`, `pagination` veya `filters` gibi alanlar döndürebilir.

```json
{ "success": true,  "message": "…", "data": {} }
```

```json
{ "success": false, "message": "…", "errors": [{ "field": "…", "message": "…" }] }
```

> Örnek görevlerin ID'leri başlangıç verisinde sabittir. Yeni oluşturduğunuz görevlerde API'nin döndürdüğü `data.id` değerini kullanın. Tarih ve sayaç değerleri işlem sırasına göre değişebilir.

---

## İçindekiler

1. [POST /tasks](#1-post-tasks--yeni-görev-oluştur)
2. [GET /tasks](#2-get-tasks--görevleri-listele)
3. [GET /tasks/search](#3-get-taskssearch--anahtar-kelimeyle-arama)
4. [GET /tasks/assignee/:name](#4-get-tasksassigneename--mühendise-göre-listele)
5. [GET /tasks/:id](#5-get-tasksid--görev-detayı)
6. [PUT /tasks/:id](#6-put-tasksid--görev-güncelle)
7. [DELETE /tasks/:id](#7-delete-tasksid--görev-sil)
8. [GET /reports/completed](#8-get-reportscompleted)
9. [GET /reports/pending](#9-get-reportspending)
10. [GET /reports/summary](#10-get-reportssummary)
11. [GET /](#11-get---api-bilgisi)
12. [GET /health](#12-get-health--sağlık-kontrolü)
13. [Hata Yanıtları](#13-hata-yanıtları)

---

## 1. `POST /tasks` – Yeni görev oluştur

| Alan | Tip | Zorunlu | Kural |
|---|---|---|---|
| `title` | string | ✅ | 3–150 karakter |
| `description` | string | ✅ | 5–2000 karakter |
| `priority` | string | ✅ | `low`, `medium`, `high` |
| `assignee` | string | ✅ | 2–80 karakter |
| `status` | string | – | `pending` (varsayılan), `in-progress`, `completed` |
| `stage` | string | – | `data-prep`, `training` (varsayılan), `evaluation`, `deployment` |
| `modelName` | string \| null | – | En fazla 100 karakter |
| `dataset` | string \| null | – | En fazla 100 karakter |

> `id`, `createdAt`, `updatedAt` sunucu tarafından üretilir; istemciden gönderilse bile dikkate alınmaz.

**Request**

```http
POST /tasks
Content-Type: application/json
```

```json
{
  "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
  "description": "Whisper-small modelinin Common Voice Türkçe veri setiyle fine-tune edilmesi ve WER metriğinin raporlanması.",
  "priority": "high",
  "assignee": "Elif Şahin",
  "modelName": "Whisper-small",
  "dataset": "CommonVoice-TR"
}
```

**Response – `201 Created`**

```json
{
  "success": true,
  "message": "Görev başarıyla oluşturuldu.",
  "data": {
    "id": "3fb76683-43ea-4399-a07b-446bb26d0c5e",
    "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
    "description": "Whisper-small modelinin Common Voice Türkçe veri setiyle fine-tune edilmesi ve WER metriğinin raporlanması.",
    "status": "pending",
    "priority": "high",
    "assignee": "Elif Şahin",
    "stage": "training",
    "modelName": "Whisper-small",
    "dataset": "CommonVoice-TR",
    "createdAt": "2026-12-06T11:50:31.375Z",
    "updatedAt": "2026-12-06T11:50:31.375Z"
  }
}
```

**Response – `400 Bad Request`** (bkz. [Hata Yanıtları](#13-hata-yanıtları))

---

## 2. `GET /tasks` – Görevleri listele

| Query | Örnek | Açıklama |
|---|---|---|
| `status` | `completed` | Duruma göre filtre |
| `priority` | `high` | Önceliğe göre filtre |
| `stage` | `training` | ML aşamasına göre filtre |
| `page` | `1` | Sayfa numarası (varsayılan `1`) |
| `limit` | `10` | Sayfa başına kayıt (varsayılan `10`, maks. `100`) |
| `sort` | `createdAt` / `-createdAt` | Sıralama alanı; `-` azalan. Varsayılan `-createdAt`. Alanlar: `createdAt`, `updatedAt`, `title`, `priority`, `status`, `stage`, `assignee` |

Filtreler birlikte kullanıldığında **VE** mantığıyla uygulanır. `priority`, `status`, `stage` sıralamaları alfabetik değil anlamlı sıradadır (örn. `low < medium < high`).

**Request**

```http
GET /tasks?status=in-progress&priority=high
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "2 görevden 2 tanesi listelendi.",
  "count": 2,
  "pagination": {
    "total": 2,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  },
  "filters": {
    "status": "in-progress",
    "priority": "high",
    "stage": null,
    "sort": "-createdAt"
  },
  "data": [
    {
      "id": "d7b1c5e9-4f6a-4b2d-8e9f-3c5a1b6e7f05",
      "title": "LLaMA-3-8B modelinin 4-bit quantization ile optimize edilmesi",
      "description": "LLaMA-3-8B modelinin GPTQ ile 4-bit quantize edilmesi; perplexity, gecikme (latency) ve GPU bellek kullanımının FP16 sürümüyle karşılaştırılması.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "Can Öztürk",
      "stage": "evaluation",
      "modelName": "LLaMA-3-8B",
      "dataset": "WikiText-2",
      "createdAt": "2026-11-15T09:45:00.000Z",
      "updatedAt": "2026-11-25T14:10:00.000Z"
    },
    {
      "id": "7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02",
      "title": "YOLOv8n ile gıda tespiti modelinin eğitilmesi",
      "description": "Temizlenmiş Custom-Food-v2 veri seti üzerinde YOLOv8n modelinin transfer learning ile 100 epoch eğitilmesi; mAP@0.5 hedefi 0.85.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "Mehmet Kaya",
      "stage": "training",
      "modelName": "YOLOv8n",
      "dataset": "Custom-Food-v2",
      "createdAt": "2026-11-07T08:30:00.000Z",
      "updatedAt": "2026-11-20T11:05:00.000Z"
    }
  ]
}
```

**Sayfalama örneği**

```http
GET /tasks?page=1&limit=2&sort=-createdAt
```

```json
{
  "success": true,
  "message": "7 görevden 2 tanesi listelendi.",
  "count": 2,
  "pagination": { "total": 7, "page": 1, "limit": 2, "totalPages": 4 },
  "filters": { "status": null, "priority": null, "stage": null, "sort": "-createdAt" },
  "data": [
    {
      "id": "3fb76683-43ea-4399-a07b-446bb26d0c5e",
      "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
      "description": "Whisper-small modelinin Common Voice Türkçe veri setiyle fine-tune edilmesi ve WER metriğinin raporlanması.",
      "status": "pending",
      "priority": "high",
      "assignee": "Elif Şahin",
      "stage": "training",
      "modelName": "Whisper-small",
      "dataset": "CommonVoice-TR",
      "createdAt": "2026-12-06T11:50:31.375Z",
      "updatedAt": "2026-12-06T11:50:31.375Z"
    },
    {
      "id": "e2c6d8f1-5a7b-4c3e-9f1a-4d6b2c7f8a06",
      "title": "YOLOv8n modelinin FastAPI ile canlıya alınması",
      "description": "Eğitilen YOLOv8n gıda tespiti modelinin FastAPI ile REST servisi haline getirilmesi, Docker imajının hazırlanması ve /predict endpoint'i için yük testi yapılması.",
      "status": "pending",
      "priority": "low",
      "assignee": "Mehmet Kaya",
      "stage": "deployment",
      "modelName": "YOLOv8n",
      "dataset": "Custom-Food-v2",
      "createdAt": "2026-11-21T15:30:00.000Z",
      "updatedAt": "2026-11-21T15:30:00.000Z"
    }
  ]
}
```

**Response – `400 Bad Request`** (geçersiz filtre/sayfalama/sıralama)

```json
{
  "success": false,
  "message": "Geçersiz sorgu parametreleri.",
  "errors": [
    { "field": "status", "message": "Geçersiz status filtresi. Geçerli değerler: pending, in-progress, completed" },
    { "field": "sort", "message": "Geçersiz sort alanı. Geçerli alanlar: createdAt, updatedAt, title, priority, status, stage, assignee (azalan için başına \"-\" ekleyin)" }
  ]
}
```

---

## 3. `GET /tasks/search` – Anahtar kelimeyle arama

`title`, `description`, `modelName` ve `dataset` alanlarında büyük/küçük harf duyarsız arama yapar.

**Request**

```http
GET /tasks/search?keyword=yolo
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "\"yolo\" araması için 2 görev bulundu.",
  "keyword": "yolo",
  "count": 2,
  "data": [
    {
      "id": "7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02",
      "title": "YOLOv8n ile gıda tespiti modelinin eğitilmesi",
      "description": "Temizlenmiş Custom-Food-v2 veri seti üzerinde YOLOv8n modelinin transfer learning ile 100 epoch eğitilmesi; mAP@0.5 hedefi 0.85.",
      "status": "in-progress",
      "priority": "high",
      "assignee": "Mehmet Kaya",
      "stage": "training",
      "modelName": "YOLOv8n",
      "dataset": "Custom-Food-v2",
      "createdAt": "2026-11-07T08:30:00.000Z",
      "updatedAt": "2026-11-20T11:05:00.000Z"
    },
    {
      "id": "e2c6d8f1-5a7b-4c3e-9f1a-4d6b2c7f8a06",
      "title": "YOLOv8n modelinin FastAPI ile canlıya alınması",
      "description": "Eğitilen YOLOv8n gıda tespiti modelinin FastAPI ile REST servisi haline getirilmesi, Docker imajının hazırlanması ve /predict endpoint'i için yük testi yapılması.",
      "status": "pending",
      "priority": "low",
      "assignee": "Mehmet Kaya",
      "stage": "deployment",
      "modelName": "YOLOv8n",
      "dataset": "Custom-Food-v2",
      "createdAt": "2026-11-21T15:30:00.000Z",
      "updatedAt": "2026-11-21T15:30:00.000Z"
    }
  ]
}
```

**Response – `400 Bad Request`** (keyword yok)

```json
{
  "success": false,
  "message": "Arama için keyword parametresi zorunludur.",
  "errors": [{ "field": "keyword", "message": "Örnek kullanım: /tasks/search?keyword=yolo" }]
}
```

---

## 4. `GET /tasks/assignee/:name` – Mühendise göre listele

İsim karşılaştırmasında Türkçe büyük/küçük harf kuralları kullanılır. `Ayşe Yılmaz`, `ayşe yılmaz` ve `AYŞE YILMAZ` aynı kişiyi bulur. Adı URL'ye eklerken `encodeURIComponent(name)` ile kodlayın.

**Request**

```http
GET /tasks/assignee/AY%C5%9EE%20YILMAZ
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "AYŞE YILMAZ adlı mühendise atanmış 2 görev bulundu.",
  "assignee": "AYŞE YILMAZ",
  "count": 2,
  "data": [
    {
      "id": "3f6c2a1e-8b4d-4c7a-9e21-5d0f7a1b2c01",
      "title": "Custom-Food-v2 veri setinin temizlenmesi",
      "description": "Custom-Food-v2 veri setindeki bozuk görsellerin, yinelenen örneklerin ve hatalı bounding-box etiketlerinin tespit edilip temizlenmesi; sınıf dengesizliği raporunun çıkarılması.",
      "status": "completed",
      "priority": "high",
      "assignee": "Ayşe Yılmaz",
      "stage": "data-prep",
      "modelName": null,
      "dataset": "Custom-Food-v2",
      "createdAt": "2026-11-02T09:15:00.000Z",
      "updatedAt": "2026-11-06T16:40:00.000Z"
    },
    {
      "id": "c4a8b2d6-3e5f-4a1c-9d8e-2b4f0a5d6e04",
      "title": "ESC-10 ses sınıflandırıcısının hiperparametre optimizasyonu",
      "description": "MFCC özellikleriyle eğitilen RandomForest ses sınıflandırıcısı için Optuna ile hiperparametre optimizasyonu yapılması ve 5-fold cross-validation ile değerlendirilmesi.",
      "status": "completed",
      "priority": "medium",
      "assignee": "Ayşe Yılmaz",
      "stage": "evaluation",
      "modelName": "RandomForest",
      "dataset": "ESC-10",
      "createdAt": "2026-11-12T13:20:00.000Z",
      "updatedAt": "2026-11-18T17:45:00.000Z"
    }
  ]
}
```

Eşleşme yoksa `200 OK`, `count: 0` ve boş `data` dizisi döner. Ad yalnızca boşluklardan oluşuyorsa (örneğin `/tasks/assignee/%20`) uç `400 Bad Request` döndürür.

---

## 5. `GET /tasks/:id` – Görev detayı

**Request**

```http
GET /tasks/7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "Görev detayı getirildi.",
  "data": {
    "id": "7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02",
    "title": "YOLOv8n ile gıda tespiti modelinin eğitilmesi",
    "description": "Temizlenmiş Custom-Food-v2 veri seti üzerinde YOLOv8n modelinin transfer learning ile 100 epoch eğitilmesi; mAP@0.5 hedefi 0.85.",
    "status": "in-progress",
    "priority": "high",
    "assignee": "Mehmet Kaya",
    "stage": "training",
    "modelName": "YOLOv8n",
    "dataset": "Custom-Food-v2",
    "createdAt": "2026-11-07T08:30:00.000Z",
    "updatedAt": "2026-11-20T11:05:00.000Z"
  }
}
```

**Response – `404 Not Found`**

```json
{
  "success": false,
  "message": "Görev bulunamadı: \"olmayan-id\" ID'sine sahip bir görev yok.",
  "errors": [{ "field": "id", "message": "Geçerli bir görev ID'si gönderin." }]
}
```

---

## 6. `PUT /tasks/:id` – Görev güncelle

Zorunlu alanlar (`title`, `description`, `priority`, `assignee`) her istekte gönderilmelidir. Opsiyonel alanlar (`status`, `stage`, `modelName`, `dataset`) gönderilmezse mevcut değerleri korunur. `id` ve `createdAt` değiştirilemez; `updatedAt` otomatik yenilenir.

**Request**

```http
PUT /tasks/3fb76683-43ea-4399-a07b-446bb26d0c5e
Content-Type: application/json
```

```json
{
  "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
  "description": "Fine-tune başladı; ilk 5 epoch sonunda WER %18.4.",
  "priority": "high",
  "assignee": "Elif Şahin",
  "status": "in-progress"
}
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "Görev başarıyla güncellendi.",
  "data": {
    "id": "3fb76683-43ea-4399-a07b-446bb26d0c5e",
    "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
    "description": "Fine-tune başladı; ilk 5 epoch sonunda WER %18.4.",
    "status": "in-progress",
    "priority": "high",
    "assignee": "Elif Şahin",
    "stage": "training",
    "modelName": "Whisper-small",
    "dataset": "CommonVoice-TR",
    "createdAt": "2026-12-06T11:50:31.375Z",
    "updatedAt": "2026-12-06T11:50:31.431Z"
  }
}
```

**Hatalar:** `400` (doğrulama), `404` (görev yok)

---

## 7. `DELETE /tasks/:id` – Görev sil

**Request**

```http
DELETE /tasks/3fb76683-43ea-4399-a07b-446bb26d0c5e
```

**Response – `200 OK`** (silinen görev döndürülür)

```json
{
  "success": true,
  "message": "Görev başarıyla silindi.",
  "data": {
    "id": "3fb76683-43ea-4399-a07b-446bb26d0c5e",
    "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
    "description": "Fine-tune başladı; ilk 5 epoch sonunda WER %18.4.",
    "status": "in-progress",
    "priority": "high",
    "assignee": "Elif Şahin",
    "stage": "training",
    "modelName": "Whisper-small",
    "dataset": "CommonVoice-TR",
    "createdAt": "2026-12-06T11:50:31.375Z",
    "updatedAt": "2026-12-06T11:50:31.431Z"
  }
}
```

**Hata:** `404` (görev yok / zaten silinmiş)

---

## 8. `GET /reports/completed`

Tamamlanan görevlerin sayısı ve listesi (en son güncellenen en üstte).

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "Tamamlanan görev sayısı: 2",
  "data": {
    "count": 2,
    "tasks": [
      {
        "id": "c4a8b2d6-3e5f-4a1c-9d8e-2b4f0a5d6e04",
        "title": "ESC-10 ses sınıflandırıcısının hiperparametre optimizasyonu",
        "description": "MFCC özellikleriyle eğitilen RandomForest ses sınıflandırıcısı için Optuna ile hiperparametre optimizasyonu yapılması ve 5-fold cross-validation ile değerlendirilmesi.",
        "status": "completed",
        "priority": "medium",
        "assignee": "Ayşe Yılmaz",
        "stage": "evaluation",
        "modelName": "RandomForest",
        "dataset": "ESC-10",
        "createdAt": "2026-11-12T13:20:00.000Z",
        "updatedAt": "2026-11-18T17:45:00.000Z"
      },
      {
        "id": "3f6c2a1e-8b4d-4c7a-9e21-5d0f7a1b2c01",
        "title": "Custom-Food-v2 veri setinin temizlenmesi",
        "description": "Custom-Food-v2 veri setindeki bozuk görsellerin, yinelenen örneklerin ve hatalı bounding-box etiketlerinin tespit edilip temizlenmesi; sınıf dengesizliği raporunun çıkarılması.",
        "status": "completed",
        "priority": "high",
        "assignee": "Ayşe Yılmaz",
        "stage": "data-prep",
        "modelName": null,
        "dataset": "Custom-Food-v2",
        "createdAt": "2026-11-02T09:15:00.000Z",
        "updatedAt": "2026-11-06T16:40:00.000Z"
      }
    ]
  }
}
```

---

## 9. `GET /reports/pending`

Bekleyen (`pending`) görevlerin sayısı ve listesi.

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "Bekleyen görev sayısı: 2",
  "data": {
    "count": 2,
    "tasks": [
      {
        "id": "e2c6d8f1-5a7b-4c3e-9f1a-4d6b2c7f8a06",
        "title": "YOLOv8n modelinin FastAPI ile canlıya alınması",
        "description": "Eğitilen YOLOv8n gıda tespiti modelinin FastAPI ile REST servisi haline getirilmesi, Docker imajının hazırlanması ve /predict endpoint'i için yük testi yapılması.",
        "status": "pending",
        "priority": "low",
        "assignee": "Mehmet Kaya",
        "stage": "deployment",
        "modelName": "YOLOv8n",
        "dataset": "Custom-Food-v2",
        "createdAt": "2026-11-21T15:30:00.000Z",
        "updatedAt": "2026-11-21T15:30:00.000Z"
      },
      {
        "id": "b1e5f3c7-2d4a-4e9b-8c7f-1a3d9e4c5f03",
        "title": "Türkçe NLP duygu analizi veri setinin etiketlenmesi",
        "description": "E-ticaret müşteri yorumlarından oluşan 15.000 örneklik Türkçe veri setinin olumlu/olumsuz/nötr olarak etiketlenmesi ve etiketleyiciler arası uyum (Cohen's Kappa) ölçümü.",
        "status": "pending",
        "priority": "medium",
        "assignee": "Zeynep Demir",
        "stage": "data-prep",
        "modelName": "BERTurk",
        "dataset": "TR-Sentiment-Reviews",
        "createdAt": "2026-11-10T10:00:00.000Z",
        "updatedAt": "2026-11-10T10:00:00.000Z"
      }
    ]
  }
}
```

---

## 10. `GET /reports/summary`

Genel sistem özeti toplam görev sayısını, tamamlanma oranını (%), durum, öncelik ve ML aşaması dağılımlarını ve mühendis bazlı iş yükünü döndürür. En yoğun mühendis ilk sıradadır. Aynı adın Türkçe büyük/küçük harf varyantları tek mühendis altında gruplanır.

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "Genel sistem özeti oluşturuldu.",
  "data": {
    "totalTasks": 6,
    "completionRate": 33.33,
    "statusDistribution": {
      "pending": 2,
      "in-progress": 2,
      "completed": 2
    },
    "priorityDistribution": {
      "low": 1,
      "medium": 2,
      "high": 3
    },
    "stageDistribution": {
      "data-prep": 2,
      "training": 1,
      "evaluation": 2,
      "deployment": 1
    },
    "totalAssignees": 4,
    "assigneeWorkload": [
      { "assignee": "Mehmet Kaya", "totalTasks": 2, "pending": 1, "inProgress": 1, "completed": 0, "highPriority": 1 },
      { "assignee": "Ayşe Yılmaz", "totalTasks": 2, "pending": 0, "inProgress": 0, "completed": 2, "highPriority": 1 },
      { "assignee": "Zeynep Demir", "totalTasks": 1, "pending": 1, "inProgress": 0, "completed": 0, "highPriority": 0 },
      { "assignee": "Can Öztürk", "totalTasks": 1, "pending": 0, "inProgress": 1, "completed": 0, "highPriority": 1 }
    ],
    "generatedAt": "2026-12-06T11:50:31.456Z"
  }
}
```

---

## 11. `GET /` – API bilgisi

```http
GET /
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "MLOpsTrack API'ye hoş geldiniz.",
  "data": {
    "name": "MLOpsTrack",
    "description": "Yapay zeka ve ML ekipleri için görev ve deney yönetim API'si",
    "version": "1.0.0",
    "endpoints": {
      "tasks": [
        "POST   /tasks",
        "GET    /tasks?status=&priority=&stage=&page=&limit=&sort=",
        "GET    /tasks/search?keyword=",
        "GET    /tasks/assignee/:name",
        "GET    /tasks/:id",
        "PUT    /tasks/:id",
        "DELETE /tasks/:id"
      ],
      "reports": ["GET    /reports/completed", "GET    /reports/pending", "GET    /reports/summary"],
      "system": ["GET    /health"]
    }
  }
}
```

---

## 12. `GET /health` – Sağlık kontrolü

```http
GET /health
```

**Response – `200 OK`**

```json
{
  "success": true,
  "message": "Sunucu sağlıklı çalışıyor.",
  "data": {
    "status": "ok",
    "uptimeSeconds": 12,
    "timestamp": "2026-12-06T11:50:31.456Z"
  }
}
```

---

## 13. Hata Yanıtları

### 400 – Doğrulama hatası (`POST /tasks`, `PUT /tasks/:id`)

```json
{ "title": "ab", "priority": "urgent" }
```

```json
{
  "success": false,
  "message": "Doğrulama hatası: Gönderilen görev verisi geçersiz.",
  "errors": [
    { "field": "title", "message": "Başlık (title) en az 3 karakter olmalıdır." },
    { "field": "description", "message": "Açıklama (description) alanı zorunludur." },
    { "field": "priority", "message": "Geçersiz priority değeri: \"urgent\". Geçerli değerler: low, medium, high" },
    { "field": "assignee", "message": "Sorumlu (assignee) alanı zorunludur." }
  ]
}
```

### 400 – Geçersiz JSON

Sondaki virgül JSON sözdizimi hatasına neden olur.

```text
{"title": "Bozuk JSON",}
```

```json
{
  "success": false,
  "message": "Geçersiz JSON formatı. İstek gövdesini kontrol edin.",
  "errors": [
    { "field": "body", "message": "Expected double-quoted property name in JSON at position 23 (line 1 column 24)" }
  ]
}
```

> `errors[0].message` içindeki ayrıştırıcı mesajı Node.js sürümüne göre değişebilir.

### 404 – Bulunamayan rota

```http
GET /olmayan-rota
```

```json
{
  "success": false,
  "message": "İstenen rota bulunamadı: GET /olmayan-rota",
  "errors": [{ "field": "route", "message": "Geçerli endpoint listesi için GET / adresini ziyaret edin." }]
}
```

### 500 – Beklenmeyen sunucu hatası

```json
{
  "success": false,
  "message": "Beklenmeyen bir sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.",
  "errors": []
}
```

> Hata detayları güvenlik nedeniyle istemciye gönderilmez, sunucu konsoluna yazılır. `NODE_ENV=development` ortamında hata mesajı `errors` dizisine eklenir.

### Durum Kodu Özeti

| Kod | Anlamı | Ne zaman? |
|---|---|---|
| 200 | OK | Başarılı okuma, güncelleme, silme |
| 201 | Created | Görev oluşturuldu |
| 400 | Bad Request | Doğrulama hatası, geçersiz JSON veya sorgu parametresi, eksik keyword, boş mühendis adı |
| 404 | Not Found | Görev veya rota bulunamadı |
| 413 | Payload Too Large | Gövde 100kb'tan büyük |
| 500 | Internal Server Error | Beklenmeyen hata |
