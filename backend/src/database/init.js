const fs = require('fs');
const path = require('path');
const { query } = require('../config/database');
const { hashPassword } = require('../utils/password');

async function initDatabase() {
  console.log('--- Initializing UISNIP PostgreSQL Database ---');

  // 1. Run Schema
  const schemaPath = path.join(__dirname, '../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await query(schemaSql);

  // Safe migration for existing databases adding is_featured
  const colCheck = await query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'components' AND column_name = 'is_featured'`
  );
  if (colCheck.rows.length === 0) {
    await query('ALTER TABLE components ADD COLUMN is_featured BOOLEAN DEFAULT FALSE');
    await query(
      `UPDATE components SET is_featured = TRUE
       WHERE slug IN ('primary-button', 'modern-glass-card', 'frosted-floating-dock', 'minimal-stepper')`
    );
    console.log('✓ Migrated is_featured column and featured starter components.');
  }
  console.log('✓ Schema applied successfully.');

  // 2. Check and Seed Categories
  const catCheck = await query('SELECT COUNT(*) FROM categories');
  if (parseInt(catCheck.rows[0].count, 10) === 0) {
    console.log('Seeding initial categories...');
    const categories = [
      { name: 'Buttons', slug: 'buttons', icon: 'smart_button', description: 'Actionable button snippets with multiple variants and states', order: 1 },
      { name: 'Cards', slug: 'cards', icon: 'web_asset', description: 'Interactive card snippets for content presentation', order: 2 },
      { name: 'Navigation', slug: 'navigation', icon: 'navigation', description: 'Navbars, docks, breadcrumbs and menus', order: 3 },
      { name: 'Inputs', slug: 'inputs', icon: 'edit_note', description: 'Form inputs, search bars, toggles and selectors', order: 4 },
      { name: 'Feedback & Loaders', slug: 'feedback-loaders', icon: 'progress_activity', description: 'Spinners, steppers, badges and skeleton loaders', order: 5 },
      { name: 'Lists', slug: 'lists', icon: 'format_list_bulleted', description: 'Bulleted, numbered, dashed and checklist snippets', order: 6 }
    ];

    for (const cat of categories) {
      await query(
        'INSERT INTO categories (name, slug, icon, description, display_order) VALUES ($1, $2, $3, $4, $5)',
        [cat.name, cat.slug, cat.icon, cat.description, cat.order]
      );
    }
    console.log('✓ Categories seeded.');
  }

  // Ensure Lists category exists on existing databases
  await query(
    `INSERT INTO categories (name, slug, icon, description, display_order)
     VALUES ('Lists', 'lists', 'format_list_bulleted', 'Bulleted, numbered, dashed and checklist snippets', 6)
     ON CONFLICT (slug) DO NOTHING`
  );

  // 3. Check and Seed Components
  const compCheck = await query('SELECT COUNT(*) FROM components');
  if (parseInt(compCheck.rows[0].count, 10) === 0) {
    console.log('Seeding initial components...');
    
    // Get category IDs
    const catRows = await query('SELECT id, slug FROM categories');
    const catMap = {};
    catRows.rows.forEach(r => { catMap[r.slug] = r.id; });

    const components = [
      {
        name: 'Primary Button',
        slug: 'primary-button',
        category_id: catMap['buttons'],
        description: 'A clean and modern primary button with hover, focus and active states.',
        status: 'published',
        tags: ['Pure HTML & CSS', 'Responsive', 'Accessible'],
        variables: {
          controls: [
            { id: 'text', type: 'text', label: 'Button Text', default: 'Get Started' },
            { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: 'Filled' },
            { id: 'size', type: 'select', label: 'Size', options: ['Small', 'Medium', 'Large'], default: 'Medium' },
            { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: 8 },
            { id: 'padX', type: 'slider', label: 'Padding X', min: 8, max: 48, unit: 'px', default: 32 },
            { id: 'padY', type: 'slider', label: 'Padding Y', min: 4, max: 24, unit: 'px', default: 12 },
            { id: 'bgColor', type: 'color', label: 'Background Color', options: ['#1b1c1a', '#f751a1', '#715090', '#00d4ff', '#ff9a3c', '#4b444f'], default: '#1b1c1a' }
          ]
        },
        html_code: `<button class="uisnip-btn">
  <span class="btn-text">Get Started</span>
  <span class="material-symbols-outlined">arrow_forward</span>
</button>`,
        css_code: `.uisnip-btn {
  background-color: #1b1c1a;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 12px 32px;
  font-size: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.uisnip-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0,0,0,0.15);
  opacity: 0.95;
}

.uisnip-btn:active {
  transform: translateY(0);
}`
      },
      {
        name: 'Glow Action Button',
        slug: 'glow-action-button',
        category_id: catMap['buttons'],
        description: 'Vibrant neon gradient button with animated outer aura and hover scaling.',
        status: 'published',
        tags: ['Pure HTML & CSS', 'Animations', 'Modern'],
        variables: {
          controls: [
            { id: 'text', type: 'text', label: 'Button Text', default: 'Explore Library' },
            { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: 'Filled' },
            { id: 'size', type: 'select', label: 'Size', options: ['Small', 'Medium', 'Large'], default: 'Medium' },
            { id: 'radius', type: 'slider', label: 'Border Radius', min: 4, max: 9999, unit: 'px', default: 9999 },
            { id: 'padX', type: 'slider', label: 'Padding X', min: 12, max: 56, unit: 'px', default: 36 },
            { id: 'padY', type: 'slider', label: 'Padding Y', min: 6, max: 28, unit: 'px', default: 14 },
            { id: 'bgColor', type: 'color', label: 'Gradient Primary', options: ['#7928ca', '#ff0080', '#0070f3', '#10b981', '#f59e0b'], default: '#7928ca' }
          ]
        },
        html_code: `<button class="uisnip-glow-btn">
  <span class="btn-text">Explore Library</span>
</button>`,
        css_code: `.uisnip-glow-btn {
  background: linear-gradient(135deg, #7928ca, #ff0080);
  color: #ffffff;
  border: none;
  border-radius: 9999px;
  padding: 14px 36px;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.5px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  position: relative;
  box-shadow: 0 0 20px rgba(121, 40, 202, 0.5);
  transition: all 0.3s ease;
}

.uisnip-glow-btn:hover {
  box-shadow: 0 0 35px rgba(255, 0, 128, 0.7);
  transform: scale(1.04);
}`
      },
      {
        name: 'Editorial Feature List',
        slug: 'editorial-feature-list',
        category_id: catMap['lists'],
        description: 'Structured list snippet with indexed badges. Build your own UL, OL, or DL list.',
        status: 'published',
        tags: ['Pure HTML & CSS', 'Lists', 'Responsive'],
        variables: {
          controls: [
            { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 20, unit: 'px', default: 13 },
            { id: 'gap', type: 'slider', label: 'Item Spacing', min: 4, max: 20, unit: 'px', default: 8 },
            { id: 'bgColor', type: 'color', label: 'Badge Accent', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: '#1b1c1a' }
          ]
        },
        html_code: `<ul class="uisnip-showcase-list">
  <li>
    <span class="list-badge">01</span>
    <span class="list-label">Unordered &amp; Dashed Lists</span>
  </li>
  <li>
    <span class="list-badge">02</span>
    <span class="list-label">Ordered &amp; Numbered Steps</span>
  </li>
  <li>
    <span class="list-badge">03</span>
    <span class="list-label">Description Lists (DL / DT / DD)</span>
  </li>
</ul>`,
        css_code: `.uisnip-showcase-list {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.uisnip-showcase-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: #ffffff;
  border: 1px solid rgba(27, 28, 26, 0.08);
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  color: #1b1c1a;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.uisnip-showcase-list .list-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: #1b1c1a;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}`
      },
      {
        name: 'Frosted Floating Dock',
        slug: 'frosted-floating-dock',
        category_id: catMap['navigation'],
        description: 'macOS inspired dynamic floating dock with spring-like hover transforms.',
        status: 'published',
        tags: ['Pure HTML & CSS', 'Dynamic', 'Navigation'],
        variables: {
          controls: [
            { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: 'Filled' },
            { id: 'radius', type: 'slider', label: 'Border Radius', min: 8, max: 9999, unit: 'px', default: 9999 },
            { id: 'padX', type: 'slider', label: 'Padding', min: 4, max: 24, unit: 'px', default: 10 },
            { id: 'bgColor', type: 'color', label: 'Active Icon Background', options: ['#111827', '#7c3aed', '#2563eb', '#059669', '#ea580c'], default: '#111827' }
          ]
        },
        html_code: `<div class="uisnip-dock">
  <button class="dock-item active" title="Home"><span class="material-symbols-outlined">home</span></button>
  <button class="dock-item" title="Search"><span class="material-symbols-outlined">search</span></button>
  <button class="dock-item" title="Components"><span class="material-symbols-outlined">widgets</span></button>
  <button class="dock-item" title="Favorites"><span class="material-symbols-outlined">favorite</span></button>
  <button class="dock-item" title="Settings"><span class="material-symbols-outlined">settings</span></button>
</div>`,
        css_code: `.uisnip-dock {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(229, 231, 235, 0.8);
  border-radius: 9999px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
}

.dock-item {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: #6b7280;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.dock-item:hover {
  transform: translateY(-6px) scale(1.15);
  color: #111827;
  background: #f3f4f6;
}

.dock-item.active {
  background: #111827;
  color: #ffffff;
}`
      },
      {
        name: 'Minimal Stepper',
        slug: 'minimal-stepper',
        category_id: catMap['feedback-loaders'],
        description: 'Clean linear progress tracking for multi-step processes.',
        status: 'published',
        tags: ['Pure HTML & CSS', 'Progress', 'Dark Mode'],
        variables: {
          controls: [
            { id: 'text', type: 'text', label: 'Step Label', default: 'PROCESSING... 67%' },
            { id: 'radius', type: 'slider', label: 'Border Radius', min: 4, max: 24, unit: 'px', default: 12 },
            { id: 'padX', type: 'slider', label: 'Width', min: 200, max: 400, unit: 'px', default: 280 },
            { id: 'bgColor', type: 'color', label: 'Progress Accent', options: ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'], default: '#8b5cf6' }
          ]
        },
        html_code: `<div class="uisnip-stepper">
  <div class="stepper-bar">
    <div class="stepper-progress"></div>
  </div>
  <div class="stepper-text">PROCESSING... 67%</div>
</div>`,
        css_code: `.uisnip-stepper {
  width: 280px;
  background: #18181b;
  padding: 18px 20px;
  border-radius: 12px;
  border: 1px solid #27272a;
}

.stepper-bar {
  height: 6px;
  background: #27272a;
  border-radius: 9999px;
  overflow: hidden;
  margin-bottom: 10px;
}

.stepper-progress {
  width: 67%;
  height: 100%;
  background: linear-gradient(90deg, #8b5cf6, #ec4899);
  border-radius: 9999px;
}

.stepper-text {
  font-size: 11px;
  letter-spacing: 0.1em;
  font-weight: 700;
  color: #a1a1aa;
  font-family: monospace;
}`
      },
      {
        name: 'Modern Floating Input',
        slug: 'modern-floating-input',
        category_id: catMap['inputs'],
        description: 'Elegant text input with integrated icon and animated focus highlight.',
        status: 'published',
        tags: ['Pure HTML & CSS', 'Forms', 'Accessible'],
        variables: {
          controls: [
            { id: 'text', type: 'text', label: 'Label Text', default: 'Email Address' },
            { id: 'placeholder', type: 'text', label: 'Placeholder', default: 'you@domain.com' },
            { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: 10 },
            { id: 'padX', type: 'slider', label: 'Padding X', min: 10, max: 36, unit: 'px', default: 14 },
            { id: 'padY', type: 'slider', label: 'Padding Y', min: 8, max: 20, unit: 'px', default: 12 },
            { id: 'bgColor', type: 'color', label: 'Focus Glow Color', options: ['#7c3aed', '#2563eb', '#059669', '#ea580c', '#111827'], default: '#7c3aed' }
          ]
        },
        html_code: `<div class="uisnip-input-group">
  <label class="uisnip-input-label">Email Address</label>
  <div class="input-wrapper">
    <span class="material-symbols-outlined input-icon">mail</span>
    <input type="text" class="uisnip-input" placeholder="you@domain.com">
  </div>
</div>`,
        css_code: `.uisnip-input-group {
  width: 300px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  box-sizing: border-box;
}

.uisnip-input-label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 14px;
  font-size: 18px;
  color: #9ca3af;
  pointer-events: none;
}

.uisnip-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px 12px 42px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  font-size: 14px;
  color: #111827;
  outline: none;
  background: #ffffff;
  transition: all 0.2s ease;
}

.uisnip-input:focus {
  border-color: #7c3aed;
  box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.15);
}`
      }
    ];

    const featuredSlugs = new Set(['primary-button', 'editorial-feature-list', 'frosted-floating-dock', 'minimal-stepper']);
    for (const comp of components) {
      await query(
        `INSERT INTO components (name, slug, category_id, description, status, tags, variables, is_featured, html_code, css_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          comp.name,
          comp.slug,
          comp.category_id,
          comp.description,
          comp.status,
          comp.tags,
          JSON.stringify(comp.variables),
          featuredSlugs.has(comp.slug),
          comp.html_code,
          comp.css_code
        ]
      );
    }
    console.log(`✓ Seeded ${components.length} components.`);
  }

  // Sync existing starter components (remove bolt icon on glow button & swap modern-glass-card -> editorial-feature-list)
  await query(
    `UPDATE components
     SET html_code = $1, updated_at = NOW()
     WHERE slug = 'glow-action-button' AND html_code LIKE '%bolt%'`,
    [`<button class="uisnip-glow-btn">\n  <span class="btn-text">Explore Library</span>\n</button>`]
  );

  const listCatRes = await query("SELECT id FROM categories WHERE slug = 'lists' LIMIT 1");
  const listCatId = listCatRes.rows[0]?.id;
  if (listCatId) {
    const hasFeatureList = await query("SELECT id FROM components WHERE slug = 'editorial-feature-list'");
    if (hasFeatureList.rows.length === 0) {
      const glassCardRes = await query("SELECT id FROM components WHERE slug = 'modern-glass-card'");
      const listVars = JSON.stringify({
        controls: [
          { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 20, unit: 'px', default: 13 },
          { id: 'gap', type: 'slider', label: 'Item Spacing', min: 4, max: 20, unit: 'px', default: 8 },
          { id: 'bgColor', type: 'color', label: 'Badge Accent', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: '#1b1c1a' }
        ]
      });
      const listHtml = `<ul class="uisnip-showcase-list">\n  <li>\n    <span class="list-badge">01</span>\n    <span class="list-label">Unordered &amp; Dashed Lists</span>\n  </li>\n  <li>\n    <span class="list-badge">02</span>\n    <span class="list-label">Ordered &amp; Numbered Steps</span>\n  </li>\n  <li>\n    <span class="list-badge">03</span>\n    <span class="list-label">Description Lists (DL / DT / DD)</span>\n  </li>\n</ul>`;
      const listCss = `.uisnip-showcase-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.uisnip-showcase-list li {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 10px 12px;\n  background: #ffffff;\n  border: 1px solid rgba(27, 28, 26, 0.08);\n  border-radius: 10px;\n  font-size: 13px;\n  font-weight: 600;\n  color: #1b1c1a;\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);\n}\n\n.uisnip-showcase-list .list-badge {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  border-radius: 6px;\n  background: #1b1c1a;\n  color: #ffffff;\n  font-size: 11px;\n  font-weight: 700;\n  flex-shrink: 0;\n}`;

      if (glassCardRes.rows.length > 0) {
        await query(
          `UPDATE components
           SET name = $1, slug = $2, category_id = $3, description = $4, tags = $5, variables = $6, html_code = $7, css_code = $8, is_featured = TRUE, updated_at = NOW()
           WHERE id = $9`,
          [
            'Editorial Feature List',
            'editorial-feature-list',
            listCatId,
            'Structured list snippet with indexed badges. Build your own UL, OL, or DL list.',
            ['Pure HTML & CSS', 'Lists', 'Responsive'],
            listVars,
            listHtml,
            listCss,
            glassCardRes.rows[0].id
          ]
        );
      }
    }
  }

  // 4. Admin user
  const adminCheck = await query('SELECT id, password_hash FROM admins');
  if (adminCheck.rows.length === 0) {
    await query(
      'INSERT INTO admins (username, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      ['admin', 'admin@uisnip.com', hashPassword('admin123'), 'admin']
    );
    console.log('✓ Default admin created (admin@uisnip.com).');
  } else {
    for (const row of adminCheck.rows) {
      if (row.password_hash && !row.password_hash.startsWith('scrypt$')) {
        await query('UPDATE admins SET password_hash = $1 WHERE id = $2', [hashPassword(row.password_hash), row.id]);
      }
    }
  }

  // Sync Modern Floating Input to include Padding X and box-sizing
  const inputVars = JSON.stringify({
    controls: [
      { id: 'text', type: 'text', label: 'Label Text', default: 'Email Address' },
      { id: 'placeholder', type: 'text', label: 'Placeholder', default: 'you@domain.com' },
      { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: 10 },
      { id: 'padX', type: 'slider', label: 'Padding X', min: 10, max: 36, unit: 'px', default: 14 },
      { id: 'padY', type: 'slider', label: 'Padding Y', min: 8, max: 20, unit: 'px', default: 12 },
      { id: 'bgColor', type: 'color', label: 'Focus Glow Color', options: ['#7c3aed', '#2563eb', '#059669', '#ea580c', '#111827'], default: '#7c3aed' }
    ]
  });
  const inputCss = `.uisnip-input-group {\n  width: 300px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  box-sizing: border-box;\n}\n\n.uisnip-input-label {\n  font-size: 13px;\n  font-weight: 600;\n  color: #374151;\n}\n\n.input-wrapper {\n  position: relative;\n  display: flex;\n  align-items: center;\n}\n\n.input-icon {\n  position: absolute;\n  left: 14px;\n  font-size: 18px;\n  color: #9ca3af;\n  pointer-events: none;\n}\n\n.uisnip-input {\n  width: 100%;\n  box-sizing: border-box;\n  padding: 12px 14px 12px 42px;\n  border: 1px solid #d1d5db;\n  border-radius: 10px;\n  font-size: 14px;\n  color: #111827;\n  outline: none;\n  background: #ffffff;\n  transition: all 0.2s ease;\n}\n\n.uisnip-input:focus {\n  border-color: #7c3aed;\n  box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.15);\n}`;
  await query(
    `UPDATE components
     SET variables = $1, css_code = $2, updated_at = NOW()
     WHERE slug = 'modern-floating-input'`,
    [inputVars, inputCss]
  );

  console.log('✓ Database initialization complete.');
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}

module.exports = { initDatabase };

