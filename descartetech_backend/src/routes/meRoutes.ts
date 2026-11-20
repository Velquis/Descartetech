import { Router } from 'express';
import { getMe, updateMe } from '../controllers/meController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.get('/', authMiddleware, getMe);
router.patch('/', authMiddleware, updateMe);

export default router;
