/**
 * src/middlewares/errorHandler.js
 * Merkezi hata yönetimi.
 *  - notFoundHandler : Tanımlı olmayan rotalar için 404 üretir.
 *  - errorHandler    : Tüm hataları yakalar ve standart formatta döndürür:
 *                      { success: false, message: "...", errors: [...] }
 *
 * Yakalanan hata türleri:
 *  - Geçersiz JSON gövdesi           -> 400 Bad Request
 *  - Çok büyük istek gövdesi         -> 413 Payload Too Large
 *  - AppError (öngörülen hatalar)    -> kendi statusCode değeri (400, 404 ...)
 *  - Beklenmeyen tüm hatalar         -> 500 Internal Server Error
 */
const AppError = require('../utils/AppError');

/** Hiçbir rotayla eşleşmeyen istekler için 404 hatası oluşturur. */
function notFoundHandler(req, res, next) {
  next(
    new AppError(`İstenen rota bulunamadı: ${req.method} ${req.originalUrl}`, 404, [
      { field: 'route', message: 'Geçerli endpoint listesi için GET / adresini ziyaret edin.' },
    ])
  );
}

// Express'in bunu hata yöneticisi olarak tanıması için 4 parametre zorunludur
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Beklenmeyen bir sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.';
  let errors = [];

  if (err.type === 'entity.parse.failed') {
    // express.json() geçersiz JSON gövdesi yakaladığında
    statusCode = 400;
    message = 'Geçersiz JSON formatı. İstek gövdesini kontrol edin.';
    errors = [{ field: 'body', message: err.message }];
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'İstek gövdesi çok büyük (maksimum 100kb).';
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors || [];
  } else {
    // Beklenmeyen hata: detaylar sunucu konsoluna yazılır, istemciye sızdırılmaz
    console.error('[HATA]', err);
    if (process.env.NODE_ENV === 'development') {
      errors = [{ message: err.message }];
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}

module.exports = { notFoundHandler, errorHandler };
