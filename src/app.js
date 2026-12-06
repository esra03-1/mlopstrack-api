/**
 * src/app.js
 * Express uygulamasının yapılandırıldığı dosya.
 * Middleware sırası önemlidir:
 *   1) Logger  -> Hatalı istekler dahil HER isteğin loglanması için en başta
 *   2) JSON body parser
 *   3) Rotalar
 *   4) 404 (bulunamayan rota) yakalayıcı
 *   5) Merkezi hata yöneticisi (her zaman en sonda)
 */
const express = require('express');

const loggerMiddleware = require('./middlewares/loggerMiddleware');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const taskRoutes = require('./routes/taskRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { sendSuccess } = require('./utils/response');

const app = express();

// Güvenlik: Express sürüm bilgisini başlıklarda gizle
app.disable('x-powered-by');
// JSON yanıtlarını okunabilir (girintili) biçimde döndür
app.set('json spaces', 2);

// 1) İstek loglama
app.use(loggerMiddleware);

// 2) JSON gövde ayrıştırıcı (max 100kb)
app.use(express.json({ limit: '100kb' }));

// Kök endpoint: API hakkında kısa bilgi ve endpoint listesi
app.get('/', (req, res) => {
  sendSuccess(res, 200, 'MLOpsTrack API\'ye hoş geldiniz.', {
    name: 'MLOpsTrack',
    description: 'Yapay zeka ve ML ekipleri için görev ve deney yönetim API\'si',
    version: '1.0.0',
    endpoints: {
      tasks: [
        'POST   /tasks',
        'GET    /tasks?status=&priority=&stage=&page=&limit=&sort=',
        'GET    /tasks/search?keyword=',
        'GET    /tasks/assignee/:name',
        'GET    /tasks/:id',
        'PUT    /tasks/:id',
        'DELETE /tasks/:id',
      ],
      reports: ['GET    /reports/completed', 'GET    /reports/pending', 'GET    /reports/summary'],
      system: ['GET    /health'],
    },
  });
});

// Sağlık kontrolü (deployment / monitoring araçları için)
app.get('/health', (req, res) => {
  sendSuccess(res, 200, 'Sunucu sağlıklı çalışıyor.', {
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// 3) Ana rotalar
app.use('/tasks', taskRoutes);
app.use('/reports', reportRoutes);

// 4) Bulunamayan rotalar
app.use(notFoundHandler);

// 5) Merkezi hata yönetimi
app.use(errorHandler);

module.exports = app;
