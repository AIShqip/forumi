import { Router } from 'express';
import { z } from 'zod';
import {
  listCategories,
  listTopics,
  getTopic,
  createTopic,
  createReply,
  voteTopic,
  setTopicFlags,
  deleteTopic,
  createCategoryRequest,
  listCategoryRequests,
  reviewCategoryRequest,
  updateCategory,
  deleteCategory,
} from '../services/forumService.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/categories', async (_req, res, next) => {
  try {
    res.json({ categories: await listCategories() });
  } catch (err) {
    next(err);
  }
});

router.get('/topics', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const category = req.query.category || null;
    res.json({ topics: await listTopics(category, { page, limit }) });
  } catch (err) {
    next(err);
  }
});

router.get('/topics/:id', async (req, res, next) => {
  try {
    const topic = await getTopic(Number(req.params.id));
    if (!topic) return res.status(404).json({ error: 'Tema nuk u gjet.' });
    res.json({ topic });
  } catch (err) {
    next(err);
  }
});

const topicSchema = z.object({
  category: z.string().min(1),
  title: z.string().min(5).max(200),
  body: z.string().min(10).max(20000),
});

router.post('/topics', authenticate, async (req, res, next) => {
  try {
    const data = topicSchema.parse(req.body);
    const topic = await createTopic({
      categoryId: data.category,
      authorId: req.user.id,
      title: data.title,
      body: data.body,
    });
    res.status(201).json({ message: 'Tema u krijua.', topic });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
});

const replySchema = z.object({
  body: z.string().min(2).max(20000),
});

router.post('/topics/:id/replies', authenticate, async (req, res, next) => {
  try {
    const data = replySchema.parse(req.body);
    const reply = await createReply({
      topicId: Number(req.params.id),
      authorId: req.user.id,
      body: data.body,
    });
    res.status(201).json({ message: 'Përgjigja u shtua.', reply });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
});

router.post('/topics/:id/vote', authenticate, async (req, res, next) => {
  try {
    const result = await voteTopic({ topicId: Number(req.params.id), userId: req.user.id });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Admin: fiksim/bllokim i temës
router.patch('/topics/:id/flags', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const flags = z
      .object({ isPinned: z.boolean().optional(), isLocked: z.boolean().optional() })
      .parse(req.body);
    const ok = await setTopicFlags(Number(req.params.id), flags, req.user);
    if (!ok) return res.status(404).json({ error: 'Tema nuk u gjet.' });
    res.json({ message: 'Tema u përditësua.' });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Të dhëna të pavlefshme.' });
    next(err);
  }
});

// Admin: fshirje teme
router.delete('/topics/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const ok = await deleteTopic(Number(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Tema nuk u gjet.' });
    res.json({ message: 'Tema u fshi.' });
  } catch (err) {
    next(err);
  }
});

// --- Kërkesa për kategori të reja ---

const categoryRequestSchema = z.object({
  nameSq: z.string().min(3).max(120),
  description: z.string().max(300).optional(),
});

// Çdo përdorues i autentifikuar mund të kërkojë kategori të re
router.post('/category-requests', authenticate, async (req, res, next) => {
  try {
    const data = categoryRequestSchema.parse(req.body);
    const request = await createCategoryRequest({ userId: req.user.id, ...data });
    res.status(201).json({
      message: 'Kërkesa juaj u dërgua. Ajo do të shqyrtohet nga administratori.',
      request,
    });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
});

// Admin: lista e kërkesave (status opsional: pending/approved/rejected)
router.get('/category-requests', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const status = req.query.status || null;
    res.json({ requests: await listCategoryRequests(status) });
  } catch (err) {
    next(err);
  }
});

// Admin: miratim/refuzim i kërkesës
router.patch('/category-requests/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { approve } = z.object({ approve: z.boolean() }).parse(req.body);
    const result = await reviewCategoryRequest(Number(req.params.id), {
      approve,
      reviewerId: req.user.id,
    });
    if (!result) return res.status(404).json({ error: 'Kërkesa nuk u gjet ose është shqyrtuar tashmë.' });
    res.json({
      message: approve ? 'Kategoria u miratua dhe u bë publike.' : 'Kërkesa u refuzua.',
      request: result,
    });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Të dhëna të pavlefshme.' });
    next(err);
  }
});

// Admin: përditësim i kategorisë ekzistuese
router.patch('/categories/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = z
      .object({ nameSq: z.string().min(3).max(120).optional(), description: z.string().max(300).optional() })
      .parse(req.body);
    const ok = await updateCategory(Number(req.params.id), data);
    if (!ok) return res.status(404).json({ error: 'Kategoria nuk u gjet.' });
    res.json({ message: 'Kategoria u përditësua.' });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: 'Të dhëna të pavlefshme.' });
    next(err);
  }
});

// Admin: fshirje kategorie (vetëm pa tema)
router.delete('/categories/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const ok = await deleteCategory(Number(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Kategoria nuk u gjet.' });
    res.json({ message: 'Kategoria u fshi.' });
  } catch (err) {
    next(err);
  }
});

export default router;