const express = require('express');
const router = express.Router();
const { query } = require('../../config/database');
const { generateSlug } = require('../../utils/slug');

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

// 2. Get published components (with filters: category, search, tag)
router.get('/components', async (req, res, next) => {
  try {
    const { category, search, tag } = req.query;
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
        c.likes,
        c.created_at
      FROM components c
      LEFT JOIN categories cat ON c.category_id = cat.id
      WHERE c.status = 'published'
    `;
    const params = [];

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

    sql += ` ORDER BY c.id ASC`;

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

// 4. User Upload / Submit component from Frontend
router.post('/components', async (req, res, next) => {
  try {
    const { name, category_id, description, html_code, css_code, tags, variables } = req.body;

    if (!name || !html_code) {
      return res.status(400).json({
        success: false,
        error: { message: 'Component name and HTML code are required.' }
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
      : (typeof tags === 'string' && tags ? tags.split(',').map(t => t.trim()) : ['Pure HTML & CSS', 'Community']);

    const varsObj = typeof variables === 'object' && variables !== null
      ? variables
      : {
          controls: [
            { id: 'text', type: 'text', label: 'Text Content', default: 'Preview' },
            { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: 8 },
            { id: 'bgColor', type: 'color', label: 'Background Color', options: ['#1b1c1a', '#7c3aed', '#059669', '#2563eb', '#dc2626'], default: '#1b1c1a' }
          ]
        };

    const insertSql = `
      INSERT INTO components (name, slug, category_id, description, html_code, css_code, tags, variables, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'published')
      RETURNING *
    `;

    const result = await query(insertSql, [
      name.trim(),
      uniqueSlug,
      category_id || 1,
      description || '',
      html_code,
      css_code || '',
      tagsArray,
      JSON.stringify(varsObj)
    ]);

    res.status(201).json({
      success: true,
      message: 'Component uploaded successfully!',
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
});

// 5. Like component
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
