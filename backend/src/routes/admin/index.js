const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const config = require('../../config/env');
const { query } = require('../../config/database');
const { generateSlug } = require('../../utils/slug');
const { hashPassword, verifyPassword } = require('../../utils/password');

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function signAdminToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', config.adminSecret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', config.adminSecret).update(data).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const decoded = verifyAdminToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: { message: 'Admin authentication required' }
    });
  }
  req.admin = decoded;
  next();
}

// 0. Admin Login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: { message: 'Email and password are required' } });
    }

    const result = await query('SELECT * FROM admins WHERE email = $1', [email.trim().toLowerCase()]);
    if (result.rows.length === 0 || !verifyPassword(password, result.rows[0].password_hash)) {
      return res.status(401).json({ success: false, error: { message: 'Invalid email or password' } });
    }

    const admin = result.rows[0];
    if (!admin.password_hash.startsWith('scrypt$')) {
      await query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hashPassword(password), admin.id]);
    }
    const token = signAdminToken({ id: admin.id, email: admin.email, role: admin.role });
    res.json({
      success: true,
      data: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        token
      }
    });
  } catch (err) {
    next(err);
  }
});

// Protect all admin endpoints below
router.use(requireAdminAuth);

// 0.1 Change Admin Password
router.put('/password', async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: { message: 'Current password and new password are required' }
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: { message: 'New password must be at least 6 characters long' }
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        error: { message: 'New password must be different from your current password' }
      });
    }

    const result = await query('SELECT id, password_hash FROM admins WHERE id = $1', [req.admin.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Admin account not found' } });
    }

    if (!verifyPassword(currentPassword, result.rows[0].password_hash)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Current password is incorrect' }
      });
    }

    await query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hashPassword(newPassword), req.admin.id]);

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (err) {
    next(err);
  }
});

// 1. Dashboard Stats
router.get('/dashboard', async (req, res, next) => {
  try {
    const totalComps = await query('SELECT COUNT(*)::int as count FROM components');
    const totalCats = await query('SELECT COUNT(*)::int as count FROM categories');
    const published = await query("SELECT COUNT(*)::int as count FROM components WHERE status = 'published'");
    const drafts = await query("SELECT COUNT(*)::int as count FROM components WHERE status = 'draft'");
    const featured = await query('SELECT COUNT(*)::int as count FROM components WHERE is_featured = TRUE');
    
    const recent = await query(`
      SELECT c.id, c.name, c.slug, c.status, c.is_featured, c.created_at, cat.name as category_name
      FROM components c
      LEFT JOIN categories cat ON c.category_id = cat.id
      ORDER BY c.created_at DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      data: {
        stats: {
          totalComponents: totalComps.rows[0].count,
          totalCategories: totalCats.rows[0].count,
          published: published.rows[0].count,
          drafts: drafts.rows[0].count,
          featured: featured.rows[0].count
        },
        recentComponents: recent.rows
      }
    });
  } catch (err) {
    next(err);
  }
});

// 2. Categories CRUD
// List categories
router.get('/categories', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT 
        c.*, 
        COUNT(comp.id)::int as component_count 
      FROM categories c
      LEFT JOIN components comp ON c.id = comp.category_id
      GROUP BY c.id
      ORDER BY c.display_order ASC, c.id ASC
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
});

// Create category
router.post('/categories', async (req, res, next) => {
  try {
    const { name, icon, description, display_order } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, error: { message: 'Category name is required' } });
    }

    const slug = generateSlug(name);
    const result = await query(
      `INSERT INTO categories (name, slug, icon, description, display_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name.trim(), slug, icon || 'category', description || '', display_order || 0]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Update category
router.put('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, icon, description, display_order } = req.body;
    const slug = name ? generateSlug(name) : undefined;

    const result = await query(
      `UPDATE categories
       SET 
         name = COALESCE($1, name),
         slug = COALESCE($2, slug),
         icon = COALESCE($3, icon),
         description = COALESCE($4, description),
         display_order = COALESCE($5, display_order),
         updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [name, slug, icon, description, display_order, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Category not found' } });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Delete category
router.delete('/categories/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Category not found' } });
    }
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// 3. Components CRUD
// List all components
router.get('/components', async (req, res, next) => {
  try {
    const { category, search, status, featured } = req.query;
    let sql = `
      SELECT 
        c.*, 
        cat.name as category_name, 
        cat.slug as category_slug
      FROM components c
      LEFT JOIN categories cat ON c.category_id = cat.id
      WHERE 1=1
    `;
    const params = [];

    if (featured === 'true') {
      sql += ` AND c.is_featured = TRUE`;
    } else if (featured === 'false') {
      sql += ` AND c.is_featured = FALSE`;
    }

    if (category) {
      params.push(category);
      if (/^\d+$/.test(category)) {
        sql += ` AND c.category_id = $${params.length}`;
      } else {
        sql += ` AND cat.slug = $${params.length}`;
      }
    }

    if (status) {
      params.push(status);
      sql += ` AND c.status = $${params.length}`;
    }

    if (search) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(c.name) LIKE $${params.length} OR LOWER(c.description) LIKE $${params.length})`;
    }

    sql += ` ORDER BY c.id DESC`;

    const result = await query(sql, params);
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err) {
    next(err);
  }
});

// Get single component
router.get('/components/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT c.*, cat.name as category_name, cat.slug as category_slug
       FROM components c
       LEFT JOIN categories cat ON c.category_id = cat.id
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Component not found' } });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Create component (Admin upload)
router.post('/components', async (req, res, next) => {
  try {
    const {
      name,
      category_id,
      description,
      html_code,
      css_code,
      js_code,
      tags,
      variables,
      status,
      preview_bg,
      is_featured
    } = req.body;

    if (!name || !html_code) {
      return res.status(400).json({
        success: false,
        error: { message: 'Component name and HTML code are required' }
      });
    }

    let baseSlug = generateSlug(name);
    let uniqueSlug = baseSlug;
    let count = 1;
    while (true) {
      const existing = await query('SELECT id FROM components WHERE slug = $1', [uniqueSlug]);
      if (existing.rows.length === 0) break;
      uniqueSlug = `${baseSlug}-${count++}`;
    }

    const tagsArray = Array.isArray(tags)
      ? tags
      : (typeof tags === 'string' && tags ? tags.split(',').map(t => t.trim()) : ['Pure HTML & CSS']);

    const varsObj = typeof variables === 'object' && variables !== null
      ? variables
      : { controls: [] };

    const result = await query(
      `INSERT INTO components (
        name, slug, category_id, description, html_code, css_code, js_code, 
        tags, variables, status, preview_bg, is_featured
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        name.trim(),
        uniqueSlug,
        category_id ? parseInt(category_id, 10) : null,
        description || '',
        html_code,
        css_code || '',
        js_code || '',
        tagsArray,
        JSON.stringify(varsObj),
        status || 'published',
        preview_bg || 'default',
        Boolean(is_featured)
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Component created successfully',
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
});

// Update component
router.put('/components/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      category_id,
      description,
      html_code,
      css_code,
      js_code,
      tags,
      variables,
      status,
      preview_bg,
      is_featured
    } = req.body;

    const tagsArray = tags !== undefined
      ? (Array.isArray(tags) ? tags : (typeof tags === 'string' && tags ? tags.split(',').map(t => t.trim()) : []))
      : undefined;

    const varsObj = variables !== undefined
      ? (typeof variables === 'object' && variables !== null ? JSON.stringify(variables) : variables)
      : undefined;

    const result = await query(
      `UPDATE components
       SET 
         name = COALESCE($1, name),
         category_id = COALESCE($2, category_id),
         description = COALESCE($3, description),
         html_code = COALESCE($4, html_code),
         css_code = COALESCE($5, css_code),
         js_code = COALESCE($6, js_code),
         tags = COALESCE($7, tags),
         variables = COALESCE($8, variables),
         status = COALESCE($9, status),
         preview_bg = COALESCE($10, preview_bg),
         is_featured = COALESCE($11, is_featured),
         updated_at = NOW()
       WHERE id = $12
       RETURNING *`,
      [
        name ? name.trim() : null,
        category_id ? parseInt(category_id, 10) : null,
        description !== undefined ? description : null,
        html_code !== undefined ? html_code : null,
        css_code !== undefined ? css_code : null,
        js_code !== undefined ? js_code : null,
        tagsArray,
        varsObj,
        status || null,
        preview_bg || null,
        is_featured !== undefined ? Boolean(is_featured) : null,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Component not found' } });
    }

    res.json({
      success: true,
      message: 'Component updated successfully',
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
});

// Delete component
router.delete('/components/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM components WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Component not found' } });
    }
    res.json({ success: true, message: 'Component deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
