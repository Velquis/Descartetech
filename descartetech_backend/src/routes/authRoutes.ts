
import { Router } from 'express';
import { register, login } from '../controllers/authController';
import { uploadProfilePhoto } from '../controllers/profileController';
import { uploadProfilePhoto as multerUpload } from '../config/upload/upload';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/register', register);
router.post('/login', login);

router.post(
  '/profile/photo',
  authMiddleware,
  multerUpload.single('photo'),
  uploadProfilePhoto
);

export default router;
