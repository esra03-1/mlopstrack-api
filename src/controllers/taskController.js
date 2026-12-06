/**
 * src/controllers/taskController.js
 * HTTP isteklerini karşılar, servis katmanını çağırır ve standart yanıt döndürür.
 * İş mantığı burada değil, taskService içindedir.
 */
const taskService = require('../services/taskService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// POST /tasks
const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.body);
  sendSuccess(res, 201, 'Görev başarıyla oluşturuldu.', task);
});

// GET /tasks?status=&priority=&stage=&page=&limit=&sort=
const getAllTasks = asyncHandler(async (req, res) => {
  const { tasks, pagination, filters } = await taskService.getAllTasks(req.query);
  const message = tasks.length
    ? `${pagination.total} görevden ${tasks.length} tanesi listelendi.`
    : 'Kriterlere uygun görev bulunamadı.';
  sendSuccess(res, 200, message, tasks, { count: tasks.length, pagination, filters });
});

// GET /tasks/search?keyword=
const searchTasks = asyncHandler(async (req, res) => {
  const keyword = req.query.keyword;
  const tasks = await taskService.searchTasks(keyword);
  const message = tasks.length
    ? `"${String(keyword).trim()}" araması için ${tasks.length} görev bulundu.`
    : `"${String(keyword).trim()}" araması için sonuç bulunamadı.`;
  sendSuccess(res, 200, message, tasks, { keyword: String(keyword).trim(), count: tasks.length });
});

// GET /tasks/assignee/:name
const getTasksByAssignee = asyncHandler(async (req, res) => {
  const { name } = req.params;
  const tasks = await taskService.getTasksByAssignee(name);
  const message = tasks.length
    ? `${name} adlı mühendise atanmış ${tasks.length} görev bulundu.`
    : `${name} adlı mühendise atanmış görev bulunamadı.`;
  sendSuccess(res, 200, message, tasks, { assignee: name, count: tasks.length });
});

// GET /tasks/:id
const getTaskById = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id);
  sendSuccess(res, 200, 'Görev detayı getirildi.', task);
});

// PUT /tasks/:id
const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.params.id, req.body);
  sendSuccess(res, 200, 'Görev başarıyla güncellendi.', task);
});

// DELETE /tasks/:id
const deleteTask = asyncHandler(async (req, res) => {
  const task = await taskService.deleteTask(req.params.id);
  sendSuccess(res, 200, 'Görev başarıyla silindi.', task);
});

module.exports = {
  createTask,
  getAllTasks,
  searchTasks,
  getTasksByAssignee,
  getTaskById,
  updateTask,
  deleteTask,
};
