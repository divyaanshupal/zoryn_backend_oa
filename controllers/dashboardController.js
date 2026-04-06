const FinancialRecord = require('../models/FinancialRecord');
const logger = require('../utils/logger');

// @desc    Get dashboard summary
// @route   GET /api/dashboard/summary
// @access  Private
const getSummary = async (req, res) => {
  try {
    let matchQuery = { isDeleted: false };
    
    // Filter based on user role
    if (req.user.role === 'Viewer') {
      matchQuery.user = req.user._id;
    }
    
    const summary = await FinancialRecord.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: {
              $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0]
            }
          },
          totalExpense: {
            $sum: {
              $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0]
            }
          },
          count: { $sum: 1 }
        }
      }
    ]);
    
    const result = summary[0] || { totalIncome: 0, totalExpense: 0, count: 0 };
    result.netBalance = result.totalIncome - result.totalExpense;
    
    res.json(result);
  } catch (error) {
    logger.error('Dashboard summary failed', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get category wise totals
// @route   GET /api/dashboard/categories
// @access  Private
const getCategoryTotals = async (req, res) => {
  try {
    let matchQuery = { isDeleted: false };
    
    if (req.user.role === 'Viewer') {
      matchQuery.user = req.user._id;
    }
    
    const categories = await FinancialRecord.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]);
    
    res.json(categories);
  } catch (error) {
    logger.error('Dashboard category totals failed', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get recent activity
// @route   GET /api/dashboard/recent
// @access  Private
const getRecentActivity = async (req, res) => {
  try {
    let query = { isDeleted: false };
    
    if (req.user.role === 'Viewer') {
      query.user = req.user._id;
    }
    
    const records = await FinancialRecord.find(query)
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json(records);
  } catch (error) {
    logger.error('Dashboard recent activity failed', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get monthly trends
// @route   GET /api/dashboard/trends
// @access  Private
const getMonthlyTrends = async (req, res) => {
  try {
    let matchQuery = { isDeleted: false };
    
    if (req.user.role === 'Viewer') {
      matchQuery.user = req.user._id;
    }
    
    const trends = await FinancialRecord.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': -1, '_id.month': -1 }
      },
      { $limit: 12 } // Last 12 months
    ]);
    
    res.json(trends);
  } catch (error) {
    logger.error('Dashboard monthly trends failed', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getSummary,
  getCategoryTotals,
  getRecentActivity,
  getMonthlyTrends,
};