/**
 * src/utils/asyncHandler.js
 * Express 4, async fonksiyonlardan fırlatılan hataları otomatik yakalamaz.
 * Bu sarmalayıcı, Promise reddini yakalayıp next(err) ile merkezi hata
 * yöneticisine iletir; böylece controller'larda tekrar eden try/catch gerekmez.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
