// UISNIP Admin Component Editor Controller (Create & Edit)
document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('id');
    const isEditMode = Boolean(editId);

    // Form inputs
    const nameInput = document.getElementById('comp-name');
    const categorySelect = document.getElementById('comp-category');
    const descInput = document.getElementById('comp-desc');
    const tagsInput = document.getElementById('comp-tags');
    const featuredInput = document.getElementById('comp-featured');
    const htmlTextarea = document.getElementById('comp-html');
    const cssTextarea = document.getElementById('comp-css');

    // Action buttons
    const btnPublish = document.getElementById('btn-publish-comp');
    const btnDraft = document.getElementById('btn-save-draft');
    const btnBottomPublish = document.getElementById('btn-bottom-publish');
    const btnBottomDraft = document.getElementById('btn-bottom-draft');

    // Preview elements
    const previewCanvas = document.getElementById('admin-preview-canvas');
    const injectedStyles = document.getElementById('editor-preview-styles');

    // Playground inputs
    const pgText = document.getElementById('pg-var-text');
    const pgVariant = document.getElementById('pg-var-variant');
    const pgColor = document.getElementById('pg-var-color');
    const pgRadius = document.getElementById('pg-var-radius');
    const pgPadX = document.getElementById('pg-var-padx');
    const pgPadY = document.getElementById('pg-var-pady');

    const pgValRadius = document.getElementById('pg-val-radius');
    const pgValPadX = document.getElementById('pg-val-padx');
    const pgValPadY = document.getElementById('pg-val-pady');

    const toast = document.getElementById('admin-toast');
    const toastText = document.getElementById('admin-toast-text');

    let existingComponent = null;
    let allCategories = [];

    const TEMPLATES = {
        button: {
            categorySlug: 'buttons',
            name: 'Primary Button',
            desc: 'A clean modern button with smooth hover elevation.',
            tags: 'Pure HTML & CSS, Responsive',
            html: `<button class="uisnip-btn">\n  <span class="btn-text">Get Started</span>\n  <span class="material-symbols-outlined">arrow_forward</span>\n</button>`,
            css: `.uisnip-btn {\n  background-color: #1b1c1a;\n  color: #ffffff;\n  border: none;\n  border-radius: 8px;\n  padding: 12px 32px;\n  font-size: 14px;\n  font-weight: 600;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  cursor: pointer;\n  transition: all 0.25s ease;\n}\n\n.uisnip-btn:hover {\n  transform: translateY(-2px);\n  box-shadow: 0 6px 20px rgba(0,0,0,0.15);\n}`
        },
        ul: {
            categorySlug: 'lists',
            name: 'Clean Bullet List',
            desc: 'Semantic unordered bullet list with styled disc markers.',
            tags: 'Pure HTML & CSS, Lists, UL',
            html: `<ul class="uisnip-list">\n  <li>Modular HTML &amp; CSS snippets</li>\n  <li>Copy-paste ready with zero bloat</li>\n  <li>Customizable spacing and markers</li>\n</ul>`,
            css: `.uisnip-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 0;\n  padding-left: 22px;\n  font-size: 15px;\n  line-height: 1.5;\n  color: #1b1c1a;\n  list-style-type: disc;\n}\n\n.uisnip-list li::marker {\n  color: #1b1c1a;\n  font-weight: 600;\n}`
        },
        ol: {
            categorySlug: 'lists',
            name: 'Numbered Step List',
            desc: 'Ordered list with clean numeric step markers.',
            tags: 'Pure HTML & CSS, Lists, OL',
            html: `<ol class="uisnip-list">\n  <li>Select a component variety</li>\n  <li>Customize colors and spacing</li>\n  <li>Copy clean HTML and CSS</li>\n</ol>`,
            css: `.uisnip-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 0;\n  padding-left: 22px;\n  font-size: 15px;\n  line-height: 1.5;\n  color: #1b1c1a;\n  list-style-type: decimal;\n}\n\n.uisnip-list li::marker {\n  color: #1b1c1a;\n  font-weight: 700;\n}`
        },
        dl: {
            categorySlug: 'lists',
            name: 'Description List (DL)',
            desc: 'Semantic description list with <dl>, <dt> terms, and <dd> details.',
            tags: 'Pure HTML & CSS, Lists, DL',
            html: `<dl class="uisnip-dl">\n  <dt>Modular Snippets</dt>\n  <dd>Pure HTML and CSS components ready to paste.</dd>\n  <dt>Zero Dependencies</dt>\n  <dd>No runtime overhead or external packages needed.</dd>\n</dl>`,
            css: `.uisnip-dl {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding-left: 0;\n  font-size: 15px;\n  line-height: 1.5;\n  color: #1b1c1a;\n}\n\n.uisnip-dl dt {\n  font-weight: 700;\n  color: #1b1c1a;\n}\n\n.uisnip-dl dd {\n  margin: 2px 0 12px 0;\n  opacity: 0.78;\n}\n\n.uisnip-dl dd:last-child {\n  margin-bottom: 0;\n}`
        }
    };

    function showToast(message) {
        if (!toast) return;
        toastText.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    // --- CSS & HTML Sync Helpers ---
    function normalizeHex(hex) {
        if (!hex) return '#1b1c1a';
        const h = hex.trim();
        if (/^#[0-9a-fA-F]{3}$/.test(h)) {
            return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`.toLowerCase();
        }
        return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toLowerCase() : '#1b1c1a';
    }

    // Update a CSS property inside the first rule block { ... } of cssTextarea
    function updateFirstCssRule(updates) {
        const css = cssTextarea.value;
        const ruleRegex = /([^{}]+\{)([\s\S]*?)(\})/;
        const match = css.match(ruleRegex);
        if (!match) return;

        let body = match[2];

        Object.entries(updates).forEach(([prop, value]) => {
            const propNames = prop === 'background-color'
                ? '(?:background-color|background)'
                : prop.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const declRegex = new RegExp(`(^|\\n|;)([ \\t]*)(${propNames})(\\s*:\\s*)([^;\\n]+)(;)`, 'i');

            if (declRegex.test(body)) {
                body = body.replace(declRegex, (m, prefix, indent, matchedProp, colon) => {
                    const targetProp = prop === 'background-color' ? prop : matchedProp;
                    return `${prefix}${indent}${targetProp}${colon}${value};`;
                });
            } else {
                const trimmedEnd = body.replace(/\s*$/, '');
                body = `${trimmedEnd}\n  ${prop}: ${value};\n`;
            }
        });

        cssTextarea.value = css.replace(ruleRegex, (m, open, _oldBody, close) => `${open}${body}${close}`);
    }

    // Parse first rule block in cssTextarea and reflect values in Playground controls
    function syncCodeToPlayground() {
        const css = cssTextarea.value;
        const ruleMatch = css.match(/[^{}]+\{([\s\S]*?)\}/);
        if (ruleMatch) {
            const body = ruleMatch[1];

            const radiusMatch = body.match(/border-radius\s*:\s*(\d+)px/i);
            if (radiusMatch && pgRadius) {
                const val = parseInt(radiusMatch[1], 10);
                pgRadius.value = Math.min(Math.max(val, parseInt(pgRadius.min, 10)), parseInt(pgRadius.max, 10));
                if (pgValRadius) pgValRadius.textContent = `${val}px`;
            }

            const padTwoMatch = body.match(/padding\s*:\s*(\d+)px\s+(\d+)px/i);
            const padOneMatch = !padTwoMatch && body.match(/padding\s*:\s*(\d+)px\s*;/i);
            if (padTwoMatch && pgPadY && pgPadX) {
                const y = parseInt(padTwoMatch[1], 10);
                const x = parseInt(padTwoMatch[2], 10);
                pgPadY.value = Math.min(Math.max(y, parseInt(pgPadY.min, 10)), parseInt(pgPadY.max, 10));
                pgPadX.value = Math.min(Math.max(x, parseInt(pgPadX.min, 10)), parseInt(pgPadX.max, 10));
                if (pgValPadY) pgValPadY.textContent = `${y}px`;
                if (pgValPadX) pgValPadX.textContent = `${x}px`;
            } else if (padOneMatch && pgPadY && pgPadX) {
                const p = parseInt(padOneMatch[1], 10);
                pgPadY.value = Math.min(Math.max(p, parseInt(pgPadY.min, 10)), parseInt(pgPadY.max, 10));
                pgPadX.value = Math.min(Math.max(p, parseInt(pgPadX.min, 10)), parseInt(pgPadX.max, 10));
                if (pgValPadY) pgValPadY.textContent = `${p}px`;
                if (pgValPadX) pgValPadX.textContent = `${p}px`;
            }

            const bgMatch = body.match(/(?:background-color|background)\s*:\s*([^;\n]+)/i);
            const colorMatch = body.match(/(?:^|\n|;)\s*color\s*:\s*(#[0-9a-fA-F]{3,6})/i);
            const borderMatch = body.match(/(?:^|\n|;)\s*border\s*:\s*([^;\n]+)/i);

            if (bgMatch && pgVariant) {
                const bgVal = bgMatch[1].trim().toLowerCase();
                if (bgVal === 'transparent') {
                    const borderVal = borderMatch ? borderMatch[1].trim().toLowerCase() : 'none';
                    pgVariant.value = borderVal === 'none' ? 'Ghost' : 'Outline';
                    if (colorMatch && pgColor) pgColor.value = normalizeHex(colorMatch[1]);
                } else {
                    pgVariant.value = 'Filled';
                    const hexBg = bgVal.match(/#[0-9a-fA-F]{3,6}/);
                    if (hexBg && pgColor) pgColor.value = normalizeHex(hexBg[0]);
                }
            }
        }

        // Sync text content from HTML if present
        if (pgText) {
            const html = htmlTextarea.value;
            const textMatch =
                html.match(/<span class="btn-text">([^<]*)<\/span>/) ||
                html.match(/<h3 class="card-title">([^<]*)<\/h3>/) ||
                html.match(/<label class="uisnip-input-label">([^<]*)<\/label>/) ||
                html.match(/<div class="stepper-text">([^<]*)<\/div>/) ||
                html.trim().match(/^<[a-zA-Z0-9\-]+[^>]*>([^<]+)<\/[a-zA-Z0-9\-]+>$/);
            if (textMatch) {
                pgText.value = textMatch[1];
            }
        }
    }

    // Render Live Preview purely from HTML & CSS textareas (no conflicting inline overrides)
    function renderPreview() {
        if (!previewCanvas || !injectedStyles) return;
        injectedStyles.textContent = cssTextarea.value;
        previewCanvas.innerHTML = htmlTextarea.value;
    }

    // 1. Load Categories
    async function init() {
        try {
            const catRes = await UISNIP_ADMIN_API.getAdminCategories();
            allCategories = catRes.data || [];

            categorySelect.innerHTML = allCategories.map(c =>
                `<option value="${c.id}">${c.name}</option>`
            ).join('');

            if (isEditMode) {
                await loadComponentForEdit(editId);
            } else {
                syncCodeToPlayground();
                renderPreview();
            }
        } catch (err) {
            console.error('Initialization error:', err);
            alert(`Error loading data: ${err.message}`);
        }
    }

    // 2. Load Existing Component
    async function loadComponentForEdit(id) {
        try {
            const res = await UISNIP_ADMIN_API.getAdminComponent(id);
            existingComponent = res.data;

            document.title = `Admin - Edit ${existingComponent.name} | UISNIP`;
            nameInput.value = existingComponent.name;
            if (existingComponent.category_id) {
                categorySelect.value = existingComponent.category_id;
            }
            descInput.value = existingComponent.description || '';
            tagsInput.value = Array.isArray(existingComponent.tags) ? existingComponent.tags.join(', ') : (existingComponent.tags || '');
            if (featuredInput) featuredInput.checked = Boolean(existingComponent.is_featured);
            htmlTextarea.value = existingComponent.html_code;
            cssTextarea.value = existingComponent.css_code;

            syncCodeToPlayground();
            renderPreview();
        } catch (err) {
            console.error('Failed to load component for editing:', err);
            alert(`Failed to load component: ${err.message}`);
        }
    }

    // 3. Listen to Code Edits -> update Playground & Live Preview
    htmlTextarea.addEventListener('input', () => {
        syncCodeToPlayground();
        renderPreview();
    });

    cssTextarea.addEventListener('input', () => {
        syncCodeToPlayground();
        renderPreview();
    });

    // 4. Listen to Playground Controls -> update HTML/CSS Code & Live Preview
    if (pgText) {
        pgText.addEventListener('input', (e) => {
            const customText = e.target.value;
            let htmlMarkup = htmlTextarea.value;
            let updated = false;

            const patterns = [
                /(<span class="btn-text">)([^<]*)(<\/span>)/g,
                /(<h3 class="card-title">)([^<]*)(<\/h3>)/g,
                /(<label class="uisnip-input-label">)([^<]*)(<\/label>)/g,
                /(<div class="stepper-text">)([^<]*)(<\/div>)/g
            ];

            patterns.forEach(pat => {
                if (pat.test(htmlMarkup)) {
                    htmlMarkup = htmlMarkup.replace(pat, (m, open, _oldText, close) => `${open}${customText}${close}`);
                    updated = true;
                }
            });

            if (!updated && /^(\s*<[a-zA-Z0-9\-]+[^>]*>)([^<]*)(<\/[a-zA-Z0-9\-]+>\s*)$/.test(htmlMarkup)) {
                htmlMarkup = htmlMarkup.replace(
                    /^(\s*<[a-zA-Z0-9\-]+[^>]*>)([^<]*)(<\/[a-zA-Z0-9\-]+>\s*)$/,
                    (m, open, _oldText, close) => `${open}${customText}${close}`
                );
            }

            htmlTextarea.value = htmlMarkup;
            renderPreview();
        });
    }

    function applyAppearanceToCss() {
        const trimmedHtml = htmlTextarea.value.trim();
        const isList = /^<(ul|ol|dl)\b/i.test(trimmedHtml);
        const variant = pgVariant ? pgVariant.value : 'Filled';
        const color = normalizeHex(pgColor ? pgColor.value : '#1b1c1a');

        if (isList) {
            if (/^<dl\b/i.test(trimmedHtml) && /\bdt\s*\{/i.test(cssTextarea.value)) {
                cssTextarea.value = cssTextarea.value.replace(
                    /(\bdt\s*\{[\s\S]*?color\s*:\s*)([^;\n]+)(;)/i,
                    `$1${color}$3`
                );
            } else if (/::before/.test(cssTextarea.value)) {
                cssTextarea.value = cssTextarea.value.replace(
                    /(::before\s*\{[\s\S]*?color\s*:\s*)([^;\n]+)(;)/i,
                    `$1${color}$3`
                );
            } else if (/::marker/.test(cssTextarea.value)) {
                cssTextarea.value = cssTextarea.value.replace(
                    /(::marker\s*\{[\s\S]*?color\s*:\s*)([^;\n]+)(;)/i,
                    `$1${color}$3`
                );
            } else {
                updateFirstCssRule({ 'color': color });
            }
            renderPreview();
            return;
        }

        if (variant === 'Outline') {
            updateFirstCssRule({
                'background-color': 'transparent',
                'color': color,
                'border': `2px solid ${color}`
            });
        } else if (variant === 'Ghost') {
            updateFirstCssRule({
                'background-color': 'transparent',
                'color': color,
                'border': 'none'
            });
        } else {
            const textColor = color === '#ffffff' ? '#1b1c1a' : '#ffffff';
            updateFirstCssRule({
                'background-color': color,
                'color': textColor,
                'border': 'none'
            });
        }
        renderPreview();
    }

    if (pgVariant) pgVariant.addEventListener('change', applyAppearanceToCss);
    if (pgColor) pgColor.addEventListener('input', applyAppearanceToCss);

    if (pgRadius) {
        pgRadius.addEventListener('input', (e) => {
            if (pgValRadius) pgValRadius.textContent = `${e.target.value}px`;
            updateFirstCssRule({ 'border-radius': `${e.target.value}px` });
            renderPreview();
        });
    }

    function applyPaddingToCss() {
        const padY = pgPadY ? pgPadY.value : 12;
        const padX = pgPadX ? pgPadX.value : 32;
        if (pgValPadY) pgValPadY.textContent = `${padY}px`;
        if (pgValPadX) pgValPadX.textContent = `${padX}px`;
        updateFirstCssRule({ 'padding': `${padY}px ${padX}px` });
        renderPreview();
    }

    if (pgPadX) pgPadX.addEventListener('input', applyPaddingToCss);
    if (pgPadY) pgPadY.addEventListener('input', applyPaddingToCss);

    // Quick Template Presets
    document.querySelectorAll('.btn-template-preset[data-template]').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-template');
            const tpl = TEMPLATES[key];
            if (!tpl) return;

            htmlTextarea.value = tpl.html;
            cssTextarea.value = tpl.css;
            if (!nameInput.value.trim()) nameInput.value = tpl.name;
            if (!descInput.value.trim()) descInput.value = tpl.desc;
            if (tagsInput) tagsInput.value = tpl.tags;

            const matchingCat = allCategories.find(c => c.slug === tpl.categorySlug);
            if (matchingCat && categorySelect) {
                categorySelect.value = matchingCat.id;
            }

            syncCodeToPlayground();
            renderPreview();
            showToast(`Loaded ${tpl.name} template`);
        });
    });

    // 5. Save & Publish Handling
    async function saveComponent(targetStatus) {
        const name = nameInput.value.trim();
        const categoryId = parseInt(categorySelect.value, 10);
        const description = descInput.value.trim();
        const htmlCode = htmlTextarea.value.trim();
        const cssCode = cssTextarea.value.trim();

        if (!name) {
            alert('Please provide a component name.');
            nameInput.focus();
            return;
        }

        if (!htmlCode) {
            alert('Please provide the HTML structure for the component.');
            htmlTextarea.focus();
            return;
        }

        const rawTags = tagsInput.value.trim();
        const tags = rawTags ? rawTags.split(',').map(t => t.trim()) : ['Pure HTML & CSS'];

        const isDl = /^<dl\b/i.test(htmlCode);
        const isList = /^<(ul|ol|dl)\b/i.test(htmlCode);
        const variables = {
            controls: isDl
                ? [
                    { id: 'dlLayout', type: 'select', label: 'DL Style', options: ['Stacked', '2-Col Grid', 'Accent Bar'], default: 'Stacked' },
                    { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 22, unit: 'px', default: 15 },
                    { id: 'bgColor', type: 'color', label: 'Term Color', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: pgColor ? pgColor.value : '#1b1c1a' }
                  ]
                : isList
                ? [
                    { id: 'listType', type: 'select', label: 'List Type', options: ['UL', 'OL', 'Dashed'], default: /^<ol\b/i.test(htmlCode) ? 'OL' : 'UL' },
                    { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 22, unit: 'px', default: 15 },
                    { id: 'gap', type: 'slider', label: 'Item Spacing', min: 4, max: 24, unit: 'px', default: 10 },
                    { id: 'bgColor', type: 'color', label: 'Marker Color', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: pgColor ? pgColor.value : '#1b1c1a' }
                  ]
                : [
                    { id: 'text', type: 'text', label: 'Content Text', default: pgText ? pgText.value : 'Get Started' },
                    { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: pgVariant ? pgVariant.value : 'Filled' },
                    { id: 'size', type: 'select', label: 'Size', options: ['Small', 'Medium', 'Large'], default: 'Medium' },
                    { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 32, unit: 'px', default: pgRadius ? parseInt(pgRadius.value, 10) : 8 },
                    { id: 'padX', type: 'slider', label: 'Padding X', min: 4, max: 64, unit: 'px', default: pgPadX ? parseInt(pgPadX.value, 10) : 32 },
                    { id: 'padY', type: 'slider', label: 'Padding Y', min: 2, max: 32, unit: 'px', default: pgPadY ? parseInt(pgPadY.value, 10) : 12 },
                    { id: 'bgColor', type: 'color', label: 'Color Accent', options: ['#1b1c1a', '#7c3aed', '#059669', '#2563eb', '#ff9a3c'], default: pgColor ? pgColor.value : '#1b1c1a' }
                  ]
        };

        const payload = {
            name,
            category_id: categoryId,
            description,
            html_code: htmlCode,
            css_code: cssCode,
            tags,
            variables,
            status: targetStatus,
            is_featured: featuredInput ? Boolean(featuredInput.checked) : false
        };

        [btnPublish, btnDraft, btnBottomPublish, btnBottomDraft].forEach(b => { if (b) b.disabled = true; });

        try {
            if (isEditMode) {
                await UISNIP_ADMIN_API.updateAdminComponent(editId, payload);
                showToast(`Component "${name}" updated successfully!`);
            } else {
                await UISNIP_ADMIN_API.createAdminComponent(payload);
                showToast(`Component "${name}" created successfully!`);
            }

            setTimeout(() => {
                window.location.href = 'components.html';
            }, 1000);
        } catch (err) {
            console.error('Save component error:', err);
            alert(`Failed to save component: ${err.message}`);
            [btnPublish, btnDraft, btnBottomPublish, btnBottomDraft].forEach(b => { if (b) b.disabled = false; });
        }
    }

    if (btnPublish) btnPublish.addEventListener('click', () => saveComponent('published'));
    if (btnBottomPublish) btnBottomPublish.addEventListener('click', () => saveComponent('published'));
    if (btnDraft) btnDraft.addEventListener('click', () => saveComponent('draft'));
    if (btnBottomDraft) btnBottomDraft.addEventListener('click', () => saveComponent('draft'));

    init();
});
