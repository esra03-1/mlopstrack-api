/**
 * src/config/constants.js
 * Görev (Task) modeline ait sabit değerler.
 * Doğrulama, filtreleme ve raporlama katmanları bu tek kaynağı kullanır.
 */

// İzin verilen görev durumları
const STATUSES = ['pending', 'in-progress', 'completed'];

// İzin verilen öncelik seviyeleri
const PRIORITIES = ['low', 'medium', 'high'];

// ML yaşam döngüsü aşamaları
const STAGES = ['data-prep', 'training', 'evaluation', 'deployment'];

// Varsayılan değerler
const DEFAULT_STATUS = 'pending';
const DEFAULT_STAGE = 'training';

// GET /tasks?sort=... için izin verilen alanlar
const SORTABLE_FIELDS = ['createdAt', 'updatedAt', 'title', 'priority', 'status', 'stage', 'assignee'];
const DEFAULT_SORT = '-createdAt';

// Sayfalama varsayılanları
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

// Alan uzunluk sınırları
const LIMITS = {
  title: { min: 3, max: 150 },
  description: { min: 5, max: 2000 },
  assignee: { min: 2, max: 80 },
  modelName: { max: 100 },
  dataset: { max: 100 },
};

module.exports = {
  STATUSES,
  PRIORITIES,
  STAGES,
  DEFAULT_STATUS,
  DEFAULT_STAGE,
  SORTABLE_FIELDS,
  DEFAULT_SORT,
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
  LIMITS,
};
