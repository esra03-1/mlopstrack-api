/**
 * src/services/taskService.js
 * Görevlerle ilgili tüm iş mantığı bu katmandadır.
 * Controller'lar HTTP ile, servisler ise veri ve kurallarla ilgilenir.
 */
const { randomUUID } = require('crypto');
const { readTasks, modifyTasks } = require('../utils/fileStore');
const AppError = require('../utils/AppError');
const normalizeAssigneeName = require('../utils/normalizeAssigneeName');
const {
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
} = require('../config/constants');

// Enum alanlarının mantıksal sıralaması (alfabetik değil, anlamlı sıra)
const ENUM_ORDER = {
  priority: { low: 1, medium: 2, high: 3 },
  status: { pending: 1, 'in-progress': 2, completed: 3 },
  stage: { 'data-prep': 1, training: 2, evaluation: 3, deployment: 4 },
};

/* ----------------------------- Yardımcılar ----------------------------- */

/** Büyük/küçük harf duyarsız karşılaştırma için metni normalize eder. */
const normalize = (value) => String(value ?? '').trim().toLowerCase();

/** Opsiyonel metin alanını temizler; boşsa null döndürür. */
const cleanOptional = (value) => {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed.length ? trimmed : null;
};

/** Pozitif tam sayı query parametresini ayrıştırır. */
function parsePositiveInt(raw, field, defaultValue, errors) {
  if (raw === undefined || raw === '') return defaultValue;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    errors.push({ field, message: `${field} pozitif bir tam sayı olmalıdır.` });
    return defaultValue;
  }
  return value;
}

/** Sıralama için iki görevi verilen alana göre karşılaştırır. */
function compareByField(a, b, field) {
  if (ENUM_ORDER[field]) {
    return (ENUM_ORDER[field][a[field]] || 0) - (ENUM_ORDER[field][b[field]] || 0);
  }
  if (field === 'createdAt' || field === 'updatedAt') {
    return new Date(a[field]).getTime() - new Date(b[field]).getTime();
  }
  return String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'tr', { sensitivity: 'base' });
}

/** Görev bulunamadığında fırlatılacak standart 404 hatası. */
const notFound = (id) =>
  new AppError(`Görev bulunamadı: "${id}" ID'sine sahip bir görev yok.`, 404, [
    { field: 'id', message: 'Geçerli bir görev ID\'si gönderin.' },
  ]);

/* ------------------------------ Servisler ------------------------------ */

/**
 * Görevleri filtreleme, sıralama ve sayfalama ile listeler.
 * Desteklenen query parametreleri: status, priority, stage, page, limit, sort
 */
async function getAllTasks(query = {}) {
  const errors = [];
  const status = query.status !== undefined ? String(query.status) : undefined;
  const priority = query.priority !== undefined ? String(query.priority) : undefined;
  const stage = query.stage !== undefined ? String(query.stage) : undefined;
  const sort = query.sort !== undefined && query.sort !== '' ? String(query.sort) : DEFAULT_SORT;

  // Filtre değerlerini doğrula
  if (status !== undefined && !STATUSES.includes(status)) {
    errors.push({ field: 'status', message: `Geçersiz status filtresi. Geçerli değerler: ${STATUSES.join(', ')}` });
  }
  if (priority !== undefined && !PRIORITIES.includes(priority)) {
    errors.push({ field: 'priority', message: `Geçersiz priority filtresi. Geçerli değerler: ${PRIORITIES.join(', ')}` });
  }
  if (stage !== undefined && !STAGES.includes(stage)) {
    errors.push({ field: 'stage', message: `Geçersiz stage filtresi. Geçerli değerler: ${STAGES.join(', ')}` });
  }

  // Sayfalama değerlerini doğrula
  const page = parsePositiveInt(query.page, 'page', DEFAULT_PAGE, errors);
  const limit = parsePositiveInt(query.limit, 'limit', DEFAULT_LIMIT, errors);
  if (limit > MAX_LIMIT) {
    errors.push({ field: 'limit', message: `limit en fazla ${MAX_LIMIT} olabilir.` });
  }

  // Sıralama değerini doğrula: "createdAt" (artan) veya "-createdAt" (azalan)
  const sortDirection = sort.startsWith('-') ? -1 : 1;
  const sortField = sort.replace(/^[-+]/, '');
  if (!SORTABLE_FIELDS.includes(sortField)) {
    errors.push({ field: 'sort', message: `Geçersiz sort alanı. Geçerli alanlar: ${SORTABLE_FIELDS.join(', ')} (azalan için başına "-" ekleyin)` });
  }

  if (errors.length > 0) {
    throw new AppError('Geçersiz sorgu parametreleri.', 400, errors);
  }

  let tasks = await readTasks();

  // Filtreleme (parametreler birlikte kullanılabilir -> VE mantığı)
  if (status) tasks = tasks.filter((t) => t.status === status);
  if (priority) tasks = tasks.filter((t) => t.priority === priority);
  if (stage) tasks = tasks.filter((t) => t.stage === stage);

  // Sıralama (Array.prototype.sort kararlıdır; eşit kayıtlar sırasını korur)
  tasks.sort((a, b) => compareByField(a, b, sortField) * sortDirection);

  // Sayfalama
  const total = tasks.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const paginated = tasks.slice(start, start + limit);

  return {
    tasks: paginated,
    pagination: { total, page, limit, totalPages },
    filters: { status: status || null, priority: priority || null, stage: stage || null, sort },
  };
}

/** title, description, modelName ve dataset alanlarında büyük/küçük harf duyarsız arama. */
async function searchTasks(keyword) {
  const term = normalize(keyword);
  if (!term) {
    throw new AppError('Arama için keyword parametresi zorunludur.', 400, [
      { field: 'keyword', message: 'Örnek kullanım: /tasks/search?keyword=yolo' },
    ]);
  }

  const tasks = await readTasks();
  const searchableFields = ['title', 'description', 'modelName', 'dataset'];

  return tasks.filter((task) => searchableFields.some((field) => normalize(task[field]).includes(term)));
}

/** Belirli bir mühendise atanmış görevleri döndürür (büyük/küçük harf duyarsız). */
async function getTasksByAssignee(name) {
  const target = normalizeAssigneeName(name);
  if (!target) {
    throw new AppError('Mühendis adı (name) boş olamaz.', 400, [{ field: 'name', message: 'Geçerli bir isim gönderin.' }]);
  }
  const tasks = await readTasks();
  return tasks.filter((task) => normalizeAssigneeName(task.assignee) === target);
}

/** ID'ye göre tekil görev döndürür. */
async function getTaskById(id) {
  const tasks = await readTasks();
  const task = tasks.find((t) => t.id === id);
  if (!task) throw notFound(id);
  return task;
}

/** Yeni görev oluşturur. (Gövde validateTaskMiddleware tarafından doğrulanmıştır.) */
async function createTask(payload) {
  const now = new Date().toISOString();

  // Yalnızca modelde tanımlı alanlar alınır (whitelist); id/createdAt gibi alanlar istemciden kabul edilmez
  const newTask = {
    id: randomUUID(),
    title: payload.title.trim(),
    description: payload.description.trim(),
    status: payload.status || DEFAULT_STATUS,
    priority: payload.priority,
    assignee: payload.assignee.trim(),
    stage: payload.stage || DEFAULT_STAGE,
    modelName: cleanOptional(payload.modelName),
    dataset: cleanOptional(payload.dataset),
    createdAt: now,
    updatedAt: now,
  };

  await modifyTasks((tasks) => {
    tasks.push(newTask);
  });

  return newTask;
}

/**
 * Mevcut görevi günceller.
 * Zorunlu alanlar (title, description, priority, assignee) her istekte gönderilmelidir.
 * Opsiyonel alanlar (status, stage, modelName, dataset) gönderilmezse mevcut değer korunur.
 */
async function updateTask(id, payload) {
  return modifyTasks((tasks) => {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) throw notFound(id);

    const existing = tasks[index];
    const has = (field) => Object.prototype.hasOwnProperty.call(payload, field);

    const updated = {
      ...existing,
      title: payload.title.trim(),
      description: payload.description.trim(),
      priority: payload.priority,
      assignee: payload.assignee.trim(),
      status: payload.status || existing.status,
      stage: payload.stage || existing.stage,
      modelName: has('modelName') ? cleanOptional(payload.modelName) : existing.modelName,
      dataset: has('dataset') ? cleanOptional(payload.dataset) : existing.dataset,
      id: existing.id, // ID ve oluşturulma tarihi asla değiştirilemez
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    tasks[index] = updated;
    return updated;
  });
}

/** Görevi siler ve silinen görevi döndürür. */
async function deleteTask(id) {
  return modifyTasks((tasks) => {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) throw notFound(id);
    const [deleted] = tasks.splice(index, 1);
    return deleted;
  });
}

module.exports = {
  getAllTasks,
  searchTasks,
  getTasksByAssignee,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
