/**
 * src/utils/AppError.js
 * Uygulama içinde bilinçli olarak fırlatılan (öngörülen) hatalar için özel sınıf.
 * Merkezi hata yöneticisi bu sınıftaki statusCode ve errors alanlarını kullanarak
 * standart formatta yanıt üretir.
 */
class AppError extends Error {
  /**
   * @param {string} message    Kullanıcıya gösterilecek açıklayıcı mesaj
   * @param {number} statusCode HTTP durum kodu (örn. 400, 404)
   * @param {Array}  errors     Detaylı hata listesi (örn. doğrulama hataları)
   */
  constructor(message, statusCode = 500, errors = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true; // Öngörülen hata olduğunu belirtir
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
