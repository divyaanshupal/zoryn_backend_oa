const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

// Middleware to authenticate user via JWT
const authenticate = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      logger.warn('Authentication failed: missing token', {
        request: logger.getRequestInfo(req),
      });
      return res.status(401).json({ message: 'Not authorized, no token' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.user = await User.findById(decoded.id).select('-password');
    
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }
    
    if (req.user.status !== 'active') {
      return res.status(401).json({ message: 'Account is inactive' });
    }
    
    next();
  } catch (error) {
    logger.error('Authentication middleware error', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

// Middleware to authorize based on roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized for this action' });
    }
    
    next();
  };
};

module.exports = { authenticate, authorize };