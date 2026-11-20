import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware';
import {
  completeCollection,
  confirmDisposal,
  createCollection,
  createDisposal,
  createPickupAlert,
  getPartnerPoint,
  getWallet,
  listPickupAlerts,
  listPoints,
  redeemCoupon,
  updatePartnerPoint,
  validateDisposal,
} from '../controllers/operationalController';

const router = Router();

router.get('/pontos', listPoints);
router.get('/partner/point', authMiddleware, getPartnerPoint);
router.put('/partner/point', authMiddleware, updatePartnerPoint);
router.post('/disposals', authMiddleware, createDisposal);
router.post('/disposals/confirm', authMiddleware, confirmDisposal);
router.post('/disposals/validate', authMiddleware, validateDisposal);
router.get('/wallet', authMiddleware, getWallet);
router.post('/coupons/:id/redeem', authMiddleware, redeemCoupon);
router.post('/partner/pickups', authMiddleware, createPickupAlert);
router.get('/pickups', authMiddleware, listPickupAlerts);
router.post('/collections', authMiddleware, createCollection);
router.post('/collections/:pointId/complete', authMiddleware, completeCollection);

export default router;
