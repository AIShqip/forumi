import { query } from '../db/pool.js';
import { encrypt, decrypt } from '../utils/encryption.js';

export async function listCategories() {
  const result = await query(
    `SELECT c.id, c.slug, c.name_sq, c.description,
            COUNT(t.id) AS topic_count
     FROM categories c
     LEFT JOIN topics t ON t.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id`
  );
  return result.rows;
}

export async function listTopics(categorySlug, { page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const params = [];
  let where = '';
  if (categorySlug) {
    params.push(categorySlug);
    where = 'WHERE c.slug = $1';
  }

  const result = await query(
    `SELECT t.id, t.title_encrypted, t.body_encrypted, t.is_pinned, t.is_locked,
            t.created_at, t.updated_at,
            u.display_name_encrypted AS author_name,
            c.slug AS category_slug, c.name_sq AS category_name,
            (SELECT COUNT(*) FROM replies r WHERE r.topic_id = t.id) AS reply_count,
            (SELECT COUNT(*) FROM votes v WHERE v.topic_id = t.id) AS vote_count
     FROM topics t
     JOIN users u ON u.id = t.author_id
     JOIN categories c ON c.id = t.category_id
     ${where}
     ORDER BY t.is_pinned DESC, t.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return result.rows.map((row) => ({
    id: row.id,
    title: decrypt(row.title_encrypted),
    body: decrypt(row.body_encrypted),
    isPinned: row.is_pinned,
    isLocked: row.is_locked,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorName: decrypt(row.author_name),
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    replyCount: Number(row.reply_count),
    voteCount: Number(row.vote_count),
  }));
}

export async function getTopic(topicId) {
  const result = await query(
    `SELECT t.id, t.title_encrypted, t.body_encrypted, t.is_pinned, t.is_locked,
            t.created_at, t.author_id,
            u.display_name_encrypted AS author_name,
            c.slug AS category_slug, c.name_sq AS category_name
     FROM topics t
     JOIN users u ON u.id = t.author_id
     JOIN categories c ON c.id = t.category_id
     WHERE t.id = $1`,
    [topicId]
  );
  const row = result.rows[0];
  if (!row) return null;

  const repliesRes = await query(
    `SELECT r.id, r.body_encrypted, r.created_at, r.author_id,
            u.display_name_encrypted AS author_name
     FROM replies r JOIN users u ON u.id = r.author_id
     WHERE r.topic_id = $1
     ORDER BY r.created_at ASC`,
    [topicId]
  );

  return {
    id: row.id,
    title: decrypt(row.title_encrypted),
    body: decrypt(row.body_encrypted),
    isPinned: row.is_pinned,
    isLocked: row.is_locked,
    createdAt: row.created_at,
    authorId: row.author_id,
    authorName: decrypt(row.author_name),
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    replies: repliesRes.rows.map((r) => ({
      id: r.id,
      body: decrypt(r.body_encrypted),
      createdAt: r.created_at,
      authorId: r.author_id,
      authorName: decrypt(r.author_name),
    })),
  };
}

export async function createTopic({ categoryId, authorId, title, body }) {
  const catRes = await query('SELECT id FROM categories WHERE slug = $1', [categoryId]);
  if (!catRes.rows[0]) {
    const err = new Error('Kategoria nuk ekziston.');
    err.status = 404;
    throw err;
  }
  const result = await query(
    `INSERT INTO topics (category_id, author_id, title_encrypted, body_encrypted)
     VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
    [catRes.rows[0].id, authorId, encrypt(title), encrypt(body)]
  );
  return { id: result.rows[0].id, createdAt: result.rows[0].created_at };
}

export async function createReply({ topicId, authorId, body }) {
  const topicRes = await query('SELECT is_locked FROM topics WHERE id = $1', [topicId]);
  if (!topicRes.rows[0]) {
    const err = new Error('Tema nuk ekziston.');
    err.status = 404;
    throw err;
  }
  if (topicRes.rows[0].is_locked) {
    const err = new Error('Tema është e mbyllur për përgjigje.');
    err.status = 403;
    throw err;
  }
  const result = await query(
    'INSERT INTO replies (topic_id, author_id, body_encrypted) VALUES ($1, $2, $3) RETURNING id, created_at',
    [topicId, authorId, encrypt(body)]
  );
  return { id: result.rows[0].id, createdAt: result.rows[0].created_at };
}

export async function voteTopic({ topicId, userId }) {
  const existing = await query('SELECT id FROM votes WHERE topic_id = $1 AND user_id = $2', [topicId, userId]);
  if (existing.rows[0]) {
    await query('DELETE FROM votes WHERE id = $1', [existing.rows[0].id]);
    return { voted: false };
  }
  await query('INSERT INTO votes (topic_id, user_id) VALUES ($1, $2)', [topicId, userId]);
  return { voted: true };
}

export async function setTopicFlags(topicId, { isPinned, isLocked }, requester) {
  const updates = [];
  const params = [];
  if (isPinned !== undefined) {
    params.push(isPinned);
    updates.push(`is_pinned = $${params.length}`);
  }
  if (isLocked !== undefined) {
    params.push(isLocked);
    updates.push(`is_locked = $${params.length}`);
  }
  if (updates.length === 0) return false;
  params.push(topicId);
  const result = await query(
    `UPDATE topics SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${params.length} RETURNING id`,
    params
  );
  return result.rowCount > 0;
}

export async function deleteTopic(topicId) {
  const result = await query('DELETE FROM topics WHERE id = $1 RETURNING id', [topicId]);
  return result.rowCount > 0;
}

// --- Kërkesa për kategori (kërkojnë miratim nga admin-i) ---

export async function createCategoryRequest({ userId, nameSq, description }) {
  const slug = nameSq
    .toLowerCase()
    .trim()
    .replace(/ë/g, 'e')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) {
    const err = new Error('Emri i kategorisë nuk është i vlefshëm.');
    err.status = 400;
    throw err;
  }

  const dupSlug = await query('SELECT id FROM categories WHERE slug = $1', [slug]);
  if (dupSlug.rows[0]) {
    const err = new Error('Një kategori me këtë emër ekziston tashmë.');
    err.status = 409;
    throw err;
  }
  const dupReq = await query(
    "SELECT id FROM category_requests WHERE slug = $1 AND status = 'pending'",
    [slug]
  );
  if (dupReq.rows[0]) {
    const err = new Error('Një kërkesë e njëjtë është në pritje miratimi.');
    err.status = 409;
    throw err;
  }

  const result = await query(
    `INSERT INTO category_requests (user_id, slug, name_sq, description)
     VALUES ($1, $2, $3, $4) RETURNING id, created_at`,
    [userId, slug, encrypt(nameSq.trim()), description?.trim() ? encrypt(description.trim()) : null]
  );
  return { id: result.rows[0].id, slug, nameSq: nameSq.trim(), createdAt: result.rows[0].created_at };
}

export async function listCategoryRequests(status = null) {
  const params = [];
  let where = '';
  if (status) {
    params.push(status);
    where = 'WHERE cr.status = $1';
  }
  const result = await query(
    `SELECT cr.id, cr.slug, cr.name_sq, cr.description, cr.status, cr.created_at, cr.reviewed_at,
            u.display_name_encrypted AS requested_by,
            rv.display_name_encrypted AS reviewed_by_name
     FROM category_requests cr
     JOIN users u ON u.id = cr.user_id
     LEFT JOIN users rv ON rv.id = cr.reviewed_by
     ${where}
     ORDER BY cr.created_at DESC`,
    params
  );
  return result.rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    nameSq: decrypt(row.name_sq),
    description: row.description ? decrypt(row.description) : null,
    status: row.status,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
    requestedBy: decrypt(row.requested_by),
    reviewedByName: row.reviewed_by_name ? decrypt(row.reviewed_by_name) : null,
  }));
}

export async function reviewCategoryRequest(requestId, { approve, reviewerId }) {
  const result = await query(
    `UPDATE category_requests
     SET status = $1, reviewed_by = $2, reviewed_at = NOW()
     WHERE id = $3 AND status = 'pending'
     RETURNING id, slug, name_sq, description`,
    [approve ? 'approved' : 'rejected', reviewerId, requestId]
  );
  const row = result.rows[0];
  if (!row) return null;

  if (approve) {
    await query(
      'INSERT INTO categories (slug, name_sq, description) VALUES ($1, $2, $3) ON CONFLICT (slug) DO NOTHING',
      [row.slug, decrypt(row.name_sq), row.description ? decrypt(row.description) : null]
    );
  }
  return { id: row.id, status: approve ? 'approved' : 'rejected' };
}

// --- Menaxhimi i kategorive nga admin-i ---

export async function updateCategory(categoryId, { nameSq, description }) {
  const updates = [];
  const params = [];
  if (nameSq !== undefined) {
    params.push(nameSq.trim());
    updates.push(`name_sq = $${params.length}`);
  }
  if (description !== undefined) {
    params.push(description?.trim() || null);
    updates.push(`description = $${params.length}`);
  }
  if (updates.length === 0) return false;
  params.push(categoryId);
  const result = await query(
    `UPDATE categories SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING id`,
    params
  );
  return result.rowCount > 0;
}

export async function deleteCategory(categoryId) {
  const topicsRes = await query('SELECT COUNT(*) AS cnt FROM topics WHERE category_id = $1', [categoryId]);
  if (Number(topicsRes.rows[0].cnt) > 0) {
    const err = new Error('Kjo kategori ka tema dhe nuk mund të fshihet.');
    err.status = 409;
    throw err;
  }
  const result = await query('DELETE FROM categories WHERE id = $1 RETURNING id', [categoryId]);
  return result.rowCount > 0;
}