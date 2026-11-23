import { Router } from 'express';
import { listPoints } from '../controllers/operationalController';

const router = Router();

router.get('/', listPoints);

export default router;
