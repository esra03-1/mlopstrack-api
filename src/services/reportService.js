/**
 * src/services/reportService.js
 * Raporlama iş mantığı: tamamlanan / bekleyen görevler ve genel sistem özeti.
 */
const { readTasks } = require('../utils/fileStore');
const normalizeAssigneeName = require('../utils/normalizeAssigneeName');
const { STATUSES, PRIORITIES, STAGES } = require('../config/constants');

/** Verilen değer listesindeki her değer için 0 ile başlayan sayaç nesnesi üretir. */
function createCounter(keys) {
  return keys.reduce((acc, key) => ({ ...acc, [key]: 0 }), {});
}

/** Görevleri verilen alana göre sayar. */
function countBy(tasks, field, keys) {
  const counter = createCounter(keys);
  tasks.forEach((task) => {
    if (counter[task[field]] !== undefined) counter[task[field]] += 1;
  });
  return counter;
}

/** Belirli durumdaki görevleri döndürür (en yeni güncellenen en üstte). */
async function getTasksByStatus(status) {
  const tasks = await readTasks();
  return tasks
    .filter((task) => task.status === status)
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

async function getCompletedReport() {
  const tasks = await getTasksByStatus('completed');
  return { count: tasks.length, tasks };
}

async function getPendingReport() {
  const tasks = await getTasksByStatus('pending');
  return { count: tasks.length, tasks };
}

/** Genel sistem özeti: durum, öncelik, aşama dağılımları ve mühendis bazlı iş yükü. */
async function getSummaryReport() {
  const tasks = await readTasks();
  const totalTasks = tasks.length;

  const statusDistribution = countBy(tasks, 'status', STATUSES);
  const priorityDistribution = countBy(tasks, 'priority', PRIORITIES);
  const stageDistribution = countBy(tasks, 'stage', STAGES);

  // Mühendis bazlı iş yükü (isimler büyük/küçük harf duyarsız gruplanır)
  const workloadMap = new Map();
  tasks.forEach((task) => {
    const key = normalizeAssigneeName(task.assignee);
    if (!workloadMap.has(key)) {
      workloadMap.set(key, {
        assignee: task.assignee,
        totalTasks: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        highPriority: 0,
      });
    }
    const entry = workloadMap.get(key);
    entry.totalTasks += 1;
    if (task.status === 'pending') entry.pending += 1;
    if (task.status === 'in-progress') entry.inProgress += 1;
    if (task.status === 'completed') entry.completed += 1;
    if (task.priority === 'high') entry.highPriority += 1;
  });

  // En yoğun mühendis en üstte; eşitlikte açık (bitmemiş) görev sayısı belirleyici
  const assigneeWorkload = [...workloadMap.values()].sort(
    (a, b) => b.totalTasks - a.totalTasks || b.pending + b.inProgress - (a.pending + a.inProgress)
  );

  // Tamamlanma oranı (yüzde, 2 ondalık)
  const completionRate = totalTasks
    ? Math.round((statusDistribution.completed / totalTasks) * 10000) / 100
    : 0;

  return {
    totalTasks,
    completionRate,
    statusDistribution,
    priorityDistribution,
    stageDistribution,
    totalAssignees: assigneeWorkload.length,
    assigneeWorkload,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = {
  getCompletedReport,
  getPendingReport,
  getSummaryReport,
};
