import { Router } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import {
  registerUser,
  findUserByEmail,
  verifyPassword,
  listUsers,
  setUserActive,
  setUserRole,
  decryptDisplayName,
} from '../services/userService.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email('Email i pavlefshëm.'),
  password: z.string().min(8, 'Fjalëkalimi duhet të ketë të paktën 8 karaktere.'),
  displayName: z.string().min(2).max(60),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const user = await registerUser(data);
    res.status(201).json({ message: 'Llogaria u krijua me sukses.', user });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors[0].message });
    }
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await findUserByEmail(data.email);
    if (!user || !(await verifyPassword(data.password, user.password_hash))) {
      return res.status(401).json({ error: 'Email ose fjalëkalim i gabuar.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Llogaria juaj është çaktivizuar.' });
    }
    const displayName = decryptDisplayName(user.display_name_encrypted);
    const token = jwt.sign(
      { id: user.id, role: user.role, displayName },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );
    res.json({ token, user: { id: user.id, displayName, role: user.role } });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors[0].message });
    }
    next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// Admin: listë përdoruesish
router.get('/users', authenticate, requireAdmin, async (_req, res, next) => {
  try {
    res.json({ users: await listUsers() });
  } catch (err) {
    next(err);
  }
});

// Admin: aktivizim/deaktivim i llogarisë
router.patch('/users/:id/status', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const isActive = z.boolean().parse(req.body?.isActive);
    const ok = await setUserActive(Number(req.params.id), isActive);
    if (!ok) return res.status(404).json({ error: 'Përdoruesi nuk u gjet.' });
    res.json({ message: isActive ? 'Llogaria u aktivizua.' : 'Llogaria u çaktivizua.' });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Vlerë e pavlefshme.' });
    next(err);
  }
});

// Admin: ndryshim i rolit
router.patch('/users/:id/role', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const role = z.enum(['user', 'admin']).parse(req.body?.role);
    const ok = await setUserRole(Number(req.params.id), role);
    if (!ok) return res.status(404).json({ error: 'Përdoruesi nuk u gjet.' });
    res.json({ message: `Roli u ndryshua në ${role}.` });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Rol i pavlefshëm.' });
    next(err);
  }
});

export default router;