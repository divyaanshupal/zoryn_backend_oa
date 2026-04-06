const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');
const { validateUserUpdate } = require('../utils/validation');

router.get('/', authenticate, authorize('Admin'), getUsers);
router.get('/:id', authenticate, authorize('Admin'), getUser);
router.put('/:id', authenticate, authorize('Admin'), validateUserUpdate, updateUser);
router.delete('/:id', authenticate, authorize('Admin'), deleteUser);

module.exports = router;