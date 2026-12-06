/**
 * src/middlewares/loggerMiddleware.js
 * Gelen her isteği loglar:
 *   [ISO zaman damgası] METOD /endpoint DURUM_KODU - süre ms
 * Log satırı hem konsola yazdırılır hem de logs/requests.log dosyasına eklenir.
 * Durum kodu ve süre ancak yanıt gönderildikten sonra bilindiği için
 * kayıt, yanıtın 'finish' olayında yapılır.
 */
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

// Log dosyası yolu (testlerde LOG_FILE ortam değişkeniyle değiştirilebilir)
const LOG_FILE = process.env.LOG_FILE
  ? path.resolve(process.env.LOG_FILE)
  : path.join(__dirname, '..', '..', 'logs', 'requests.log');

// logs/ klasörü yoksa uygulama başlarken otomatik oluştur
fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });

// Konsolda durum koduna göre renklendirme (ANSI renk kodları)
function colorize(statusCode, text) {
  if (statusCode >= 500) return `\x1b[31m${text}\x1b[0m`; // kırmızı
  if (statusCode >= 400) return `\x1b[33m${text}\x1b[0m`; // sarı
  if (statusCode >= 300) return `\x1b[36m${text}\x1b[0m`; // camgöbeği
  return `\x1b[32m${text}\x1b[0m`; // yeşil
}

function loggerMiddleware(req, res, next) {
  const startedAt = process.hrtime.bigint(); // Yüksek çözünürlüklü başlangıç zamanı
  const timestamp = new Date().toISOString(); // İsteğin geldiği an

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const line = `[${timestamp}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs.toFixed(2)} ms`;

    // Test ortamında konsolu kirletmemek için konsol çıktısı kapatılır
    if (process.env.NODE_ENV !== 'test') {
      console.log(colorize(res.statusCode, line));
    }

    // Dosyaya asenkron ekleme (yanıtı bekletmez)
    fsp.appendFile(LOG_FILE, `${line}\n`, 'utf-8').catch((err) => {
      console.error('Log dosyasına yazılamadı:', err.message);
    });
  });

  next();
}

module.exports = loggerMiddleware;
