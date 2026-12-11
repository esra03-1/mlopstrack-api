# MLOpsTrack – Postman Test Senaryoları

Bu doküman Postman isteklerini, beklenen yanıtları ve repodaki ekran görüntülerini içerir. Ek senaryoları koleksiyonu çalıştırarak kontrol edebilirsiniz.

---

## 0. Hazırlık

1. Bağımlılıkları yükleyin ve veriyi başlangıç durumuna getirin:
   ```bash
   npm install
   npm run seed     # tasks.json -> 6 örnek görev
   npm start
   ```
2. Konsolda `MLOpsTrack API çalışıyor  Adres: http://localhost:3000` mesajını görün.
3. Postman → **Import** → `MLOpsTrack_Postman_Collection.json` dosyasını seçin.
4. Koleksiyon değişkenlerini kontrol edin (Koleksiyon → **Variables**):
   | Değişken | Değer |
   |---|---|
   | `baseUrl` | `http://localhost:3000` |
   | `taskId` | (Yeni Görev Oluştur isteği otomatik doldurur) |
   | `invalidId` | `olmayan-gorev-id-12345` |

> 💡 **Ekran görüntüsü ipucu:** Her görüntüde **metot + URL**, **Body** sekmesi (varsa), **durum kodu (Status)**, **yanıt süresi** ve **yanıt JSON'u** birlikte görünsün. Postman'in **Test Results** sekmesindeki yeşil "PASS" sonuçları da görüntüye eklenebilir.

> **Tam koleksiyon testi:** Altı örnek görevi yükledikten sonra koleksiyona sağ tıklayın ve **Run collection** ile tüm klasörleri sırayla çalıştırın. CRUD klasöründeki POST isteği `taskId` değişkenini doldurur. Türkçe isim testi, başlangıç verisinde Ayşe Yılmaz'a atanmış iki görev bekler.

---

## 1. Sistem Kontrolü

| # | İstek | Beklenen | Ekranda kontrol |
|---|---|---|---|
| 1.1 | `GET {{baseUrl}}/` | `200 OK` | API adı ve endpoint listesi |
| 1.2 | `GET {{baseUrl}}/health` | `200 OK` | `"status": "ok"`, `uptimeSeconds` |

---

## 2. CRUD Senaryoları

### Senaryo 2.1 – Yeni görev oluşturma (POST)
- **İstek:** `POST {{baseUrl}}/tasks` – Body → raw → JSON:
  ```json
  {
    "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
    "description": "Whisper-small modelinin Common Voice Türkçe veri setiyle fine-tune edilmesi ve WER metriğinin raporlanması.",
    "priority": "high",
    "assignee": "Elif Şahin",
    "stage": "training",
    "modelName": "Whisper-small",
    "dataset": "CommonVoice-TR"
  }
  ```
- **Beklenen:** `201 Created`
- **Kontrol:** `success: true`, otomatik üretilen `id`, `status: "pending"` (varsayılan), `createdAt` ve `updatedAt`.
- [01 — Görev oluşturma](../screenshots/01-post-create-task.png)

### Senaryo 2.2 – Tüm görevleri listeleme (GET)
- **İstek:** `GET {{baseUrl}}/tasks`
- **Beklenen:** `200 OK`
- **Kontrol:** 7 görev (6 örnek + yeni eklenen), `pagination: { total: 7, page: 1, limit: 10, totalPages: 1 }`.
- [02 — Görev listeleme](../screenshots/02-get-all-tasks.png)

### Senaryo 2.3 – Tekil görev detayı (GET by ID)
- **İstek:** `GET {{baseUrl}}/tasks/{{taskId}}`
- **Beklenen:** `200 OK`
- **Kontrol:** 2.1'de oluşturulan görevin bilgileri.
- [03 — Görev detayı](../screenshots/03-get-task-detail.png)

### Senaryo 2.4 – Görev güncelleme (PUT)
- **İstek:** `PUT {{baseUrl}}/tasks/{{taskId}}` – Body:
  ```json
  {
    "title": "Whisper modelinin Türkçe ses verisiyle fine-tune edilmesi",
    "description": "Whisper-small fine-tune işlemi başladı; ilk 5 epoch sonunda WER %18.4.",
    "priority": "high",
    "assignee": "Elif Şahin",
    "status": "in-progress"
  }
  ```
- **Beklenen:** `200 OK`
- **Kontrol:** `status: "in-progress"`, yeni açıklama, `updatedAt` değerinin `createdAt`'ten farklı olması; gönderilmeyen `modelName`/`dataset` değerlerinin korunması.
- [04 — Görev güncelleme](../screenshots/04-put-update-task.png)

### Senaryo 2.5 – Kalıcılık kontrolü (opsiyonel ama önerilir)
1. Sunucuyu `Ctrl+C` ile durdurun ve tekrar `npm start` ile başlatın.
2. `GET {{baseUrl}}/tasks/{{taskId}}` isteğini tekrar gönderin.
- **Beklenen:** `200 OK` – Güncellenmiş görev hâlâ mevcut (veriler `tasks.json` dosyasında saklanır).

### Senaryo 2.6 – Görev silme (DELETE)
- **İstek:** `DELETE {{baseUrl}}/tasks/{{taskId}}`
- **Beklenen:** `200 OK`, `"Görev başarıyla silindi."` ve silinen görevin verisi.
- **Doğrulama:** Aynı isteği tekrar gönderin → `404 Not Found`.
- [05 — Görev silme](../screenshots/05-delete-task.png)

---

## 3. Filtreleme, Sıralama ve Sayfalama

> Bu bölüme başlamadan önce veriyi sıfırlamak isterseniz: sunucuyu durdurun, `npm run seed`, `npm start`.

| # | İstek | Beklenen sonuç (başlangıç verisiyle) |
|---|---|---|
| 3.1 | `GET /tasks?status=completed` | 2 görev (veri temizleme, ESC-10 optimizasyonu) |
| 3.2 | `GET /tasks?priority=high` | 3 görev |
| 3.3 | `GET /tasks?stage=training` | 1 görev (YOLOv8n eğitimi) |
| 3.4 | `GET /tasks?status=in-progress&priority=high` | 2 görev (YOLOv8n, LLaMA-3-8B) |
| 3.5 | `GET /tasks?page=1&limit=2` | 2 kayıt, `pagination.totalPages: 3` |
| 3.6 | `GET /tasks?page=2&limit=2` | Sonraki 2 kayıt, `pagination.page: 2` |
| 3.7 | `GET /tasks?sort=createdAt` | En eski görev (veri temizleme) en üstte |
| 3.8 | `GET /tasks?sort=-createdAt` | En yeni görev (FastAPI deployment) en üstte |
| 3.9 | `GET /tasks?sort=-priority` | Önce `high`, sonra `medium`, en son `low` |
| 3.10 | `GET /tasks?status=pending&sort=-createdAt&page=1&limit=5` | 2 bekleyen görev, yeniden eskiye sıralı |

Her birinde `200 OK` ve yanıttaki `filters` / `pagination` nesnelerini kontrol edin.

---

## 4. Arama ve Mühendis Sorguları

| # | İstek | Beklenen |
|---|---|---|
| 4.1 | `GET /tasks/search?keyword=yolo` | 2 görev – büyük/küçük harf duyarsız (`YOLOv8n` eşleşir) |
| 4.2 | `GET /tasks/search?keyword=ESC-10` | 1 görev – `dataset` alanında eşleşme |
| 4.3 | `GET /tasks/search?keyword=quantization` | 1 görev – başlıkta eşleşme |
| 4.4 | `GET /tasks/assignee/Mehmet%20Kaya` | 2 görev |
| 4.5 | `GET /tasks/assignee/AY%C5%9EE%20YILMAZ` | 2 görev – `AYŞE YILMAZ`, başlangıç verisindeki `Ayşe Yılmaz` ile eşleşir |
| 4.6 | `GET /tasks/assignee/Olmayan%20Ki%C5%9Fi` | `200 OK`, `count: 0`, boş liste |

---

## 5. Raporlama

| # | İstek | Beklenen (başlangıç verisiyle) |
|---|---|---|
| 5.1 | `GET /reports/completed` | `data.count: 2` ve tamamlanan görevler |
| 5.2 | `GET /reports/pending` | `data.count: 2` ve bekleyen görevler |
| 5.3 | `GET /reports/summary` | `totalTasks: 6`, `completionRate: 33.33`, durum / öncelik / aşama dağılımları, 4 mühendisin iş yükü |

[06 — Tamamlanan görevler raporu](../screenshots/06-get-reports-completed.png)

---

## 6. Hata ve Doğrulama Senaryoları

### Senaryo 6.1 – Zorunlu alanlar eksik
- **İstek:** `POST /tasks` – Body: `{ "title": "Eksik alanlı görev" }`
- **Beklenen:** `400 Bad Request`
- **Kontrol:** `errors` dizisinde `description`, `priority`, `assignee` için ayrı ayrı açıklayıcı mesajlar.
- [07 — Zorunlu alanlar eksik](../screenshots/07-post-validation-error.png)

### Senaryo 6.2 – Geçersiz değerler
- **İstek:** `POST /tasks` – Body:
  ```json
  { "title": "ab", "description": "kısa", "priority": "urgent", "assignee": "", "stage": "testing", "status": "done" }
  ```
- **Beklenen:** `400 Bad Request` – title (min 3), description (min 5), priority, assignee (boş), status ve stage için 6 hata.

### Senaryo 6.3 – Boş gövde ile güncelleme
- **İstek:** `PUT /tasks/7a9d4e2b-1c3f-4b8e-a5d6-0e2f8c3b4d02` – Body: `{}`
- **Beklenen:** `400 Bad Request` – zorunlu alan hataları.

### Senaryo 6.4 – Geçersiz JSON
- **İstek:** `POST /tasks` – Body (raw, JSON; sondaki virgül hatalı):
  ```
  {
    "title": "Bozuk JSON",
    "priority": "high",
  }
  ```
- **Beklenen:** `400 Bad Request`, `"Geçersiz JSON formatı. İstek gövdesini kontrol edin."`

### Senaryo 6.5 – Olmayan görev (404)
| İstek | Beklenen |
|---|---|
| `GET /tasks/{{invalidId}}` | `404 Not Found` – "Görev bulunamadı" |
| `PUT /tasks/{{invalidId}}` (geçerli gövdeyle) | `404 Not Found` |
| `DELETE /tasks/{{invalidId}}` | `404 Not Found` |

### Senaryo 6.6 – Geçersiz sorgu parametreleri
| İstek | Beklenen |
|---|---|
| `GET /tasks?status=done&priority=urgent` | `400` – status ve priority hataları |
| `GET /tasks?page=0&limit=abc&sort=foo` | `400` – page, limit ve sort hataları |
| `GET /tasks/search` | `400` – keyword zorunlu |

### Senaryo 6.7 – Bulunamayan rota
- **İstek:** `GET /olmayan-rota`
- **Beklenen:** `404 Not Found`, `"İstenen rota bulunamadı: GET /olmayan-rota"`

---

## 7. Loglama Kontrolü

1. Yukarıdaki istekleri gönderdikten sonra sunucu konsoluna bakın: her istek renkli olarak (2xx yeşil, 4xx sarı, 5xx kırmızı) listelenir.
2. `logs/requests.log` dosyasını açın. Örnek içerik:
   ```
   [2026-12-06T11:50:31.375Z] POST /tasks 201 - 12.41 ms
   [2026-12-06T11:50:31.402Z] GET /tasks?status=completed 200 - 3.08 ms
   [2026-12-06T11:50:31.420Z] GET /tasks/olmayan-gorev-id-12345 404 - 1.92 ms
   ```

---

## 8. Otomatik Testler (Bonus)

```bash
npm test
```
17 testin tamamının geçtiğini terminal çıktısında kontrol edin.
