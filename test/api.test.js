/**
 * test/api.test.js
 * Node.js yerleşik test koşucusu (node:test) ile uçtan uca API testleri.
 * Harici bağımlılık gerektirmez: Uygulama rastgele bir portta başlatılır ve
 * yerleşik fetch ile istek atılır. Gerçek tasks.json dosyasına dokunmamak için
 * testler geçici bir veri dosyası ve geçici bir log dosyası kullanır.
 *
 * Çalıştırma: npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Geçici veri ve log dosyaları (app yüklenmeden ÖNCE ayarlanmalı)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mlopstrack-test-'));
process.env.NODE_ENV = 'test';
process.env.TASKS_FILE = path.join(tmpDir, 'tasks.json');
process.env.LOG_FILE = path.join(tmpDir, 'requests.log');
fs.copyFileSync(path.join(__dirname, '..', 'src', 'data', 'seed-tasks.json'), process.env.TASKS_FILE);

const app = require('../src/app');

let server;
let baseUrl;

/** Kısa yardımcı: JSON istek atar, { status, body } döndürür. */
async function request(method, url, body, rawBody) {
  const options = { method, headers: {} };
  if (body !== undefined || rawBody !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = rawBody !== undefined ? rawBody : JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${url}`, options);
  return { status: res.status, body: await res.json() };
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const validTask = {
  title: 'ResNet50 ile görüntü sınıflandırma',
  description: 'CIFAR-10 üzerinde ResNet50 fine-tuning yapılması',
  priority: 'high',
  assignee: 'Elif Şahin',
  stage: 'training',
  modelName: 'ResNet50',
  dataset: 'CIFAR-10',
};

let createdId;

test('GET /tasks başlangıçta 6 görev ve sayfalama bilgisi döndürür', async () => {
  const { status, body } = await request('GET', '/tasks');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.length, 6);
  assert.deepEqual(body.pagination, { total: 6, page: 1, limit: 10, totalPages: 1 });
});

test('POST /tasks geçerli veriyle 201 ve varsayılan alanlarla görev oluşturur', async () => {
  const { status, body } = await request('POST', '/tasks', validTask);
  assert.equal(status, 201);
  assert.equal(body.data.status, 'pending');
  assert.ok(body.data.id);
  assert.ok(body.data.createdAt);
  createdId = body.data.id;

  // stage verilmezse varsayılan "training" olmalı
  const res2 = await request('POST', '/tasks', { ...validTask, stage: undefined, title: 'Stage yok testi' });
  assert.equal(res2.body.data.stage, 'training');
  await request('DELETE', `/tasks/${res2.body.data.id}`);
});

test('POST /tasks eksik/geçersiz alanlarda 400 ve hata dizisi döndürür', async () => {
  const { status, body } = await request('POST', '/tasks', { title: 'ab', priority: 'urgent' });
  assert.equal(status, 400);
  assert.equal(body.success, false);
  const fields = body.errors.map((e) => e.field);
  assert.ok(fields.includes('title'));
  assert.ok(fields.includes('description'));
  assert.ok(fields.includes('priority'));
  assert.ok(fields.includes('assignee'));
});

test('Geçersiz JSON gövdesi 400 döndürür', async () => {
  const { status, body } = await request('POST', '/tasks', undefined, '{"title": "x",');
  assert.equal(status, 400);
  assert.match(body.message, /Geçersiz JSON/);
});

test('GET /tasks/:id mevcut görevi döndürür, olmayan için 404', async () => {
  const ok = await request('GET', `/tasks/${createdId}`);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.title, validTask.title);

  const missing = await request('GET', '/tasks/olmayan-id');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.success, false);
});

test('PUT /tasks/:id görevi günceller; olmayan için 404', async () => {
  const { status, body } = await request('PUT', `/tasks/${createdId}`, { ...validTask, status: 'completed' });
  assert.equal(status, 200);
  assert.equal(body.data.status, 'completed');
  assert.notEqual(body.data.updatedAt, body.data.createdAt);

  const missing = await request('PUT', '/tasks/olmayan-id', validTask);
  assert.equal(missing.status, 404);
});

test('Filtreleme: status, priority ve stage birlikte çalışır', async () => {
  const { body } = await request('GET', '/tasks?status=in-progress&priority=high&stage=training');
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].modelName, 'YOLOv8n');
});

test('Geçersiz filtre değeri 400 döndürür', async () => {
  const { status } = await request('GET', '/tasks?status=done');
  assert.equal(status, 400);
});

test('Sayfalama ve sıralama doğru çalışır', async () => {
  const { body } = await request('GET', '/tasks?page=2&limit=3&sort=createdAt');
  assert.equal(body.data.length, 3);
  assert.equal(body.pagination.totalPages, 3); // 7 görev / 3
  const dates = body.data.map((t) => new Date(t.createdAt).getTime());
  assert.deepEqual(dates, [...dates].sort((a, b) => a - b));

  const desc = await request('GET', '/tasks?sort=-createdAt&limit=1');
  assert.equal(desc.body.data[0].id, createdId); // en yeni görev
});

test('GET /tasks/search büyük/küçük harf duyarsız arar; keyword zorunludur', async () => {
  const { body } = await request('GET', '/tasks/search?keyword=YOLO');
  assert.equal(body.count, 2);

  const byDataset = await request('GET', '/tasks/search?keyword=esc-10');
  assert.equal(byDataset.body.count, 1);

  const noKeyword = await request('GET', '/tasks/search');
  assert.equal(noKeyword.status, 400);
});

test('GET /tasks/assignee/:name büyük/küçük harf duyarsız çalışır', async () => {
  const { status, body } = await request('GET', `/tasks/assignee/${encodeURIComponent('mehmet kaya')}`);
  assert.equal(status, 200);
  assert.equal(body.count, 2);
});

test('Raporlar: completed, pending ve summary', async () => {
  const completed = await request('GET', '/reports/completed');
  assert.equal(completed.body.data.count, 3); // 2 seed + güncellenen görev

  const pending = await request('GET', '/reports/pending');
  assert.equal(pending.body.data.count, 2);

  const summary = await request('GET', '/reports/summary');
  assert.equal(summary.body.data.totalTasks, 7);
  assert.equal(summary.body.data.statusDistribution['in-progress'], 2);
  assert.equal(summary.body.data.stageDistribution.training, 2);
  assert.ok(Array.isArray(summary.body.data.assigneeWorkload));
});

test('Türkçe isimler sorguda eşleşir ve raporda tek mühendis olarak gruplanır', async () => {
  const { status, body } = await request('POST', '/tasks', {
    ...validTask,
    assignee: 'AYŞE YILMAZ',
  });
  assert.equal(status, 201);
  const id = body.data.id;

  try {
    for (const name of ['Ayşe Yılmaz', 'ayşe yılmaz', 'AYŞE YILMAZ']) {
      const response = await request('GET', `/tasks/assignee/${encodeURIComponent(name)}`);
      assert.equal(response.status, 200);
      assert.equal(response.body.count, 3);
      assert.ok(response.body.data.some((task) => task.id === id));
    }

    const { body: summary } = await request('GET', '/reports/summary');
    assert.equal(summary.data.totalAssignees, 5);
    assert.equal(summary.data.assigneeWorkload[0].totalTasks, 3);
    assert.equal(summary.data.assigneeWorkload[0].assignee, 'Ayşe Yılmaz');
  } finally {
    await request('DELETE', `/tasks/${id}`);
  }
});

test('DELETE /tasks/:id görevi siler; tekrar silmek 404 döndürür', async () => {
  const first = await request('DELETE', `/tasks/${createdId}`);
  assert.equal(first.status, 200);
  const second = await request('DELETE', `/tasks/${createdId}`);
  assert.equal(second.status, 404);
});

test('Bilinmeyen rota 404 döndürür', async () => {
  const { status, body } = await request('GET', '/olmayan-rota');
  assert.equal(status, 404);
  assert.equal(body.success, false);
});

test('Eşzamanlı POST isteklerinde veri kaybı olmaz', async () => {
  const before = (await request('GET', '/tasks')).body.pagination.total;
  await Promise.all(
    Array.from({ length: 10 }, (_, i) => request('POST', '/tasks', { ...validTask, title: `Paralel görev ${i}` }))
  );
  const afterTotal = (await request('GET', '/tasks')).body.pagination.total;
  assert.equal(afterTotal, before + 10);
});

test('Loglar dosyaya yazılır', async () => {
  await new Promise((r) => setTimeout(r, 100));
  const log = fs.readFileSync(process.env.LOG_FILE, 'utf-8');
  assert.match(log, /\[\d{4}-\d{2}-\d{2}T.*Z\] GET \/tasks 200 - \d+\.\d{2} ms/);
});
