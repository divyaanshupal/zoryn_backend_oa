const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getProfile,
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const {
  validateUserRegistration,
  validateUserLogin,
} = require('../utils/validation');

router.post('/register', validateUserRegistration, register);
router.post('/login', validateUserLogin, login);
router.get('/profile', authenticate, getProfile);

module.exports = router;