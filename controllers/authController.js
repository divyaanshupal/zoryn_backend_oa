const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const logger = require('../utils/logger');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public (for now, but in production should be restricted)
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.warn('Register validation failed', {
      request: logger.getRequestInfo(req),
      errors: errors.array().map((err) => err.msg),
    });
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password, role } = req.body;

  try {
    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      logger.warn('Register failed: user already exists', {
        request: logger.getRequestInfo(req),
        email,
      });
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'Viewer', // Default to Viewer
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      token: generateToken(user._id),
    });
    logger.info('User registered successfully', {
      request: logger.getRequestInfo(req),
      userId: user._id,
      email: user.email,
    });
  } catch (error) {
    logger.error('Register handler error', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.warn('Login validation failed', {
      request: logger.getRequestInfo(req),
      errors: errors.array().map((err) => err.msg),
    });
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.comparePassword(password))) {
      if (user.status !== 'active') {
        logger.warn('Login failed: inactive account', {
          request: logger.getRequestInfo(req),
          userId: user._id,
          email,
        });
        return res.status(401).json({ message: 'Account is inactive' });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        token: generateToken(user._id),
      });
    } else {
      logger.warn('Login failed: invalid credentials', {
        request: logger.getRequestInfo(req),
        email,
      });
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    logger.error('Login handler error', {
      request: logger.getRequestInfo(req),
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    logger.error('Get profile failed', {
      request: logger.getRequestInfo(req),
      userId: req.user ? req.user._id : null,
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  getProfile,
};