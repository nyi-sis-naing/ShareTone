import express from 'express';
import {
  register,
  login,
  getMe,
  getAllUsers,
  seedHousehold,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/seed', seedHousehold);
router.get('/seed', seedHousehold); // Allow one-click seeding directly from browser

export default router;
