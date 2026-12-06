# MLOpsTrack – Postman Test Senaryoları

Bu doküman, teslim için Postman ekran görüntüsü alırken izlenecek adımları sırasıyla anlatır. Her senaryoda **ne gönderileceği**, **beklenen durum kodu** ve **ekran görüntüsünde görünmesi gerekenler** belirtilmiştir.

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

> 💡 **Tamamını tek seferde test etmek için:** Koleksiyona sağ tıklayın → **Run collection** → **Run MLOpsTrack API**. Tüm testlerin yeşil olduğu Runner ekranı ayrıca güzel bir ekran görüntüsüdür.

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
- 📸 **Ekran görüntüsü 1**

### Senaryo 2.2 – Tüm görevleri listeleme (GET)
- **İstek:** `GET {{baseUrl}}/tasks`
- **Beklenen:** `200 OK`
- **Kontrol:** 7 görev (6 örnek + yeni eklenen), `pagination: { total: 7, page: 1, limit: 10, totalPages: 1 }`.
- 📸 **Ekran görüntüsü 2**

### Senaryo 2.3 – Tekil görev detayı (GET by ID)
- **İstek:** `GET {{baseUrl}}/tasks/{{taskId}}`
- **Beklenen:** `200 OK`
- **Kontrol:** 2.1'de oluşturulan görevin bilgileri.
- 📸 **Ekran görüntüsü 3**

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
- 📸 **Ekran görüntüsü 4**

### Senaryo 2.5 – Kalıcılık kontrolü (opsiyonel ama önerilir)
1. Sunucuyu `Ctrl+C` ile durdurun ve tekrar `npm start` ile başlatın.
2. `GET {{baseUrl}}/tasks/{{taskId}}` isteğini tekrar gönderin.
- **Beklenen:** `200 OK` – Güncellenmiş görev hâlâ mevcut (veriler `tasks.json` dosyasında saklanır).
- 📸 **Ekran görüntüsü 5** (isteğe bağlı: `src/data/tasks.json` dosyasının editördeki görüntüsü)

### Senaryo 2.6 – Görev silme (DELETE)
- **İstek:** `DELETE {{baseUrl}}/tasks/{{taskId}}`
- **Beklenen:** `200 OK`, `"Görev başarıyla silindi."` ve silinen görevin verisi.
- **Doğrulama:** Aynı isteği tekrar gönderin → `404 Not Found`.
- 📸 **Ekran görüntüsü 6**

---

## 3. Filtreleme, Sıralama ve Sayfalama

> Bu bölüme başlamadan önce veriyi sıfırlamak isterseniz: sunucuyu durdurun, `npm run seed`, `npm start`.

| # | İstek | Beklenen sonuç (seed verisiyle) | 📸 |
|---|---|---|---|
| 3.1 | `GET /tasks?status=completed` | 2 görev (veri temizleme, ESC-10 optimizasyonu) | 7 |
| 3.2 | `GET /tasks?priority=high` | 3 görev | 8 |
| 3.3 | `GET /tasks?stage=training` | 1 görev (YOLOv8n eğitimi) | 9 |
| 3.4 | `GET /tasks?status=in-progress&priority=high` | 2 görev (YOLOv8n, LLaMA-3-8B) – birleşik filtre | 10 |
| 3.5 | `GET /tasks?page=1&limit=2` | 2 kayıt, `pagination.totalPages: 3` | 11 |
| 3.6 | `GET /tasks?page=2&limit=2` | Sonraki 2 kayıt, `pagination.page: 2` | – |
| 3.7 | `GET /tasks?sort=createdAt` | En eski görev (veri temizleme) en üstte | 12 |
| 3.8 | `GET /tasks?sort=-createdAt` | En yeni görev (FastAPI deployment) en üstte | 13 |
| 3.9 | `GET /tasks?sort=-priority` | Önce `high`, sonra `medium`, en son `low` | – |
| 3.10 | `GET /tasks?status=pending&sort=-createdAt&page=1&limit=5` | Tüm parametreler bir arada | – |

Her birinde `200 OK` ve yanıttaki `filters` / `pagination` nesnelerini kontrol edin.

---

## 4. Arama ve Mühendis Sorguları

| # | İstek | Beklenen | 📸 |
|---|---|---|---|
| 4.1 | `GET /tasks/search?keyword=yolo` | 2 görev – büyük/küçük harf duyarsız (`YOLOv8n` eşleşir) | 14 |
| 4.2 | `GET /tasks/search?keyword=ESC-10` | 1 görev – `dataset` alanında eşleşme | – |
| 4.3 | `GET /tasks/search?keyword=quantization` | 1 görev – `title`/`description` eşleşmesi | – |
| 4.4 | `GET /tasks/assignee/Mehmet Kaya` | 2 görev | 15 |
| 4.5 | `GET /tasks/assignee/ayşe yılmaz` | 2 görev – küçük harfle yazılsa da eşleşir | – |
| 4.6 | `GET /tasks/assignee/Olmayan Kişi` | `200 OK`, `count: 0`, boş liste | – |

---

## 5. Raporlama

| # | İstek | Beklenen (seed verisiyle) | 📸 |
|---|---|---|---|
| 5.1 | `GET /reports/completed` | `count: 2` ve tamamlanan görevler | 16 |
| 5.2 | `GET /reports/pending` | `count: 2` ve bekleyen görevler | 17 |
| 5.3 | `GET /reports/summary` | `totalTasks: 6`, `completionRate: 33.33`, durum / öncelik / aşama dağılımları, 4 mühendisin iş yükü | 18 |

---

## 6. Hata ve Doğrulama Senaryoları

### Senaryo 6.1 – Zorunlu alanlar eksik
- **İstek:** `POST /tasks` – Body: `{ "title": "Eksik alanlı görev" }`
- **Beklenen:** `400 Bad Request`
- **Kontrol:** `errors` dizisinde `description`, `priority`, `assignee` için ayrı ayrı açıklayıcı mesajlar.
- 📸 **Ekran görüntüsü 19**

### Senaryo 6.2 – Geçersiz değerler
- **İstek:** `POST /tasks` – Body:
  ```json
  { "title": "ab", "description": "kısa", "priority": "urgent", "assignee": "", "stage": "testing", "status": "done" }
  ```
- **Beklenen:** `400 Bad Request` – title (min 3), description (min 5), priority, assignee (boş), status ve stage için 6 hata.
- 📸 **Ekran görüntüsü 20**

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
- 📸 **Ekran görüntüsü 21**

### Senaryo 6.5 – Olmayan görev (404)
| İstek | Beklenen |
|---|---|
| `GET /tasks/{{invalidId}}` | `404 Not Found` – "Görev bulunamadı" 📸 22 |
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
- 📸 **Ekran görüntüsü 23**

---

## 7. Loglama Kontrolü

1. Yukarıdaki istekleri gönderdikten sonra sunucu konsoluna bakın: her istek renkli olarak (2xx yeşil, 4xx sarı, 5xx kırmızı) listelenir.
2. `logs/requests.log` dosyasını açın. Örnek içerik:
   ```
   [2026-12-06T11:50:31.375Z] POST /tasks 201 - 12.41 ms
   [2026-12-06T11:50:31.402Z] GET /tasks?status=completed 200 - 3.08 ms
   [2026-12-06T11:50:31.420Z] GET /tasks/olmayan-gorev-id-12345 404 - 1.92 ms
   ```
- 📸 **Ekran görüntüsü 24** (konsol) ve **25** (`requests.log` dosyası)

---

## 8. Otomatik Testler (Bonus)

```bash
npm test
```
16 testin tamamının `✔` ile geçtiği terminal çıktısı da teslim dosyasına eklenebilir. 📸 **Ekran görüntüsü 26**

---

## Ekran Görüntüsü Kontrol Listesi

- [ ] 1–6: CRUD (POST 201, GET liste, GET detay, PUT, kalıcılık, DELETE)
- [ ] 7–13: Filtreleme, birleşik filtre, sayfalama, sıralama
- [ ] 14–15: Arama ve mühendis sorgusu
- [ ] 16–18: Raporlar
- [ ] 19–23: Validation, geçersiz JSON, 404 görev, 404 rota
- [ ] 24–25: Konsol ve `requests.log`
- [ ] 26: `npm test` çıktısı (opsiyonel)
