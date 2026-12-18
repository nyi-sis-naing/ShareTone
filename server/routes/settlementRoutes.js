import express from 'express';
import {
  createSettlement,
  getSettlements,
  updateSettlement,
  deleteSettlement,
} from '../controllers/settlementController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // All settlement routes require auth

router.route('/')
  .get(getSettlements)
  .post(createSettlement);

router.route('/:id')
  .put(updateSettlement)
  .delete(deleteSettlement);

export default router;
