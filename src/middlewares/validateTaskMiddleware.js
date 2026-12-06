/**
 * src/middlewares/validateTaskMiddleware.js
 * POST /tasks ve PUT /tasks/:id isteklerinde gövdeyi doğrular.
 *
 * Zorunlu alanlar : title (min 3), description (min 5), priority, assignee
 * Opsiyonel alanlar: status, stage, modelName, dataset (gönderilirse doğrulanır)
 *
 * Hataların TAMAMI toplanır ve tek seferde, alan bazlı bir dizi olarak
 * 400 Bad Request ile döndürülür. Böylece istemci tüm sorunları bir kerede görür.
 */
const AppError = require('../utils/AppError');
const { STATUSES, PRIORITIES, STAGES, LIMITS } = require('../config/constants');

/** Değerin boş olmayan bir string olup olmadığını kontrol eder. */
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

/** Zorunlu metin alanını (uzunluk sınırlarıyla) doğrular. */
function validateRequiredString(body, field, label, errors) {
  const value = body[field];
  const { min, max } = LIMITS[field];

  if (value === undefined || value === null) {
    errors.push({ field, message: `${label} alanı zorunludur.` });
  } else if (typeof value !== 'string') {
    errors.push({ field, message: `${label} alanı metin (string) olmalıdır.` });
  } else if (!isNonEmptyString(value)) {
    errors.push({ field, message: `${label} alanı boş bırakılamaz.` });
  } else if (value.trim().length < min) {
    errors.push({ field, message: `${label} en az ${min} karakter olmalıdır.` });
  } else if (value.trim().length > max) {
    errors.push({ field, message: `${label} en fazla ${max} karakter olabilir.` });
  }
}

/** Opsiyonel metin alanını doğrular (null veya gönderilmemesi serbesttir). */
function validateOptionalString(body, field, label, errors) {
  const value = body[field];
  if (value === undefined || value === null) return;

  if (typeof value !== 'string') {
    errors.push({ field, message: `${label} alanı metin (string) olmalıdır.` });
  } else if (value.trim().length > LIMITS[field].max) {
    errors.push({ field, message: `${label} en fazla ${LIMITS[field].max} karakter olabilir.` });
  }
}

/** Enum (izin verilen değer listesi) alanını doğrular. */
function validateEnum(body, field, allowed, { required }, errors) {
  const value = body[field];

  if (value === undefined || value === null || value === '') {
    if (required) {
      errors.push({ field, message: `${field} alanı zorunludur. Geçerli değerler: ${allowed.join(', ')}` });
    }
    return;
  }

  if (!allowed.includes(value)) {
    errors.push({
      field,
      message: `Geçersiz ${field} değeri: "${value}". Geçerli değerler: ${allowed.join(', ')}`,
    });
  }
}

function validateTask(req, res, next) {
  const body = req.body;

  // Gövde bir JSON nesnesi olmalı (dizi, string vb. kabul edilmez)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(
      new AppError('İstek gövdesi geçerli bir JSON nesnesi olmalıdır.', 400, [
        { field: 'body', message: 'Content-Type: application/json başlığıyla bir JSON nesnesi gönderin.' },
      ])
    );
  }

  const errors = [];

  // Zorunlu alanlar
  validateRequiredString(body, 'title', 'Başlık (title)', errors);
  validateRequiredString(body, 'description', 'Açıklama (description)', errors);
  validateEnum(body, 'priority', PRIORITIES, { required: true }, errors);
  validateRequiredString(body, 'assignee', 'Sorumlu (assignee)', errors);

  // Opsiyonel alanlar
  validateEnum(body, 'status', STATUSES, { required: false }, errors);
  validateEnum(body, 'stage', STAGES, { required: false }, errors);
  validateOptionalString(body, 'modelName', 'Model adı (modelName)', errors);
  validateOptionalString(body, 'dataset', 'Veri seti (dataset)', errors);

  if (errors.length > 0) {
    return next(new AppError('Doğrulama hatası: Gönderilen görev verisi geçersiz.', 400, errors));
  }

  next();
}

module.exports = validateTask;
