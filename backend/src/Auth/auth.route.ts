import express from 'express';
import { registerOrganizationController, loginOrganizationController } from './auth.controller.js';

const router = express.Router();

router.post('/register', registerOrganizationController);
router.post('/login', loginOrganizationController);

export default router;