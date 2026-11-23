import { Router } from 'express';
import { deleteMe, getMe, updateMe } from '../controllers/meController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.get('/', authMiddleware, getMe);
router.patch('/', authMiddleware, updateMe);
router.delete('/', authMiddleware, deleteMe);

export default router;
