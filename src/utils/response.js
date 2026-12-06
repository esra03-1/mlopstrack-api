/**
 * src/utils/response.js
 * Tüm başarılı yanıtların aynı formatta dönmesini sağlayan yardımcı fonksiyon.
 * Format: { success: true, message: "...", data: ..., ...ekAlanlar }
 */

/**
 * @param {import('express').Response} res
 * @param {number} statusCode HTTP durum kodu
 * @param {string} message    Açıklayıcı mesaj
 * @param {*}      data       Yanıt verisi
 * @param {object} extra      Ek alanlar (örn. pagination, count)
 */
function sendSuccess(res, statusCode, message, data = null, extra = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    ...extra,
    data,
  });
}

module.exports = { sendSuccess };
