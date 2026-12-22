const express = require('express');
const router = express.Router();
const { query } = require('../../config/database');

// 1. Get all categories with published component count
router.get('/categories', async (req, res, next) => {
  try {
    const sql = `
      SELECT 
        c.id, 
        c.name, 
        c.slug, 
        c.icon, 
        c.description, 
        c.display_order,
        COUNT(comp.id)::int as count
      FROM categories c
      LEFT JOIN components comp ON c.id = comp.category_id AND comp.status = 'published'
      GROUP BY c.id
      ORDER BY c.display_order ASC, c.id ASC
    `;
    const result = await query(sql);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
});

// 2. Get published components (with filters: category, search, tag, featured, limit)
router.get('/components', async (req, res, next) => {
  try {
    const { category, search, tag, featured, limit } = req.query;
    let sql = `
      SELECT 
        c.id, 
        c.name, 
        c.slug, 
        c.category_id, 
        cat.name as category_name, 
        cat.slug as category_slug, 
        cat.icon as category_icon,
        c.description, 
        c.tags, 
        c.variables, 
        c.html_code, 
        c.css_code, 
        c.status,
        c.is_featured,
        c.likes,
        c.created_at
      FROM components c
      LEFT JOIN categories cat ON c.category_id = cat.id
      WHERE c.status = 'published'
    `;
    const params = [];

    if (featured === 'true') {
      sql += ` AND c.is_featured = TRUE`;
    }

    if (category) {
      params.push(category);
      // Can be category slug or category_id
      if (/^\d+$/.test(category)) {
        sql += ` AND c.category_id = $${params.length}`;
      } else {
        sql += ` AND cat.slug = $${params.length}`;
      }
    }

    if (search) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(c.name) LIKE $${params.length} OR LOWER(c.description) LIKE $${params.length} OR EXISTS (SELECT 1 FROM unnest(c.tags) t WHERE LOWER(t) LIKE $${params.length}))`;
    }

    if (tag) {
      params.push(tag);
      sql += ` AND $${params.length} = ANY(c.tags)`;
    }

    sql += ` ORDER BY c.id DESC`;

    const parsedLimit = parseInt(limit, 10);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0) {
      params.push(parsedLimit);
      sql += ` LIMIT $${params.length}`;
    }

    const result = await query(sql, params);
    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
});

// 3. Get single component by ID or slug
router.get('/components/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    let sql = `
      SELECT 
        c.*, 
        cat.name as category_name, 
        cat.slug as category_slug, 
        cat.icon as category_icon
      FROM components c
      LEFT JOIN categories cat ON c.category_id = cat.id
      WHERE 
    `;
    let params = [idOrSlug];

    if (/^\d+$/.test(idOrSlug)) {
      sql += `c.id = $1`;
    } else {
      sql += `c.slug = $1`;
    }

    const result = await query(sql, params);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Component not found' }
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
});

// 4. Like component
router.post('/components/:id/like', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      'UPDATE components SET likes = COALESCE(likes, 0) + 1 WHERE id = $1 RETURNING id, likes',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Component not found' } });
    }
    res.json({ success: true, likes: result.rows[0].likes });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
