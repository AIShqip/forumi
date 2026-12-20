import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Autentifikimi është i nevojshëm.' });
  }
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role, displayName: payload.displayName };
    next();
  } catch {
    return res.status(401).json({ error: ' Sesioni ka skaduar. Hyni sërish.' });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Veprimi kërkon rol administrator.' });
  }
  next();
}