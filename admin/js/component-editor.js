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

    // Preview & dynamic right sidebar elements
    const previewCanvas = document.getElementById('admin-preview-canvas');
    const injectedStyles = document.getElementById('editor-preview-styles');
    const previewSubtitle = document.getElementById('preview-category-subtitle');
    const playgroundContainer = document.getElementById('dynamic-playground-controls');

    const toast = document.getElementById('admin-toast');
    const toastText = document.getElementById('admin-toast-text');

    let existingComponent = null;
    let allCategories = [];
    let isCodeDirty = false;
    let isMetaDirty = false;

    const TEMPLATES = {
        button: {
            categorySlug: 'buttons',
            name: 'Primary Button',
            desc: 'A clean modern button with smooth hover elevation.',
            tags: 'Pure HTML & CSS, Responsive',
            html: `<button class="uisnip-btn">\n  <span class="btn-text">Get Started</span>\n  <span class="material-symbols-outlined">arrow_forward</span>\n</button>`,
            css: `.uisnip-btn {\n  background-color: #1b1c1a;\n  color: #ffffff;\n  border: none;\n  border-radius: 8px;\n  padding: 12px 32px;\n  font-size: 14px;\n  font-weight: 600;\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  cursor: pointer;\n  transition: all 0.25s ease;\n}\n\n.uisnip-btn:hover {\n  transform: translateY(-2px);\n  box-shadow: 0 6px 20px rgba(0,0,0,0.15);\n}`
        },
        card: {
            categorySlug: 'cards',
            name: 'Modular Card',
            desc: 'Clean responsive card snippet for structured content.',
            tags: 'Pure HTML & CSS, Cards, Responsive',
            html: `<div class="uisnip-card">\n  <span class="card-badge">New</span>\n  <h3 class="card-title">Modular Card</h3>\n  <p class="card-desc">Clean responsive container crafted for scannable content blocks.</p>\n  <button type="button" class="card-action">Learn More</button>\n</div>`,
            css: `.uisnip-card {\n  width: 100%;\n  max-width: 280px;\n  box-sizing: border-box;\n  background-color: #ffffff;\n  color: #1b1c1a;\n  border: 1px solid rgba(27, 28, 26, 0.12);\n  border-radius: 14px;\n  padding: 20px 20px;\n  box-shadow: 0 4px 16px rgba(27, 28, 26, 0.06);\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.uisnip-card .card-badge {\n  align-self: flex-start;\n  padding: 3px 10px;\n  border-radius: 9999px;\n  font-size: 11px;\n  font-weight: 700;\n  background: rgba(27, 28, 26, 0.08);\n  color: #1b1c1a;\n}\n\n.uisnip-card .card-badge:empty {\n  display: none;\n}\n\n.uisnip-card .card-title {\n  margin: 0;\n  font-size: 17px;\n  font-weight: 700;\n}\n\n.uisnip-card .card-desc {\n  margin: 0;\n  font-size: 13px;\n  line-height: 1.5;\n  opacity: 0.72;\n}\n\n.uisnip-card .card-action {\n  margin-top: 4px;\n  align-self: flex-start;\n  padding: 8px 14px;\n  border-radius: 8px;\n  border: none;\n  background: #1b1c1a;\n  color: #ffffff;\n  font-size: 12px;\n  font-weight: 600;\n  cursor: pointer;\n}`
        },
        navigation: {
            categorySlug: 'navigation',
            name: 'Floating Navigation Dock',
            desc: 'Interactive floating icon dock with active state highlight.',
            tags: 'Pure HTML & CSS, Navigation',
            html: `<div class="uisnip-dock">\n  <button type="button" class="dock-item active" title="Home"><span class="material-symbols-outlined">home</span></button>\n  <button type="button" class="dock-item" title="Search"><span class="material-symbols-outlined">search</span></button>\n  <button type="button" class="dock-item" title="Components"><span class="material-symbols-outlined">widgets</span></button>\n  <button type="button" class="dock-item" title="Settings"><span class="material-symbols-outlined">settings</span></button>\n</div>`,
            css: `.uisnip-dock {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 14px;\n  background: rgba(255, 255, 255, 0.92);\n  border: 1px solid rgba(27, 28, 26, 0.12);\n  border-radius: 28px;\n  box-shadow: 0 8px 20px rgba(27, 28, 26, 0.08);\n}\n\n.dock-item {\n  width: 38px;\n  height: 38px;\n  border-radius: 50%;\n  border: none;\n  background: transparent;\n  color: #6b7280;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  transition: all 0.2s ease;\n}\n\n.dock-item:hover {\n  color: #1b1c1a;\n  background: #f3f4f6;\n}\n\n.dock-item.active {\n  background: #1b1c1a;\n  color: #ffffff;\n}`
        },
        input: {
            categorySlug: 'inputs',
            name: 'Modern Floating Input',
            desc: 'Accessible form input with integrated icon and focus ring.',
            tags: 'Pure HTML & CSS, Forms, Accessible',
            html: `<div class="uisnip-input-group">\n  <label class="uisnip-input-label">Email Address</label>\n  <div class="input-wrapper">\n    <span class="material-symbols-outlined input-icon">mail</span>\n    <input type="text" class="uisnip-input" placeholder="you@domain.com">\n  </div>\n</div>`,
            css: `.uisnip-input-group {\n  width: 100%;\n  max-width: 280px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  box-sizing: border-box;\n}\n\n.uisnip-input-label {\n  font-size: 13px;\n  font-weight: 600;\n  color: #374151;\n}\n\n.input-wrapper {\n  position: relative;\n  display: flex;\n  align-items: center;\n}\n\n.input-icon {\n  position: absolute;\n  left: 14px;\n  font-size: 18px;\n  color: #9ca3af;\n  pointer-events: none;\n}\n\n.uisnip-input {\n  width: 100%;\n  box-sizing: border-box;\n  padding: 12px 14px 12px 42px;\n  border: 1px solid #d1d5db;\n  border-radius: 10px;\n  font-size: 14px;\n  color: #111827;\n  outline: none;\n  background: #ffffff;\n  transition: all 0.2s ease;\n}\n\n.uisnip-input:focus {\n  border-color: #7c3aed;\n  box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.15);\n}`
        },
        loader: {
            categorySlug: 'feedback-loaders',
            name: 'Minimal Progress Stepper',
            desc: 'Linear progress indicator with status label.',
            tags: 'Pure HTML & CSS, Progress, Feedback',
            html: `<div class="uisnip-stepper">\n  <div class="stepper-bar">\n    <div class="stepper-progress"></div>\n  </div>\n  <div class="stepper-text">PROCESSING... 67%</div>\n</div>`,
            css: `.uisnip-stepper {\n  width: 100%;\n  max-width: 268px;\n  box-sizing: border-box;\n  background: #18181b;\n  padding: 18px 20px;\n  border-radius: 12px;\n  border: 1px solid #27272a;\n}\n\n.stepper-bar {\n  height: 6px;\n  background: #27272a;\n  border-radius: 9999px;\n  overflow: hidden;\n  margin-bottom: 10px;\n}\n\n.stepper-progress {\n  width: 67%;\n  height: 100%;\n  background: #8b5cf6;\n  border-radius: 9999px;\n}\n\n.stepper-text {\n  font-size: 11px;\n  letter-spacing: 0.1em;\n  font-weight: 700;\n  color: #a1a1aa;\n  font-family: monospace;\n}`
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

    const CATEGORY_DEFAULT_TEMPLATE = {
        'buttons': 'button',
        'cards': 'card',
        'navigation': 'navigation',
        'inputs': 'input',
        'feedback-loaders': 'loader',
        'lists': 'ul'
    };

    function buildCustomCategoryTemplate(cat) {
        const title = (cat && cat.name) ? cat.name : 'Custom Snippet';
        const slug = (cat && cat.slug) ? cat.slug : 'custom';
        return {
            categorySlug: slug,
            name: `${title} Snippet`,
            desc: `Reusable ${title.toLowerCase()} UI snippet.`,
            tags: `Pure HTML & CSS, ${title}`,
            html: `<div class="uisnip-snippet">\n  <h3 class="card-title">${title}</h3>\n  <p class="snippet-copy">Customize markup and styles in the editor or playground.</p>\n</div>`,
            css: `.uisnip-snippet {\n  width: 100%;\n  max-width: 280px;\n  box-sizing: border-box;\n  background-color: #ffffff;\n  color: #1b1c1a;\n  border: 1px solid rgba(27, 28, 26, 0.12);\n  border-radius: 12px;\n  padding: 18px 20px;\n}\n\n.uisnip-snippet .card-title {\n  margin: 0 0 6px 0;\n  font-size: 16px;\n  font-weight: 700;\n}\n\n.uisnip-snippet .snippet-copy {\n  margin: 0;\n  font-size: 13px;\n  line-height: 1.5;\n  opacity: 0.75;\n}`
        };
    }

    function showToast(message) {
        if (!toast) return;
        toastText.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    function normalizeHex(hex) {
        if (!hex) return '#1b1c1a';
        const h = String(hex).trim();
        if (/^#[0-9a-fA-F]{3}$/.test(h)) {
            return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`.toLowerCase();
        }
        return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toLowerCase() : '#1b1c1a';
    }

    function hexToRgba(hex, alpha) {
        const clean = normalizeHex(hex).slice(1);
        const num = parseInt(clean, 16);
        return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
    }

    function getSelectedCategory() {
        const id = categorySelect ? String(categorySelect.value) : '';
        return allCategories.find(c => String(c.id) === id) || null;
    }

    function getEditorProfile() {
        const cat = getSelectedCategory();
        const slug = cat ? cat.slug : 'buttons';
        const html = (htmlTextarea?.value || '').trim();

        if (slug === 'lists' || /^<(ul|ol|dl)\b/i.test(html)) {
            if (/^<dl\b/i.test(html)) return 'dl';
            return 'list';
        }
        if (slug === 'inputs' || /uisnip-input/.test(html)) return 'input';
        if (slug === 'feedback-loaders' || /uisnip-stepper/.test(html)) return 'loader';
        if (slug === 'navigation' || /uisnip-dock/.test(html)) return 'navigation';
        if (slug === 'cards' || /uisnip-card/.test(html)) return 'card';
        if (slug === 'buttons') return 'button';
        return 'card';
    }

    function getProfileConfig(profile) {
        const configs = {
            button: {
                textLabel: 'Button Text',
                variantLabel: 'Variant',
                variantOptions: ['Filled', 'Outline', 'Ghost'],
                colorLabel: 'Theme Color',
                defaultColor: '#1b1c1a',
                sliders: [
                    { id: 'pg-var-radius', valId: 'pg-val-radius', label: 'Border Radius', min: 0, max: 32, value: 8, unit: 'px' },
                    { id: 'pg-var-padx', valId: 'pg-val-padx', label: 'Padding X', min: 4, max: 64, value: 32, unit: 'px' },
                    { id: 'pg-var-pady', valId: 'pg-val-pady', label: 'Padding Y', min: 2, max: 32, value: 12, unit: 'px' }
                ]
            },
            card: {
                textControls: [
                    { id: 'pg-var-text', label: 'Card Title', placeholder: 'Card heading' },
                    { id: 'pg-var-badge', label: 'Badge Text', placeholder: 'Blank to hide' }
                ],
                variantLabel: 'Card Style',
                variantOptions: ['Default', 'Elevated', 'Tinted'],
                colorLabel: 'Accent Color',
                defaultColor: '#1b1c1a',
                sliders: [
                    { id: 'pg-var-radius', valId: 'pg-val-radius', label: 'Border Radius', min: 0, max: 32, value: 14, unit: 'px' },
                    { id: 'pg-var-padx', valId: 'pg-val-padx', label: 'Padding X', min: 8, max: 40, value: 20, unit: 'px' },
                    { id: 'pg-var-pady', valId: 'pg-val-pady', label: 'Padding Y', min: 8, max: 40, value: 20, unit: 'px' }
                ]
            },
            navigation: {
                textLabel: null,
                variantLabel: 'Style',
                variantOptions: ['Filled', 'Outline', 'Ghost'],
                colorLabel: 'Active Accent',
                defaultColor: '#1b1c1a',
                sliders: [
                    { id: 'pg-var-radius', valId: 'pg-val-radius', label: 'Border Radius', min: 0, max: 48, value: 28, unit: 'px' },
                    { id: 'pg-var-padx', valId: 'pg-val-padx', label: 'Padding X', min: 6, max: 32, value: 14, unit: 'px' },
                    { id: 'pg-var-pady', valId: 'pg-val-pady', label: 'Padding Y', min: 4, max: 24, value: 8, unit: 'px' }
                ]
            },
            input: {
                textControls: [
                    { id: 'pg-var-text', label: 'Label Text', placeholder: 'Input label' },
                    { id: 'pg-var-placeholder', label: 'Placeholder', placeholder: 'Input placeholder' }
                ],
                variantLabel: null,
                colorLabel: 'Focus Glow Color',
                defaultColor: '#7c3aed',
                sliders: [
                    { id: 'pg-var-radius', valId: 'pg-val-radius', label: 'Border Radius', min: 0, max: 24, value: 10, unit: 'px' },
                    { id: 'pg-var-padx', valId: 'pg-val-padx', label: 'Padding X', min: 10, max: 36, value: 14, unit: 'px' },
                    { id: 'pg-var-pady', valId: 'pg-val-pady', label: 'Padding Y', min: 8, max: 20, value: 12, unit: 'px' }
                ]
            },
            loader: {
                textLabel: 'Status Label',
                variantLabel: null,
                colorLabel: 'Progress Accent',
                defaultColor: '#8b5cf6',
                sliders: [
                    { id: 'pg-var-radius', valId: 'pg-val-radius', label: 'Border Radius', min: 0, max: 24, value: 12, unit: 'px' },
                    { id: 'pg-var-padx', valId: 'pg-val-padx', label: 'Padding X', min: 12, max: 36, value: 20, unit: 'px' },
                    { id: 'pg-var-pady', valId: 'pg-val-pady', label: 'Padding Y', min: 10, max: 32, value: 18, unit: 'px' }
                ]
            },
            list: {
                textLabel: null,
                variantLabel: 'List Type',
                variantOptions: ['UL', 'OL', 'Dashed'],
                colorLabel: 'Marker Color',
                defaultColor: '#1b1c1a',
                sliders: [
                    { id: 'pg-var-fontsize', valId: 'pg-val-fontsize', label: 'Font Size', min: 12, max: 22, value: 15, unit: 'px' },
                    { id: 'pg-var-gap', valId: 'pg-val-gap', label: 'Item Spacing', min: 4, max: 24, value: 10, unit: 'px' }
                ]
            },
            dl: {
                textLabel: null,
                variantLabel: 'DL Style',
                variantOptions: ['Stacked', '2-Col Grid', 'Accent Bar'],
                colorLabel: 'Term Color',
                defaultColor: '#1b1c1a',
                sliders: [
                    { id: 'pg-var-fontsize', valId: 'pg-val-fontsize', label: 'Font Size', min: 12, max: 22, value: 15, unit: 'px' }
                ]
            }
        };
        return configs[profile] || configs.card;
    }

    function renderPlaygroundControls() {
        if (!playgroundContainer) return;

        const profile = getEditorProfile();
        const cfg = getProfileConfig(profile);
        const cat = getSelectedCategory();
        if (previewSubtitle) {
            previewSubtitle.textContent = cat ? `Interactive ${cat.name} preview` : 'Interactive real-time preview';
        }

        const sections = [];

        const textControls = cfg.textControls || (cfg.textLabel ? [{ id: 'pg-var-text', label: cfg.textLabel, placeholder: '' }] : []);
        if (textControls.length > 0) {
            const rowsHtml = textControls.map(tc => `
                <div class="config-row">
                    <div class="config-label">${tc.label}</div>
                    <input type="text" id="${tc.id}" class="form-input" style="width: 140px;" placeholder="${tc.placeholder || ''}" value="">
                </div>
            `).join('');
            sections.push(`
                <div class="config-section">
                    <h4>Content Variable</h4>
                    ${rowsHtml}
                </div>
            `);
        }

        const appearanceRows = [];
        if (cfg.variantLabel && cfg.variantOptions) {
            const optsHtml = cfg.variantOptions.map(o => `<option value="${o}">${o}</option>`).join('');
            appearanceRows.push(`
                <div class="config-row">
                    <div class="config-label">${cfg.variantLabel}</div>
                    <select id="pg-var-variant" class="form-select" style="width: 140px;">${optsHtml}</select>
                </div>
            `);
        }
        if (cfg.colorLabel) {
            appearanceRows.push(`
                <div class="config-row">
                    <div class="config-label">${cfg.colorLabel}</div>
                    <input type="color" id="pg-var-color" value="${cfg.defaultColor}" style="border: 1px solid var(--admin-border); width: 38px; height: 32px; cursor: pointer; border-radius: 8px; padding: 2px; background: #ffffff;">
                </div>
            `);
        }
        if (appearanceRows.length > 0) {
            sections.push(`
                <div class="config-section">
                    <h4>Appearance</h4>
                    ${appearanceRows.join('')}
                </div>
            `);
        }

        if (cfg.sliders && cfg.sliders.length > 0) {
            const sliderRows = cfg.sliders.map(s => `
                <div class="config-row">
                    <div class="config-label">${s.label}</div>
                    <div style="display: flex; align-items: center; gap: 8px; width: 140px;">
                        <input type="range" id="${s.id}" min="${s.min}" max="${s.max}" value="${s.value}" style="width: 100%;">
                        <span id="${s.valId}" style="font-size: 11px; font-family: monospace; background: var(--admin-surface); border: 1px solid var(--admin-border); padding: 2px 6px; border-radius: 6px; min-width: 34px; text-align: center;">${s.value}${s.unit}</span>
                    </div>
                </div>
            `).join('');
            sections.push(`
                <div class="config-section">
                    <h4>${profile === 'list' || profile === 'dl' ? 'Typography & Spacing' : 'Spacing & Radius'}</h4>
                    ${sliderRows}
                </div>
            `);
        }

        playgroundContainer.innerHTML = sections.join('');
        playgroundContainer.dataset.profile = profile;
        bindPlaygroundEvents(profile);
    }

    // Update a CSS property inside the matching rule block (defaults to first rule)
    function updateCssRule(updates, selectorRegex = null) {
        const css = cssTextarea.value;
        const ruleRegex = selectorRegex
            ? new RegExp(`(${selectorRegex}[^{}]*\\{)([\\s\\S]*?)(\\})`, 'i')
            : /([^{}]+\{)([\s\S]*?)(\})/;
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

    function setSliderControl(id, valId, val) {
        const el = document.getElementById(id);
        const span = document.getElementById(valId);
        if (!el || val === undefined || val === null) return;
        const num = parseInt(val, 10);
        if (Number.isNaN(num)) return;
        el.value = Math.min(Math.max(num, parseInt(el.min, 10)), parseInt(el.max, 10));
        if (span) span.textContent = `${num}px`;
    }

    // Read CSS & HTML textareas -> update currently mounted Playground controls
    function syncCodeToPlayground() {
        const profile = getEditorProfile();
        if (!playgroundContainer || playgroundContainer.dataset.profile !== profile) {
            renderPlaygroundControls();
        }

        const css = cssTextarea.value;
        const targetRuleRegex = profile === 'input' ? /\.uisnip-input\s*\{([\s\S]*?)\}/ : /[^{}]+\{([\s\S]*?)\}/;
        const ruleMatch = css.match(targetRuleRegex) || css.match(/[^{}]+\{([\s\S]*?)\}/);

        const pgText = document.getElementById('pg-var-text');
        const pgBadge = document.getElementById('pg-var-badge');
        const pgPlaceholder = document.getElementById('pg-var-placeholder');
        const pgVariant = document.getElementById('pg-var-variant');
        const pgColor = document.getElementById('pg-var-color');

        if (ruleMatch) {
            const body = ruleMatch[1];

            const radiusMatch = body.match(/border-radius\s*:\s*(\d+)px/i);
            if (radiusMatch) setSliderControl('pg-var-radius', 'pg-val-radius', radiusMatch[1]);

            const padFourMatch = body.match(/padding\s*:\s*(\d+)px\s+(\d+)px\s+\d+px\s+\d+px/i);
            const padTwoMatch = !padFourMatch && body.match(/padding\s*:\s*(\d+)px\s+(\d+)px/i);
            const padOneMatch = !padFourMatch && !padTwoMatch && body.match(/padding\s*:\s*(\d+)px\s*;/i);

            if (padFourMatch) {
                setSliderControl('pg-var-pady', 'pg-val-pady', padFourMatch[1]);
                setSliderControl('pg-var-padx', 'pg-val-padx', padFourMatch[2]);
            } else if (padTwoMatch) {
                setSliderControl('pg-var-pady', 'pg-val-pady', padTwoMatch[1]);
                setSliderControl('pg-var-padx', 'pg-val-padx', padTwoMatch[2]);
            } else if (padOneMatch) {
                setSliderControl('pg-var-pady', 'pg-val-pady', padOneMatch[1]);
                setSliderControl('pg-var-padx', 'pg-val-padx', padOneMatch[1]);
            }

            if (profile === 'list' || profile === 'dl') {
                const fontMatch = body.match(/font-size\s*:\s*(\d+)px/i);
                const gapMatch = body.match(/\bgap\s*:\s*(\d+)px/i);
                if (fontMatch) setSliderControl('pg-var-fontsize', 'pg-val-fontsize', fontMatch[1]);
                if (gapMatch) setSliderControl('pg-var-gap', 'pg-val-gap', gapMatch[1]);
            }

            if (pgColor) {
                let hexMatch = null;
                if (profile === 'card') {
                    hexMatch = css.match(/\.card-action\s*\{[\s\S]*?(?:background-color|background)\s*:\s*(#[0-9a-fA-F]{3,6})/i) ||
                        css.match(/\.card-badge\s*\{[\s\S]*?\bcolor\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                } else if (profile === 'input') {
                    hexMatch = css.match(/\.uisnip-input:focus\s*\{[\s\S]*?border-color\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                } else if (profile === 'loader') {
                    hexMatch = css.match(/\.stepper-progress\s*\{[\s\S]*?background\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                } else if (profile === 'navigation') {
                    hexMatch = css.match(/\.dock-item\.active\s*\{[\s\S]*?(?:background-color|background)\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                } else if (profile === 'list') {
                    hexMatch = css.match(/(?:::before|::marker|\.list-badge)\s*\{[\s\S]*?(?:background|color)\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                } else if (profile === 'dl') {
                    hexMatch = css.match(/\bdt\s*\{[\s\S]*?color\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                } else {
                    const bgMatch = body.match(/(?:background-color|background)\s*:\s*([^;\n]+)/i);
                    const colorMatch = body.match(/(?:^|\n|;)\s*color\s*:\s*(#[0-9a-fA-F]{3,6})/i);
                    const borderMatch = body.match(/(?:^|\n|;)\s*border\s*:\s*([^;\n]+)/i);
                    if (bgMatch && bgMatch[1].trim().toLowerCase() === 'transparent') {
                        if (pgVariant) pgVariant.value = borderMatch && borderMatch[1].trim().toLowerCase() === 'none' ? 'Ghost' : 'Outline';
                        hexMatch = colorMatch;
                    } else {
                        if (pgVariant) pgVariant.value = 'Filled';
                        hexMatch = bgMatch && bgMatch[1].match(/(#[0-9a-fA-F]{3,6})/);
                    }
                }
                if (hexMatch) pgColor.value = normalizeHex(hexMatch[1]);
            }

            if (pgVariant) {
                if (profile === 'list') {
                    if (/^<ol\b/i.test(htmlTextarea.value.trim())) pgVariant.value = 'OL';
                    else if (/::before/.test(css)) pgVariant.value = 'Dashed';
                    else pgVariant.value = 'UL';
                } else if (profile === 'dl') {
                    if (/display\s*:\s*grid/i.test(css)) pgVariant.value = '2-Col Grid';
                    else if (/border-left\s*:/i.test(css)) pgVariant.value = 'Accent Bar';
                    else pgVariant.value = 'Stacked';
                } else if (profile === 'card') {
                    const bgVal = (body.match(/background-color\s*:\s*([^;\n]+)/i) || [])[1] || '';
                    const shadowVal = (body.match(/box-shadow\s*:\s*([^;\n]+)/i) || [])[1] || '';
                    if (/rgba/i.test(bgVal) || !/^#fff/i.test(bgVal.trim())) pgVariant.value = 'Tinted';
                    else if (shadowVal.includes('12px') || shadowVal.includes('24px') || shadowVal.includes('20px')) pgVariant.value = 'Elevated';
                    else pgVariant.value = 'Default';
                }
            }
        }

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

        if (pgBadge) {
            const badgeMatch = htmlTextarea.value.match(/<span class="card-badge">([^<]*)<\/span>/);
            pgBadge.value = badgeMatch ? badgeMatch[1] : '';
        }

        if (pgPlaceholder) {
            const phMatch = htmlTextarea.value.match(/<(?:input|textarea)\b[^>]*?\bplaceholder\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
            const rawPh = phMatch ? (phMatch[1] !== undefined ? phMatch[1] : phMatch[2]) : '';
            pgPlaceholder.value = rawPh
                .replace(/&quot;/g, '"')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&amp;/g, '&');
        }
    }

    function bindPlaygroundEvents(profile) {
        const pgText = document.getElementById('pg-var-text');
        const pgBadge = document.getElementById('pg-var-badge');
        const pgPlaceholder = document.getElementById('pg-var-placeholder');
        const pgVariant = document.getElementById('pg-var-variant');
        const pgColor = document.getElementById('pg-var-color');
        const pgRadius = document.getElementById('pg-var-radius');
        const pgPadX = document.getElementById('pg-var-padx');
        const pgPadY = document.getElementById('pg-var-pady');
        const pgFontSize = document.getElementById('pg-var-fontsize');
        const pgGap = document.getElementById('pg-var-gap');

        if (pgText) {
            pgText.addEventListener('input', (e) => {
                const customText = e.target.value;
                let htmlMarkup = htmlTextarea.value;
                let updated = false;

                [
                    /(<span class="btn-text">)([^<]*)(<\/span>)/g,
                    /(<h3 class="card-title">)([^<]*)(<\/h3>)/g,
                    /(<label class="uisnip-input-label">)([^<]*)(<\/label>)/g,
                    /(<div class="stepper-text">)([^<]*)(<\/div>)/g
                ].forEach(pat => {
                    if (pat.test(htmlMarkup)) {
                        htmlMarkup = htmlMarkup.replace(pat, (m, open, _old, close) => `${open}${customText}${close}`);
                        updated = true;
                    }
                });

                if (!updated && /^(\s*<[a-zA-Z0-9\-]+[^>]*>)([^<]*)(<\/[a-zA-Z0-9\-]+>\s*)$/.test(htmlMarkup)) {
                    htmlMarkup = htmlMarkup.replace(
                        /^(\s*<[a-zA-Z0-9\-]+[^>]*>)([^<]*)(<\/[a-zA-Z0-9\-]+>\s*)$/,
                        (m, open, _old, close) => `${open}${customText}${close}`
                    );
                }

                htmlTextarea.value = htmlMarkup;
                renderPreview();
            });
        }

        if (pgBadge) {
            pgBadge.addEventListener('input', (e) => {
                const badgeText = e.target.value;
                let htmlMarkup = htmlTextarea.value;
                if (/(<span class="card-badge">)([^<]*)(<\/span>)/.test(htmlMarkup)) {
                    htmlMarkup = htmlMarkup.replace(
                        /(<span class="card-badge">)([^<]*)(<\/span>)/g,
                        (m, open, _old, close) => `${open}${badgeText}${close}`
                    );
                    htmlTextarea.value = htmlMarkup;
                    renderPreview();
                }
            });
        }

        if (pgPlaceholder) {
            pgPlaceholder.addEventListener('input', (e) => {
                const escaped = e.target.value
                    .replace(/&/g, '&amp;')
                    .replace(/"/g, '&quot;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;');
                let htmlMarkup = htmlTextarea.value;
                if (/<(?:input|textarea)\b[^>]*?\bplaceholder\s*=\s*(?:"[^"]*"|'[^']*')/i.test(htmlMarkup)) {
                    htmlMarkup = htmlMarkup.replace(
                        /(<(?:input|textarea)\b[^>]*?\bplaceholder\s*=\s*)(?:"[^"]*"|'[^']*')/i,
                        `$1"${escaped}"`
                    );
                } else {
                    htmlMarkup = htmlMarkup.replace(
                        /(<(?:input|textarea)\b[^>]*?)(\s*\/?>)/i,
                        `$1 placeholder="${escaped}"$2`
                    );
                }
                htmlTextarea.value = htmlMarkup;
                renderPreview();
            });
        }

        const applyAppearance = () => {
            const color = normalizeHex(pgColor ? pgColor.value : '#1b1c1a');
            const variant = pgVariant ? pgVariant.value : '';

            if (profile === 'card') {
                if (/\.card-badge\s*\{/.test(cssTextarea.value)) {
                    updateCssRule({ background: hexToRgba(color, 0.12), color }, '\\.uisnip-card\\s+\\.card-badge');
                }
                if (/\.card-action\s*\{/.test(cssTextarea.value)) {
                    updateCssRule({ background: color, color: color === '#ffffff' ? '#1b1c1a' : '#ffffff' }, '\\.uisnip-card\\s+\\.card-action');
                }
                if (variant === 'Elevated') {
                    updateCssRule({
                        'background-color': '#ffffff',
                        'border': '1px solid rgba(27, 28, 26, 0.08)',
                        'box-shadow': '0 12px 28px rgba(27, 28, 26, 0.12)'
                    });
                } else if (variant === 'Tinted') {
                    updateCssRule({
                        'background-color': hexToRgba(color, 0.06),
                        'border': `1px solid ${hexToRgba(color, 0.25)}`,
                        'box-shadow': 'none'
                    });
                } else {
                    updateCssRule({
                        'background-color': '#ffffff',
                        'border': '1px solid rgba(27, 28, 26, 0.12)',
                        'box-shadow': '0 4px 16px rgba(27, 28, 26, 0.06)'
                    });
                }
            } else if (profile === 'input') {
                if (/\.uisnip-input:focus\s*\{/.test(cssTextarea.value)) {
                    updateCssRule({
                        'border-color': color,
                        'box-shadow': `0 0 0 4px ${hexToRgba(color, 0.15)}`
                    }, '\\.uisnip-input:focus');
                } else {
                    updateCssRule({ 'border-color': color });
                }
            } else if (profile === 'loader') {
                if (/\.stepper-progress\s*\{/.test(cssTextarea.value)) {
                    updateCssRule({ background: color }, '\\.stepper-progress');
                } else {
                    updateCssRule({ 'background-color': color });
                }
            } else if (profile === 'navigation') {
                if (/\.dock-item\.active\s*\{/.test(cssTextarea.value)) {
                    updateCssRule({ background: color, color: color === '#ffffff' ? '#1b1c1a' : '#ffffff' }, '\\.dock-item\\.active');
                }
                if (variant === 'Outline') {
                    updateCssRule({ background: 'transparent', border: `2px solid ${color}` });
                } else if (variant === 'Ghost') {
                    updateCssRule({ background: 'transparent', border: 'none' });
                } else {
                    updateCssRule({ background: 'rgba(255, 255, 255, 0.92)', border: '1px solid rgba(27, 28, 26, 0.12)' });
                }
            } else if (profile === 'list') {
                const targetTag = variant === 'OL' ? 'ol' : 'ul';
                htmlTextarea.value = htmlTextarea.value
                    .replace(/^(\s*)<(ul|ol)\b/i, `$1<${targetTag}`)
                    .replace(/<\/(ul|ol)>(\s*)$/i, `</${targetTag}>$2`);

                if (variant === 'Dashed') {
                    updateCssRule({ 'list-style-type': 'none', 'padding-left': '0' });
                    if (!/::before/.test(cssTextarea.value)) {
                        cssTextarea.value += `\n\n.uisnip-list li {\n  position: relative;\n  padding-left: 20px;\n}\n\n.uisnip-list li::before {\n  content: "—";\n  position: absolute;\n  left: 0;\n  color: ${color};\n  font-weight: 700;\n}`;
                    } else {
                        updateCssRule({ color }, '::before');
                    }
                } else {
                    const markerStyle = variant === 'OL' ? 'decimal' : 'disc';
                    cssTextarea.value = cssTextarea.value.replace(/\n*[^\n{}]*li(?:::before|\s*\{\s*position:\s*relative;[\s\S]*?\})[\s\S]*?(?=\n\n|$)/g, '');
                    updateCssRule({ 'list-style-type': markerStyle, 'padding-left': '22px' });
                    if (/::marker/.test(cssTextarea.value)) {
                        updateCssRule({ color }, '::marker');
                    }
                }
            } else if (profile === 'dl') {
                if (variant === '2-Col Grid') {
                    updateCssRule({ display: 'grid', 'grid-template-columns': 'minmax(120px, auto) 1fr', gap: '8px 18px' });
                } else if (variant === 'Accent Bar') {
                    updateCssRule({ display: 'flex', 'flex-direction': 'column' });
                    if (/\.uisnip-dl\s+dt/.test(cssTextarea.value)) {
                        updateCssRule({ color, 'border-left': `3px solid ${color}`, 'padding-left': '12px' }, '\\.uisnip-dl\\s+dt');
                    }
                } else {
                    updateCssRule({ display: 'flex', 'flex-direction': 'column' });
                    if (/\.uisnip-dl\s+dt/.test(cssTextarea.value)) {
                        updateCssRule({ color }, '\\.uisnip-dl\\s+dt');
                    }
                }
                if (/\.uisnip-dl\s+dt/.test(cssTextarea.value)) {
                    updateCssRule({ color }, '\\.uisnip-dl\\s+dt');
                }
            } else {
                if (variant === 'Outline') {
                    updateCssRule({ 'background-color': 'transparent', color, border: `2px solid ${color}` });
                } else if (variant === 'Ghost') {
                    updateCssRule({ 'background-color': 'transparent', color, border: 'none' });
                } else {
                    updateCssRule({
                        'background-color': color,
                        color: color === '#ffffff' ? '#1b1c1a' : '#ffffff',
                        border: 'none'
                    });
                }
            }
            renderPreview();
        };

        if (pgVariant) pgVariant.addEventListener('change', applyAppearance);
        if (pgColor) pgColor.addEventListener('input', applyAppearance);

        if (pgRadius) {
            pgRadius.addEventListener('input', (e) => {
                const span = document.getElementById('pg-val-radius');
                if (span) span.textContent = `${e.target.value}px`;
                const sel = profile === 'input' && /\.uisnip-input\s*\{/.test(cssTextarea.value) ? '\\.uisnip-input' : null;
                updateCssRule({ 'border-radius': `${e.target.value}px` }, sel);
                renderPreview();
            });
        }

        const applyPadding = () => {
            const padY = pgPadY ? parseInt(pgPadY.value, 10) : 12;
            const padX = pgPadX ? parseInt(pgPadX.value, 10) : 20;
            const spanY = document.getElementById('pg-val-pady');
            const spanX = document.getElementById('pg-val-padx');
            if (spanY) spanY.textContent = `${padY}px`;
            if (spanX) spanX.textContent = `${padX}px`;

            if (profile === 'input' && /\.uisnip-input\s*\{/.test(cssTextarea.value)) {
                const hasIcon = /\.input-icon\s*\{/.test(cssTextarea.value);
                const padLeft = hasIcon ? padX + 28 : padX;
                updateCssRule({ padding: `${padY}px ${padX}px ${padY}px ${padLeft}px` }, '\\.uisnip-input');
                if (hasIcon) updateCssRule({ left: `${padX}px` }, '\\.input-icon');
            } else {
                updateCssRule({ padding: `${padY}px ${padX}px` });
            }
            renderPreview();
        };

        if (pgPadX) pgPadX.addEventListener('input', applyPadding);
        if (pgPadY) pgPadY.addEventListener('input', applyPadding);

        if (pgFontSize) {
            pgFontSize.addEventListener('input', (e) => {
                const span = document.getElementById('pg-val-fontsize');
                if (span) span.textContent = `${e.target.value}px`;
                updateCssRule({ 'font-size': `${e.target.value}px` });
                renderPreview();
            });
        }

        if (pgGap) {
            pgGap.addEventListener('input', (e) => {
                const span = document.getElementById('pg-val-gap');
                if (span) span.textContent = `${e.target.value}px`;
                updateCssRule({ gap: `${e.target.value}px` });
                renderPreview();
            });
        }
    }

    function applyTemplate(tpl, { selectCategory = false } = {}) {
        if (!tpl) return;
        htmlTextarea.value = tpl.html;
        cssTextarea.value = tpl.css;
        isCodeDirty = false;

        if (!isMetaDirty) {
            if (nameInput && !nameInput.value.trim()) nameInput.placeholder = `e.g. ${tpl.name}`;
            if (tagsInput) tagsInput.value = tpl.tags;
        }

        if (selectCategory && categorySelect) {
            const matchingCat = allCategories.find(c => c.slug === tpl.categorySlug);
            if (matchingCat) categorySelect.value = matchingCat.id;
        }

        renderPlaygroundControls();
        syncCodeToPlayground();
        renderPreview();
    }

    function applyTemplateForSelectedCategory() {
        const cat = getSelectedCategory();
        if (!cat) return;
        const tplKey = CATEGORY_DEFAULT_TEMPLATE[cat.slug];
        const tpl = tplKey ? TEMPLATES[tplKey] : buildCustomCategoryTemplate(cat);
        applyTemplate(tpl);
    }

    function renderPreview() {
        if (!previewCanvas || !injectedStyles) return;
        injectedStyles.textContent = cssTextarea.value;
        previewCanvas.innerHTML = htmlTextarea.value;
    }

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
                const requestedCat = urlParams.get('category');
                if (requestedCat) {
                    const matched = allCategories.find(c => String(c.id) === requestedCat || c.slug === requestedCat);
                    if (matched) categorySelect.value = matched.id;
                }
                applyTemplateForSelectedCategory();
            }
        } catch (err) {
            console.error('Initialization error:', err);
            alert(`Error loading data: ${err.message}`);
        }
    }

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
            isCodeDirty = true;

            renderPlaygroundControls();
            syncCodeToPlayground();
            renderPreview();
        } catch (err) {
            console.error('Failed to load component for editing:', err);
            alert(`Failed to load component: ${err.message}`);
        }
    }

    // Category changes update the starter template (if user hasn't typed custom code) and right-side editor controls
    if (categorySelect) {
        categorySelect.addEventListener('change', () => {
            if (!isEditMode && !isCodeDirty) {
                applyTemplateForSelectedCategory();
            } else {
                renderPlaygroundControls();
                syncCodeToPlayground();
                renderPreview();
            }
        });
    }

    if (tagsInput) tagsInput.addEventListener('input', () => { isMetaDirty = true; });
    htmlTextarea.addEventListener('input', () => {
        isCodeDirty = true;
        syncCodeToPlayground();
        renderPreview();
    });
    cssTextarea.addEventListener('input', () => {
        isCodeDirty = true;
        syncCodeToPlayground();
        renderPreview();
    });

    // Quick Template Presets
    document.querySelectorAll('.btn-template-preset[data-template]').forEach(btn => {
        btn.addEventListener('click', () => {
            const tpl = TEMPLATES[btn.getAttribute('data-template')];
            if (!tpl) return;
            applyTemplate(tpl, { selectCategory: true });
            showToast(`Loaded ${tpl.name} template`);
        });
    });

    function buildSavedControlsSchema() {
        const profile = getEditorProfile();
        const pgText = document.getElementById('pg-var-text');
        const pgBadge = document.getElementById('pg-var-badge');
        const pgPlaceholder = document.getElementById('pg-var-placeholder');
        const pgVariant = document.getElementById('pg-var-variant');
        const pgColor = document.getElementById('pg-var-color');
        const pgRadius = document.getElementById('pg-var-radius');
        const pgPadX = document.getElementById('pg-var-padx');
        const pgPadY = document.getElementById('pg-var-pady');
        const pgFontSize = document.getElementById('pg-var-fontsize');
        const pgGap = document.getElementById('pg-var-gap');

        const colorDefault = pgColor ? pgColor.value : '#1b1c1a';

        if (profile === 'dl') {
            return {
                controls: [
                    { id: 'dlLayout', type: 'select', label: 'DL Style', options: ['Stacked', '2-Col Grid', 'Accent Bar'], default: pgVariant ? pgVariant.value : 'Stacked' },
                    { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 22, unit: 'px', default: pgFontSize ? parseInt(pgFontSize.value, 10) : 15 },
                    { id: 'bgColor', type: 'color', label: 'Term Color', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: colorDefault }
                ]
            };
        }
        if (profile === 'list') {
            return {
                controls: [
                    { id: 'listType', type: 'select', label: 'List Type', options: ['UL', 'OL', 'Dashed'], default: pgVariant ? pgVariant.value : 'UL' },
                    { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 22, unit: 'px', default: pgFontSize ? parseInt(pgFontSize.value, 10) : 15 },
                    { id: 'gap', type: 'slider', label: 'Item Spacing', min: 4, max: 24, unit: 'px', default: pgGap ? parseInt(pgGap.value, 10) : 10 },
                    { id: 'bgColor', type: 'color', label: 'Marker Color', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: colorDefault }
                ]
            };
        }
        if (profile === 'input') {
            return {
                controls: [
                    { id: 'text', type: 'text', label: 'Label Text', default: pgText ? pgText.value : 'Email Address' },
                    { id: 'placeholder', type: 'text', label: 'Placeholder', default: pgPlaceholder ? pgPlaceholder.value : 'you@domain.com' },
                    { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: pgRadius ? parseInt(pgRadius.value, 10) : 10 },
                    { id: 'padX', type: 'slider', label: 'Padding X', min: 10, max: 36, unit: 'px', default: pgPadX ? parseInt(pgPadX.value, 10) : 14 },
                    { id: 'padY', type: 'slider', label: 'Padding Y', min: 8, max: 20, unit: 'px', default: pgPadY ? parseInt(pgPadY.value, 10) : 12 },
                    { id: 'bgColor', type: 'color', label: 'Focus Glow Color', options: ['#7c3aed', '#2563eb', '#059669', '#ea580c', '#111827'], default: colorDefault }
                ]
            };
        }
        if (profile === 'card') {
            return {
                controls: [
                    { id: 'text', type: 'text', label: 'Card Title', default: pgText ? pgText.value : 'Modular Card' },
                    { id: 'badgeText', type: 'text', label: 'Badge Text', default: pgBadge ? pgBadge.value : 'New' },
                    { id: 'cardStyle', type: 'select', label: 'Card Style', options: ['Default', 'Elevated', 'Tinted'], default: pgVariant ? pgVariant.value : 'Default' },
                    { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 32, unit: 'px', default: pgRadius ? parseInt(pgRadius.value, 10) : 14 },
                    { id: 'padX', type: 'slider', label: 'Padding X', min: 8, max: 40, unit: 'px', default: pgPadX ? parseInt(pgPadX.value, 10) : 20 },
                    { id: 'padY', type: 'slider', label: 'Padding Y', min: 8, max: 40, unit: 'px', default: pgPadY ? parseInt(pgPadY.value, 10) : 20 },
                    { id: 'bgColor', type: 'color', label: 'Accent Color', options: ['#1b1c1a', '#7c3aed', '#059669', '#2563eb', '#ff9a3c'], default: colorDefault }
                ]
            };
        }
        if (profile === 'navigation') {
            return {
                controls: [
                    { id: 'variant', type: 'select', label: 'Style', options: ['Filled', 'Outline', 'Ghost'], default: pgVariant ? pgVariant.value : 'Filled' },
                    { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 48, unit: 'px', default: pgRadius ? parseInt(pgRadius.value, 10) : 28 },
                    { id: 'padX', type: 'slider', label: 'Padding', min: 6, max: 32, unit: 'px', default: pgPadX ? parseInt(pgPadX.value, 10) : 14 },
                    { id: 'bgColor', type: 'color', label: 'Active Accent', options: ['#1b1c1a', '#7c3aed', '#2563eb', '#059669', '#ea580c'], default: colorDefault }
                ]
            };
        }
        if (profile === 'loader') {
            return {
                controls: [
                    { id: 'text', type: 'text', label: 'Status Label', default: pgText ? pgText.value : 'PROCESSING... 67%' },
                    { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: pgRadius ? parseInt(pgRadius.value, 10) : 12 },
                    { id: 'bgColor', type: 'color', label: 'Progress Accent', options: ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'], default: colorDefault }
                ]
            };
        }
        return {
            controls: [
                { id: 'text', type: 'text', label: 'Button Text', default: pgText ? pgText.value : 'Get Started' },
                { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: pgVariant ? pgVariant.value : 'Filled' },
                { id: 'size', type: 'select', label: 'Size', options: ['Small', 'Medium', 'Large'], default: 'Medium' },
                { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 32, unit: 'px', default: pgRadius ? parseInt(pgRadius.value, 10) : 8 },
                { id: 'padX', type: 'slider', label: 'Padding X', min: 4, max: 64, unit: 'px', default: pgPadX ? parseInt(pgPadX.value, 10) : 32 },
                { id: 'padY', type: 'slider', label: 'Padding Y', min: 2, max: 32, unit: 'px', default: pgPadY ? parseInt(pgPadY.value, 10) : 12 },
                { id: 'bgColor', type: 'color', label: 'Color Accent', options: ['#1b1c1a', '#7c3aed', '#059669', '#2563eb', '#ff9a3c'], default: colorDefault }
            ]
        };
    }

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

        const payload = {
            name,
            category_id: categoryId,
            description,
            html_code: htmlCode,
            css_code: cssCode,
            tags,
            variables: buildSavedControlsSchema(),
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
