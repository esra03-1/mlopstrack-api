/**
 * src/controllers/reportController.js
 * Raporlama endpoint'lerinin HTTP katmanı.
 */
const reportService = require('../services/reportService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /reports/completed
const getCompletedReport = asyncHandler(async (req, res) => {
  const report = await reportService.getCompletedReport();
  sendSuccess(res, 200, `Tamamlanan görev sayısı: ${report.count}`, report);
});

// GET /reports/pending
const getPendingReport = asyncHandler(async (req, res) => {
  const report = await reportService.getPendingReport();
  sendSuccess(res, 200, `Bekleyen görev sayısı: ${report.count}`, report);
});

// GET /reports/summary
const getSummaryReport = asyncHandler(async (req, res) => {
  const summary = await reportService.getSummaryReport();
  sendSuccess(res, 200, 'Genel sistem özeti oluşturuldu.', summary);
});

module.exports = {
  getCompletedReport,
  getPendingReport,
  getSummaryReport,
};
