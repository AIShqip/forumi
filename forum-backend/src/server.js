import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import forumRoutes from './routes/forum.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: true }));
app.use(express.json({ limit: '200kb' }));

app.use(
  '/api/auth',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 50, message: { error: 'Shumë kërkesa. Provoni më vonë.' } })
);
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 200 }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/forum', forumRoutes);

// Trajtimi i gabimeve
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: err.message || 'Gabim i brendshëm i shërbyesit.' });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Shërbyesi i forumit po dëgjon në portën ${port}`);
});