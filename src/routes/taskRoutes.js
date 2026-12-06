/**
 * src/routes/taskRoutes.js
 * /tasks altındaki tüm rotalar.
 *
 * ÖNEMLİ: /search ve /assignee/:name rotaları /:id rotasından ÖNCE tanımlanmalıdır.
 * Aksi halde Express "search" kelimesini bir görev ID'si sanarak /:id rotasına yönlendirir.
 */
const express = require('express');
const taskController = require('../controllers/taskController');
const validateTask = require('../middlewares/validateTaskMiddleware');

const router = express.Router();

// Özel rotalar (önce)
router.get('/search', taskController.searchTasks);
router.get('/assignee/:name', taskController.getTasksByAssignee);

// Koleksiyon rotaları
router
  .route('/')
  .get(taskController.getAllTasks)
  .post(validateTask, taskController.createTask);

// Tekil kaynak rotaları (en sonda)
router
  .route('/:id')
  .get(taskController.getTaskById)
  .put(validateTask, taskController.updateTask)
  .delete(taskController.deleteTask);

module.exports = router;
