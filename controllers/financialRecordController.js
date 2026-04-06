const { validationResult } = require('express-validator');
const FinancialRecord = require('../models/FinancialRecord');
const logger = require('../utils/logger');

// @desc    Get all financial records
// @route   GET /api/records
// @access  Private (Viewer+ can view, but filtered)
const getRecords = async (req, res) => {
  try {
    const { page = 1, limit = 10, category, type, startDate, endDate } = req.query;
    
    let query = { isDeleted: false };
    
    // Filter based on user role
    if (req.user.role === 'Viewer') {
      query.user = req.user._id;
    }
    
    // Additional filters
    if (category) query.category = category;
    if (type) query.type = type;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    const records = await FinancialRecord.find(query)
      .populate('user', 'name email')
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await FinancialRecord.countDocuments(query);
    
    res.json({
      records,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    logger.error('Get records failed', {
      request: logger.getRequestInfo(req),
      query: req.query,
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single financial record
// @route   GET /api/records/:id
// @access  Private
const getRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.findById(req.params.id).populate('user', 'name email');
    
    if (!record || record.isDeleted) {
      return res.status(404).json({ message: 'Record not found' });
    }
    
    // Check permissions
    if (req.user.role === 'Viewer' && record.user._id.toString() !== req.user._id.toString()) {
      logger.warn('Unauthorized record view attempt', {
        request: logger.getRequestInfo(req),
        recordId: req.params.id,
        owner: record.user._id,
      });
      return res.status(403).json({ message: 'Not authorized to view this record' });
    }
    
    res.json(record);
  } catch (error) {
    logger.error('Get record failed', {
      request: logger.getRequestInfo(req),
      recordId: req.params.id,
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create new financial record
// @route   POST /api/records
// @access  Private (Analyst+)
const createRecord = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const record = await FinancialRecord.create({
      ...req.body,
      user: req.user._id,
    });
    
    await record.populate('user', 'name email');
    res.status(201).json(record);
  } catch (error) {
    logger.error('Create record failed', {
      request: logger.getRequestInfo(req),
      bodyKeys: Object.keys(req.body || {}),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update financial record
// @route   PUT /api/records/:id
// @access  Private
const updateRecord = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const record = await FinancialRecord.findById(req.params.id);
    
    if (!record || record.isDeleted) {
      return res.status(404).json({ message: 'Record not found' });
    }
    
    // Check permissions
    if (req.user.role !== 'Admin' && record.user.toString() !== req.user._id.toString()) {
      logger.warn('Unauthorized record update attempt', {
        request: logger.getRequestInfo(req),
        recordId: req.params.id,
        owner: record.user,
      });
      return res.status(403).json({ message: 'Not authorized to update this record' });
    }
    
    const updatedRecord = await FinancialRecord.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('user', 'name email');
    
    res.json(updatedRecord);
  } catch (error) {
    logger.error('Update record failed', {
      request: logger.getRequestInfo(req),
      recordId: req.params.id,
      bodyKeys: Object.keys(req.body || {}),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete financial record (soft delete)
// @route   DELETE /api/records/:id
// @access  Private
const deleteRecord = async (req, res) => {
  try {
    const record = await FinancialRecord.findById(req.params.id);
    
    if (!record || record.isDeleted) {
      return res.status(404).json({ message: 'Record not found' });
    }
    
    // Check permissions
    if (req.user.role !== 'Admin' && record.user.toString() !== req.user._id.toString()) {
      logger.warn('Unauthorized record delete attempt', {
        request: logger.getRequestInfo(req),
        recordId: req.params.id,
        owner: record.user,
      });
      return res.status(403).json({ message: 'Not authorized to delete this record' });
    }
    
    record.isDeleted = true;
    await record.save();
    
    res.json({ message: 'Record deleted' });
  } catch (error) {
    logger.error('Delete record failed', {
      request: logger.getRequestInfo(req),
      recordId: req.params.id,
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
};