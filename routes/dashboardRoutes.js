const express = require('express');
const router = express.Router();
const {
  getSummary,
  getCategoryTotals,
  getRecentActivity,
  getMonthlyTrends,
} = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

router.get('/summary', authenticate, getSummary);
router.get('/categories', authenticate, getCategoryTotals);
router.get('/recent', authenticate, getRecentActivity);
router.get('/trends', authenticate, getMonthlyTrends);

module.exports = router;