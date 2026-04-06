const express = require('express');
const router = express.Router();
const {
  getRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
} = require('../controllers/financialRecordController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateFinancialRecord } = require('../utils/validation');

router.get('/', authenticate, getRecords);
router.get('/:id', authenticate, getRecord);
router.post('/', authenticate, authorize('Analyst', 'Admin'), validateFinancialRecord, createRecord);
router.put('/:id', authenticate, validateFinancialRecord, updateRecord);
router.delete('/:id', authenticate, deleteRecord);

module.exports = router;