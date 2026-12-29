// UISNIP Dynamic Component Detail & Interactive Playground
document.addEventListener('DOMContentLoaded', async () => {
    let currentComponent = null;
    let allCategories = [];
    let allComponents = [];
    let currentState = {};
    let activeTab = 'html';

    // DOM Elements
    const demoContainer = document.getElementById('demo-component-container');
    const dynamicStyleTag = document.getElementById('dynamic-component-style');
    const controlsContainer = document.getElementById('dynamic-controls-container');
    const codeSnippetHtml = document.getElementById('code-snippet-html');
    const codeSnippetCss = document.getElementById('code-snippet-css');
    const sidebarList = document.getElementById('sidebar-categories-list');
    const sidebarSearch = document.getElementById('sidebar-search-input');
    const breadcrumbCat = document.getElementById('breadcrumb-category');
    const breadcrumbComp = document.getElementById('breadcrumb-component');
    const compTitle = document.getElementById('component-title');
    const compDesc = document.getElementById('component-desc');
    const compTags = document.getElementById('component-tags');
    const likeBtn = document.getElementById('btn-like');
    const likeCountSpan = document.getElementById('like-count');
    const toast = document.getElementById('toast-notify');
    const toastMsg = document.getElementById('toast-message');

    // Code Tabs Switching
    const codeTabs = document.querySelectorAll('.code-tab');
    const tabHtml = document.getElementById('tab-html');
    const tabCss = document.getElementById('tab-css');

    codeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            codeTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeTab = tab.getAttribute('data-tab');
            if (activeTab === 'html') {
                tabHtml.style.display = 'block';
                tabCss.style.display = 'none';
            } else {
                tabHtml.style.display = 'none';
                tabCss.style.display = 'block';
            }
        });
    });

    function showToast(message) {
        if (!toast) return;
        toastMsg.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    function copyToClipboard(text, btnElement) {
        if (!navigator.clipboard) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.top = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        } else {
            navigator.clipboard.writeText(text);
        }

        if (btnElement) {
            const originalText = btnElement.innerHTML;
            btnElement.innerHTML = `<span class="material-symbols-outlined" style="font-size:18px;">check</span> Copied!`;
            setTimeout(() => { btnElement.innerHTML = originalText; }, 2000);
        }
        showToast('Copied to clipboard!');
    }

    // Syntax highlighting helpers (single-pass tokenizers so tags never nest)
    function escapeHtml(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function highlightHTML(code) {
        return code.replace(/(<\/?)([a-zA-Z0-9\-]+)([^>]*?)(\/?>)|([^<]+)/g, (match, open, tagName, attrs, close, text) => {
            if (text !== undefined) {
                return escapeHtml(text);
            }
            const highlightedAttrs = attrs.replace(/([a-zA-Z0-9\-]+)(?:=("[^"]*"|'[^']*'|[^\s"'>]+))?/g, (m, attrName, attrVal) => {
                if (attrVal !== undefined) {
                    return `<span class="token-attr">${escapeHtml(attrName)}</span><span class="token-punc">=</span><span class="token-val">${escapeHtml(attrVal)}</span>`;
                }
                return `<span class="token-attr">${escapeHtml(attrName)}</span>`;
            });
            return `<span class="token-punc">${escapeHtml(open)}</span><span class="token-tag">${escapeHtml(tagName)}</span>${highlightedAttrs}<span class="token-punc">${escapeHtml(close)}</span>`;
        });
    }

    function highlightCSS(code) {
        return code.replace(/(\/\*[\s\S]*?\*\/)|([^{}]+?)(\{)|([a-zA-Z0-9\-]+)(\s*:\s*)([^;{}]+)(;)|([{}])/g,
            (match, comment, selector, openBrace, prop, colon, val, semi, brace) => {
                if (comment) return `<span class="token-punc">${escapeHtml(comment)}</span>`;
                if (selector !== undefined) return `<span class="token-tag">${escapeHtml(selector)}</span><span class="token-punc">{</span>`;
                if (prop !== undefined) return `<span class="token-attr">${escapeHtml(prop)}</span><span class="token-punc">${escapeHtml(colon)}</span><span class="token-val">${escapeHtml(val)}</span><span class="token-punc">;</span>`;
                if (brace) return `<span class="token-punc">${escapeHtml(brace)}</span>`;
                return escapeHtml(match);
            }
        );
    }

    // 1. Fetch Initial Data
    async function init() {
        try {
            const [catRes, compRes] = await Promise.all([
                UISNIP_API.getCategories(),
                UISNIP_API.getComponents()
            ]);

            allCategories = catRes.data || [];
            allComponents = compRes.data || [];

            // Determine active component from URL query or default to first
            const urlParams = new URLSearchParams(window.location.search);
            const targetSlug = urlParams.get('slug') || urlParams.get('id');

            let matched = null;
            if (targetSlug) {
                matched = allComponents.find(c => c.slug === targetSlug || String(c.id) === targetSlug);
            }
            if (!matched && allComponents.length > 0) {
                matched = allComponents[0];
            }

            if (!matched) {
                demoContainer.innerHTML = '<p style="color:#6b7280;">No components found in the library.</p>';
                return;
            }

            // Fetch single component details with full attributes
            const detailRes = await UISNIP_API.getComponent(matched.slug || matched.id);
            currentComponent = detailRes.data;

            // Render UI
            renderSidebar();
            renderComponentDetails();
            setupPlayground();
        } catch (err) {
            console.error('Failed to load component details:', err);
            demoContainer.innerHTML = `<div style="padding:20px; color:#ef4444;">Error loading component: ${err.message}. Please ensure the UISNIP backend is running on port 3000.</div>`;
        }
    }

    // 2. Render Sidebar Navigation Grouped by Categories
    function renderSidebar() {
        if (!sidebarList) return;
        sidebarList.innerHTML = '';

        allCategories.forEach((cat, index) => {
            const catComponents = allComponents.filter(c => c.category_id === cat.id);
            const isCategoryActive = catComponents.some(c => c.id === currentComponent.id);

            const li = document.createElement('li');
            li.className = 'sidebar-nav-item';

            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'sidebar-nav-btn' + (isCategoryActive ? '' : ' inactive');
            toggleBtn.setAttribute('data-toggle', `menu-cat-${cat.id}`);
            toggleBtn.innerHTML = `
                <div class="sidebar-nav-btn-left">
                    <span class="material-symbols-outlined">${cat.icon || 'category'}</span>
                    ${cat.name}
                </div>
                <span class="material-symbols-outlined toggle-icon">${isCategoryActive ? 'expand_less' : 'expand_more'}</span>
            `;

            const sublist = document.createElement('ul');
            sublist.className = 'sidebar-nav-sublist';
            sublist.id = `menu-cat-${cat.id}`;
            sublist.style.display = isCategoryActive ? 'flex' : 'none';

            catComponents.forEach(comp => {
                const subLi = document.createElement('li');
                const isCurrent = comp.id === currentComponent.id;
                subLi.innerHTML = `
                    <a class="sidebar-subnav-link ${isCurrent ? 'active' : ''}" href="component.html?slug=${comp.slug}">
                        ${comp.name}
                    </a>
                `;
                sublist.appendChild(subLi);
            });

            // If empty category
            if (catComponents.length === 0) {
                const emptyLi = document.createElement('li');
                emptyLi.innerHTML = `<span style="padding: 4px 12px; font-size: 12px; color: #9ca3af; font-style: italic;">No components</span>`;
                sublist.appendChild(emptyLi);
            }

            toggleBtn.addEventListener('click', () => {
                const isHidden = sublist.style.display === 'none';
                sublist.style.display = isHidden ? 'flex' : 'none';
                const icon = toggleBtn.querySelector('.toggle-icon');
                if (icon) icon.textContent = isHidden ? 'expand_less' : 'expand_more';
                toggleBtn.classList.toggle('inactive', !isHidden);
            });

            li.appendChild(toggleBtn);
            li.appendChild(sublist);
            sidebarList.appendChild(li);
        });

        // Search Filter
        if (sidebarSearch) {
            sidebarSearch.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase().trim();
                const allLinks = sidebarList.querySelectorAll('.sidebar-subnav-link');
                allLinks.forEach(link => {
                    const text = link.textContent.toLowerCase();
                    const visible = text.includes(query);
                    link.parentElement.style.display = visible ? 'block' : 'none';
                });
            });
        }
    }

    // 3. Render Component Details & Preview
    function renderComponentDetails() {
        document.title = `${currentComponent.name} - UISNIP Components`;
        const htmlTitle = document.getElementById('html-title');
        if (htmlTitle) htmlTitle.textContent = `${currentComponent.name} - UISNIP`;

        if (breadcrumbCat) breadcrumbCat.textContent = currentComponent.category_name || 'Components';
        if (breadcrumbComp) breadcrumbComp.textContent = currentComponent.name;
        if (compTitle) compTitle.textContent = currentComponent.name;
        if (compDesc) compDesc.textContent = currentComponent.description || 'Custom modular snippet for frontend velocity.';

        // Render Tags
        if (compTags) {
            compTags.innerHTML = '';
            const tags = Array.isArray(currentComponent.tags) ? currentComponent.tags : ['Pure HTML & CSS'];
            tags.forEach(tag => {
                const tagEl = document.createElement('div');
                tagEl.className = 'tag';
                let icon = 'tag';
                if (tag.toLowerCase().includes('html')) icon = 'html';
                else if (tag.toLowerCase().includes('responsive')) icon = 'devices';
                else if (tag.toLowerCase().includes('accessible')) icon = 'accessibility_new';
                else if (tag.toLowerCase().includes('animation')) icon = 'animation';
                else if (tag.toLowerCase().includes('glass')) icon = 'auto_awesome';

                tagEl.innerHTML = `<span class="material-symbols-outlined" style="font-size:16px;">${icon}</span> ${tag}`;
                compTags.appendChild(tagEl);
            });
        }

        // Likes
        if (likeCountSpan) likeCountSpan.textContent = currentComponent.likes || 0;
        if (likeBtn) {
            likeBtn.onclick = async () => {
                try {
                    const res = await UISNIP_API.likeComponent(currentComponent.id);
                    if (res && res.likes !== undefined) {
                        likeCountSpan.textContent = res.likes;
                        showToast('Thanks for liking!');
                    }
                } catch (e) {
                    console.error('Like error:', e);
                }
            };
        }

        // Share link
        const btnShare = document.getElementById('btn-share');
        if (btnShare) {
            btnShare.onclick = () => copyToClipboard(window.location.href, null);
        }

        // Reset button
        const btnReset = document.getElementById('btn-reset-preview');
        if (btnReset) {
            btnReset.onclick = () => {
                setupPlayground();
                showToast('Playground reset to defaults');
            };
        }

        // Inject initial CSS
        dynamicStyleTag.textContent = currentComponent.css_code;
    }

    // 4. Build Dynamic Playground
    function setupPlayground() {
        if (!controlsContainer) return;
        controlsContainer.innerHTML = '';

        // Extract controls schema
        const trimmedInitHtml = (currentComponent.html_code || '').trim();
        const isDlComponent = /^<dl\b/i.test(trimmedInitHtml);
        const isListComponent = /^<(ul|ol|dl)\b/i.test(trimmedInitHtml) || currentComponent.category_slug === 'lists';
        let controls = [];
        if (currentComponent.variables && currentComponent.variables.controls && Array.isArray(currentComponent.variables.controls)) {
            controls = currentComponent.variables.controls;
        }

        // Fallback default controls if empty
        if (controls.length === 0) {
            controls = isDlComponent
                ? [
                    { id: 'dlLayout', type: 'select', label: 'DL Style', options: ['Stacked', '2-Col Grid', 'Accent Bar'], default: 'Stacked' },
                    { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 22, unit: 'px', default: 15 },
                    { id: 'bgColor', type: 'color', label: 'Term Color', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: '#1b1c1a' }
                  ]
                : isListComponent
                ? [
                    { id: 'listType', type: 'select', label: 'List Type', options: ['UL', 'OL', 'Dashed'], default: /^<ol\b/i.test(trimmedInitHtml) ? 'OL' : 'UL' },
                    { id: 'fontSize', type: 'slider', label: 'Font Size', min: 12, max: 22, unit: 'px', default: 15 },
                    { id: 'gap', type: 'slider', label: 'Item Spacing', min: 4, max: 24, unit: 'px', default: 10 },
                    { id: 'bgColor', type: 'color', label: 'Marker Color', options: ['#1b1c1a', '#715090', '#b4136d', '#059669', '#2563eb'], default: '#1b1c1a' }
                  ]
                : [
                    { id: 'text', type: 'text', label: 'Content Text', default: 'Get Started' },
                    { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: 'Filled' },
                    { id: 'size', type: 'select', label: 'Size', options: ['Small', 'Medium', 'Large'], default: 'Medium' },
                    { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: 8 },
                    { id: 'padX', type: 'slider', label: 'Padding X', min: 8, max: 48, unit: 'px', default: 32 },
                    { id: 'padY', type: 'slider', label: 'Padding Y', min: 4, max: 24, unit: 'px', default: 12 },
                    { id: 'bgColor', type: 'color', label: 'Color Theme', options: ['#1b1c1a', '#7c3aed', '#059669', '#00d4ff', '#ff9a3c', '#4b444f'], default: '#1b1c1a' }
                  ];
        }

        // Initialize state
        currentState = {};
        controls.forEach(ctrl => {
            currentState[ctrl.id] = ctrl.default;
        });

        // Render each control widget
        controls.forEach(ctrl => {
            const group = document.createElement('div');
            group.className = 'control-group';

            if (ctrl.type === 'text') {
                group.innerHTML = `
                    <label class="control-label">${ctrl.label}</label>
                    <input class="control-input" id="ctrl-${ctrl.id}" type="text" value="${ctrl.default || ''}">
                `;
                const input = group.querySelector('input');
                input.addEventListener('input', (e) => {
                    currentState[ctrl.id] = e.target.value;
                    updateLivePreview();
                });
            } else if (ctrl.type === 'select') {
                const options = ctrl.options || ['Filled', 'Outline', 'Ghost'];
                let togglesHtml = `<div class="control-toggle-group" id="ctrl-group-${ctrl.id}">`;
                options.forEach(opt => {
                    const isActive = opt === ctrl.default;
                    togglesHtml += `<button class="control-toggle ${isActive ? 'active' : ''}" data-val="${opt}">${opt}</button>`;
                });
                togglesHtml += `</div>`;

                group.innerHTML = `
                    <label class="control-label">${ctrl.label}</label>
                    ${togglesHtml}
                `;

                const buttons = group.querySelectorAll('.control-toggle');
                buttons.forEach(btn => {
                    btn.addEventListener('click', () => {
                        buttons.forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                        currentState[ctrl.id] = btn.getAttribute('data-val');
                        updateLivePreview();
                    });
                });
            } else if (ctrl.type === 'slider') {
                const unit = ctrl.unit || 'px';
                group.innerHTML = `
                    <div class="control-slider-header">
                        <label class="control-label" style="margin:0;">${ctrl.label}</label>
                        <span class="control-slider-value" id="val-${ctrl.id}">${ctrl.default}${unit}</span>
                    </div>
                    <input class="control-slider" id="ctrl-${ctrl.id}" min="${ctrl.min || 0}" max="${ctrl.max || 100}" type="range" value="${ctrl.default}">
                `;
                const slider = group.querySelector('input');
                const valDisplay = group.querySelector(`#val-${ctrl.id}`);
                slider.addEventListener('input', (e) => {
                    currentState[ctrl.id] = e.target.value;
                    valDisplay.textContent = `${e.target.value}${unit}`;
                    updateLivePreview();
                });
            } else if (ctrl.type === 'color') {
                const colors = ctrl.options || ['#1b1c1a', '#7c3aed', '#059669', '#00d4ff', '#ff9a3c', '#4b444f'];
                let swatchesHtml = `<div class="color-swatches" id="swatches-${ctrl.id}">`;
                colors.forEach(c => {
                    const isActive = c.toLowerCase() === (ctrl.default || '').toLowerCase();
                    swatchesHtml += `
                        <button class="color-swatch ${isActive ? 'active' : ''}" data-color="${c}" style="background-color: ${c};">
                            <span class="material-symbols-outlined">check</span>
                        </button>
                    `;
                });
                // Custom color picker swatch
                swatchesHtml += `
                    <button class="color-swatch custom-picker-btn" style="background-color: #fff; position: relative;" title="Pick custom color">
                        <span class="material-symbols-outlined" style="display:block; color:rgba(27,28,26,0.7);">colorize</span>
                        <input type="color" class="custom-color-input" id="color-picker-input" value="${ctrl.default || '#7c3aed'}">
                    </button>
                `;
                swatchesHtml += `</div>`;

                group.innerHTML = `
                    <label class="control-label">${ctrl.label}</label>
                    ${swatchesHtml}
                `;

                const swatches = group.querySelectorAll('.color-swatch[data-color]');
                swatches.forEach(swatch => {
                    swatch.addEventListener('click', () => {
                        swatches.forEach(s => s.classList.remove('active'));
                        swatch.classList.add('active');
                        currentState[ctrl.id] = swatch.getAttribute('data-color');
                        updateLivePreview();
                    });
                });

                const pickerInput = group.querySelector('#color-picker-input');
                if (pickerInput) {
                    pickerInput.addEventListener('input', (e) => {
                        swatches.forEach(s => s.classList.remove('active'));
                        currentState[ctrl.id] = e.target.value;
                        pickerInput.parentElement.style.backgroundColor = e.target.value;
                        updateLivePreview();
                    });
                }
            }

            controlsContainer.appendChild(group);
        });

        // Run initial live preview render
        updateLivePreview();
    }

    // 5. Update Live Preview & Synchronized Code Snippets
    function updateLivePreview() {
        if (!currentComponent) return;

        // Render fresh HTML template
        let htmlMarkup = currentComponent.html_code;
        const isDlComponent = /^<dl\b/i.test(htmlMarkup.trim());
        const isListComponent = /^<(ul|ol|dl)\b/i.test(htmlMarkup.trim()) || currentComponent.category_slug === 'lists';
        const isInputComponent = currentComponent.category_slug === 'inputs' || /uisnip-input/.test(htmlMarkup) || /^<input\b/i.test(htmlMarkup.trim());
        const isStepperComponent = /uisnip-stepper/.test(htmlMarkup);
        const isDockComponent = /uisnip-dock/.test(htmlMarkup);
        const isCardComponent = currentComponent.category_slug === 'cards' || /uisnip-card/.test(htmlMarkup);

        function hexToRgba(hex, alpha) {
            const clean = String(hex || '#7c3aed').replace('#', '');
            const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
            const num = parseInt(full, 16);
            if (Number.isNaN(num)) return `rgba(124, 58, 237, ${alpha})`;
            return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
        }

        if (isListComponent && currentState.listType) {
            const targetTag = currentState.listType === 'OL' ? 'ol' : 'ul';
            htmlMarkup = htmlMarkup
                .replace(/^<(ul|ol)\b/i, `<${targetTag}`)
                .replace(/<\/(ul|ol)>\s*$/i, `</${targetTag}>`);
        }

        // If text variable present, update relevant text inside markup
        if (currentState.text) {
            // Replace inside button text or title
            htmlMarkup = htmlMarkup.replace(
                /(<span class="btn-text">)([^<]*)(<\/span>)/g,
                (m, open, _old, close) => `${open}${currentState.text}${close}`
            );
            htmlMarkup = htmlMarkup.replace(
                /(<h3 class="card-title">)([^<]*)(<\/h3>)/g,
                (m, open, _old, close) => `${open}${currentState.text}${close}`
            );
            htmlMarkup = htmlMarkup.replace(
                /(<div class="stepper-text">)([^<]*)(<\/div>)/g,
                (m, open, _old, close) => `${open}${currentState.text}${close}`
            );
            htmlMarkup = htmlMarkup.replace(
                /(<label class="uisnip-input-label">)([^<]*)(<\/label>)/g,
                (m, open, _old, close) => `${open}${currentState.text}${close}`
            );
        }

        demoContainer.innerHTML = htmlMarkup;

        // Find primary element to apply styles
        const targetElement = demoContainer.firstElementChild;
        let customizedCss = currentComponent.css_code;

        if (isDlComponent) {
            const termColor = currentState.bgColor || '#1b1c1a';
            const fontSize = currentState.fontSize || 15;
            if (currentState.dlLayout === '2-Col Grid') {
                customizedCss = `.uisnip-dl {\n  display: grid;\n  grid-template-columns: minmax(130px, auto) 1fr;\n  gap: 10px 20px;\n  margin: 0;\n  font-size: ${fontSize}px;\n  line-height: 1.5;\n  color: #1b1c1a;\n}\n\n.uisnip-dl dt {\n  font-weight: 700;\n  color: ${termColor};\n}\n\n.uisnip-dl dd {\n  margin: 0;\n  opacity: 0.78;\n}`;
            } else if (currentState.dlLayout === 'Accent Bar') {
                customizedCss = `.uisnip-dl {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  font-size: ${fontSize}px;\n  line-height: 1.5;\n  color: #1b1c1a;\n}\n\n.uisnip-dl dt {\n  font-weight: 700;\n  color: ${termColor};\n  border-left: 3px solid ${termColor};\n  padding-left: 12px;\n}\n\n.uisnip-dl dd {\n  margin: 2px 0 12px 0;\n  border-left: 3px solid ${termColor};\n  padding-left: 12px;\n  opacity: 0.78;\n}\n\n.uisnip-dl dd:last-child {\n  margin-bottom: 0;\n}`;
            } else {
                customizedCss = customizedCss
                    .replace(/font-size:\s*[^;]+;/g, `font-size: ${fontSize}px;`)
                    .replace(/(\bdt\s*\{[\s\S]*?color\s*:\s*)([^;\n]+)(;)/i, `$1${termColor}$3`);
            }
            dynamicStyleTag.textContent = customizedCss;
        } else if (isListComponent) {
            const isShowcaseBadgeList = /uisnip-showcase-list/.test(htmlMarkup);
            if (isShowcaseBadgeList) {
                if (targetElement && currentState.gap !== undefined) {
                    targetElement.style.gap = `${currentState.gap}px`;
                }
                if (currentState.fontSize !== undefined) {
                    customizedCss = customizedCss.replace(/font-size:\s*13px;/g, `font-size: ${currentState.fontSize}px;`);
                }
                if (currentState.gap !== undefined) {
                    customizedCss = customizedCss.replace(/gap:\s*[^;]+;/, `gap: ${currentState.gap}px;`);
                }
                if (currentState.bgColor) {
                    customizedCss = customizedCss.replace(/(\.list-badge\s*\{[\s\S]*?background:\s*)([^;\n]+)(;)/i, `$1${currentState.bgColor}$3`);
                }
                dynamicStyleTag.textContent = customizedCss;
            } else {
                if (targetElement) {
                    if (currentState.fontSize !== undefined) targetElement.style.fontSize = `${currentState.fontSize}px`;
                    if (currentState.gap !== undefined) targetElement.style.gap = `${currentState.gap}px`;
                    if (currentState.listType === 'Dashed') {
                        targetElement.style.listStyleType = 'none';
                        targetElement.style.paddingLeft = '0';
                    } else if (currentState.listType === 'OL') {
                        targetElement.style.listStyleType = 'decimal';
                        targetElement.style.paddingLeft = '22px';
                    } else if (currentState.listType === 'UL') {
                        targetElement.style.listStyleType = 'disc';
                        targetElement.style.paddingLeft = '22px';
                    }
                }

                if (currentState.fontSize !== undefined) {
                    customizedCss = customizedCss.replace(/font-size:\s*[^;]+;/g, `font-size: ${currentState.fontSize}px;`);
                }
                if (currentState.gap !== undefined) {
                    customizedCss = customizedCss.replace(/gap:\s*[^;]+;/g, `gap: ${currentState.gap}px;`);
                }
                if (currentState.listType === 'Dashed') {
                    customizedCss = customizedCss
                        .replace(/list-style-type:\s*[^;]+;/g, 'list-style-type: none;')
                        .replace(/padding-left:\s*[^;]+;/g, 'padding-left: 0;');
                    if (!/::before/.test(customizedCss)) {
                        customizedCss += `\n\n.uisnip-list li {\n  position: relative;\n  padding-left: 20px;\n}\n\n.uisnip-list li::before {\n  content: "—";\n  position: absolute;\n  left: 0;\n  color: ${currentState.bgColor || '#1b1c1a'};\n  font-weight: 700;\n}`;
                    }
                } else if (currentState.listType === 'OL' || currentState.listType === 'UL') {
                    const listTypeVal = currentState.listType === 'OL' ? 'decimal' : 'disc';
                    customizedCss = customizedCss
                        .replace(/list-style-type:\s*[^;]+;/g, `list-style-type: ${listTypeVal};`)
                        .replace(/padding-left:\s*0\s*;/g, 'padding-left: 22px;')
                        .replace(/\n*[^{}\n]*::before\s*\{[^}]*\}/g, '');
                    if (currentState.bgColor) {
                        if (/::marker/.test(customizedCss)) {
                            customizedCss = customizedCss.replace(/::marker\s*\{[^}]*\}/g, `::marker {\n  color: ${currentState.bgColor};\n  font-weight: 600;\n}`);
                        } else {
                            customizedCss += `\n\n.uisnip-list li::marker {\n  color: ${currentState.bgColor};\n  font-weight: 600;\n}`;
                        }
                    }
                }
                if (currentState.bgColor && /::before/.test(customizedCss)) {
                    customizedCss = customizedCss.replace(/::before\s*\{([\s\S]*?)color:\s*[^;]+;/g, `::before {$1color: ${currentState.bgColor};`);
                }
                dynamicStyleTag.textContent = customizedCss;
            }
        } else if (isInputComponent) {
            const inputEl = demoContainer.querySelector('.uisnip-input, input, textarea') || targetElement;
            const iconEl = demoContainer.querySelector('.input-icon');
            const radius = currentState.radius !== undefined ? parseInt(currentState.radius, 10) : 10;
            const padX = currentState.padX !== undefined ? parseInt(currentState.padX, 10) : 14;
            const padY = currentState.padY !== undefined ? parseInt(currentState.padY, 10) : 12;
            const focusColor = currentState.bgColor || '#7c3aed';
            const padLeft = iconEl ? padX + 28 : padX;

            if (inputEl) {
                inputEl.style.borderRadius = `${radius}px`;
                inputEl.style.padding = `${padY}px ${padX}px ${padY}px ${padLeft}px`;
            }
            if (iconEl) {
                iconEl.style.left = `${padX}px`;
            }

            customizedCss = customizedCss
                .replace(/(\.uisnip-input\s*\{[\s\S]*?border-radius:\s*)([^;]+)(;)/i, `$1${radius}px$3`)
                .replace(/(\.uisnip-input\s*\{[\s\S]*?padding:\s*)([^;]+)(;)/i, `$1${padY}px ${padX}px ${padY}px ${padLeft}px$3`)
                .replace(/(\.input-icon\s*\{[\s\S]*?left:\s*)([^;]+)(;)/i, `$1${padX}px$3`)
                .replace(
                    /(\.uisnip-input:focus\s*\{[\s\S]*?border-color:\s*)([^;\n]+)(;[\s\S]*?box-shadow:\s*)([^;\n]+)(;)/i,
                    `$1${focusColor}$30 0 0 4px ${hexToRgba(focusColor, 0.15)}$5`
                );
            dynamicStyleTag.textContent = customizedCss;
        } else if (isStepperComponent) {
            const radius = currentState.radius !== undefined ? parseInt(currentState.radius, 10) : 12;
            const width = currentState.padX !== undefined ? parseInt(currentState.padX, 10) : 280;
            const accent = currentState.bgColor || '#8b5cf6';
            if (targetElement) {
                targetElement.style.borderRadius = `${radius}px`;
                targetElement.style.width = `${width}px`;
            }
            const progressEl = demoContainer.querySelector('.stepper-progress');
            if (progressEl) {
                progressEl.style.background = accent;
            }
            customizedCss = customizedCss
                .replace(/(\.uisnip-stepper\s*\{[\s\S]*?width:\s*)([^;]+)(;)/i, `$1${width}px$3`)
                .replace(/(\.uisnip-stepper\s*\{[\s\S]*?border-radius:\s*)([^;]+)(;)/i, `$1${radius}px$3`)
                .replace(/(\.stepper-progress\s*\{[\s\S]*?background:\s*)([^;]+)(;)/i, `$1${accent}$3`);
            dynamicStyleTag.textContent = customizedCss;
        } else if (isDockComponent) {
            const radius = currentState.radius !== undefined ? parseInt(currentState.radius, 10) : 9999;
            const padX = currentState.padX !== undefined ? parseInt(currentState.padX, 10) : 16;
            const accent = currentState.bgColor || '#111827';
            const variant = currentState.variant || 'Filled';

            if (targetElement) {
                targetElement.style.borderRadius = `${radius}px`;
                targetElement.style.padding = `10px ${padX}px`;
                if (variant === 'Outline') {
                    targetElement.style.background = 'transparent';
                    targetElement.style.border = `2px solid ${accent}`;
                } else if (variant === 'Ghost') {
                    targetElement.style.background = 'transparent';
                    targetElement.style.border = 'none';
                }
            }
            const activeItem = demoContainer.querySelector('.dock-item.active');
            if (activeItem) {
                activeItem.style.background = accent;
            }
            customizedCss = customizedCss
                .replace(/(\.uisnip-dock\s*\{[\s\S]*?border-radius:\s*)([^;]+)(;)/i, `$1${radius}px$3`)
                .replace(/(\.uisnip-dock\s*\{[\s\S]*?padding:\s*)([^;]+)(;)/i, `$110px ${padX}px$3`)
                .replace(/(\.dock-item\.active\s*\{[\s\S]*?background:\s*)([^;]+)(;)/i, `$1${accent}$3`);
            dynamicStyleTag.textContent = customizedCss;
        } else if (isCardComponent) {
            const radius = currentState.radius !== undefined ? parseInt(currentState.radius, 10) : 14;
            const padX = currentState.padX !== undefined ? parseInt(currentState.padX, 10) : 20;
            const padY = currentState.padY !== undefined ? parseInt(currentState.padY, 10) : 20;
            const accent = currentState.bgColor || '#1b1c1a';
            const cardStyle = currentState.cardStyle || currentState.variant || 'Default';
            const badgeEl = demoContainer.querySelector('.card-badge');
            const actionEl = demoContainer.querySelector('.card-action');

            if (targetElement) {
                targetElement.style.borderRadius = `${radius}px`;
                targetElement.style.padding = `${padY}px ${padX}px`;
                if (cardStyle === 'Elevated') {
                    targetElement.style.backgroundColor = '#ffffff';
                    targetElement.style.border = '1px solid rgba(27, 28, 26, 0.08)';
                    targetElement.style.boxShadow = '0 12px 28px rgba(27, 28, 26, 0.12)';
                } else if (cardStyle === 'Tinted') {
                    targetElement.style.backgroundColor = hexToRgba(accent, 0.06);
                    targetElement.style.border = `1px solid ${hexToRgba(accent, 0.25)}`;
                    targetElement.style.boxShadow = 'none';
                } else {
                    targetElement.style.backgroundColor = '#ffffff';
                    targetElement.style.border = '1px solid rgba(27, 28, 26, 0.12)';
                    targetElement.style.boxShadow = '0 4px 16px rgba(27, 28, 26, 0.06)';
                }
            }
            if (badgeEl) {
                badgeEl.style.background = hexToRgba(accent, 0.12);
                badgeEl.style.color = accent;
            }
            if (actionEl) {
                actionEl.style.background = accent;
                actionEl.style.color = accent.toLowerCase() === '#ffffff' ? '#1b1c1a' : '#ffffff';
            }

            customizedCss = customizedCss
                .replace(/(\.uisnip-card\s*\{[\s\S]*?border-radius:\s*)([^;]+)(;)/i, `$1${radius}px$3`)
                .replace(/(\.uisnip-card\s*\{[\s\S]*?padding:\s*)([^;]+)(;)/i, `$1${padY}px ${padX}px$3`)
                .replace(/(\.card-badge\s*\{[\s\S]*?background:\s*)([^;\n]+)(;[\s\S]*?color:\s*)([^;\n]+)(;)/i, `$1${hexToRgba(accent, 0.12)}$3${accent}$5`)
                .replace(/(\.card-action\s*\{[\s\S]*?background:\s*)([^;\n]+)(;)/i, `$1${accent}$3`);
            if (cardStyle === 'Elevated') {
                customizedCss = customizedCss
                    .replace(/(\.uisnip-card\s*\{[\s\S]*?background-color:\s*)([^;]+)(;)/i, `$1#ffffff$3`)
                    .replace(/(\.uisnip-card\s*\{[\s\S]*?box-shadow:\s*)([^;]+)(;)/i, `$10 12px 28px rgba(27, 28, 26, 0.12)$3`);
            } else if (cardStyle === 'Tinted') {
                customizedCss = customizedCss
                    .replace(/(\.uisnip-card\s*\{[\s\S]*?background-color:\s*)([^;]+)(;)/i, `$1${hexToRgba(accent, 0.06)}$3`)
                    .replace(/(\.uisnip-card\s*\{[\s\S]*?border:\s*)([^;]+)(;)/i, `$11px solid ${hexToRgba(accent, 0.25)}$3`)
                    .replace(/(\.uisnip-card\s*\{[\s\S]*?box-shadow:\s*)([^;]+)(;)/i, `$1none$3`);
            }
            dynamicStyleTag.textContent = customizedCss;
        } else {
            if (targetElement) {
                // Apply Sliders
                if (currentState.radius !== undefined) {
                    targetElement.style.borderRadius = `${currentState.radius}px`;
                }
                if (currentState.padX !== undefined && currentState.padY !== undefined) {
                    targetElement.style.padding = `${currentState.padY}px ${currentState.padX}px`;
                } else if (currentState.padX !== undefined) {
                    targetElement.style.paddingLeft = `${currentState.padX}px`;
                    targetElement.style.paddingRight = `${currentState.padX}px`;
                } else if (currentState.padY !== undefined) {
                    targetElement.style.paddingTop = `${currentState.padY}px`;
                    targetElement.style.paddingBottom = `${currentState.padY}px`;
                }

                // Apply Size
                if (currentState.size) {
                    if (currentState.size === 'Small') {
                        targetElement.style.fontSize = '12px';
                        targetElement.style.transform = 'scale(0.9)';
                    } else if (currentState.size === 'Medium') {
                        targetElement.style.fontSize = '14px';
                        targetElement.style.transform = 'scale(1)';
                    } else if (currentState.size === 'Large') {
                        targetElement.style.fontSize = '18px';
                        targetElement.style.transform = 'scale(1.1)';
                    }
                }

                // Apply Color & Variant
                const color = currentState.bgColor || '#1b1c1a';
                const variant = currentState.variant || 'Filled';

                if (variant === 'Filled') {
                    targetElement.style.backgroundColor = color;
                    targetElement.style.borderColor = 'transparent';
                    targetElement.style.color = (color === '#ffffff' || color === '#fff') ? '#111827' : '#ffffff';
                } else if (variant === 'Outline') {
                    targetElement.style.backgroundColor = 'transparent';
                    targetElement.style.borderColor = color;
                    targetElement.style.borderWidth = '2px';
                    targetElement.style.borderStyle = 'solid';
                    targetElement.style.color = color;
                } else if (variant === 'Ghost') {
                    targetElement.style.backgroundColor = 'transparent';
                    targetElement.style.border = 'none';
                    targetElement.style.color = color;
                }
            }

            if (currentState.radius !== undefined) {
                customizedCss = customizedCss.replace(/border-radius:\s*[^;]+;/g, `border-radius: ${currentState.radius}px;`);
            }
            if (currentState.padX !== undefined && currentState.padY !== undefined) {
                customizedCss = customizedCss.replace(/padding:\s*[^;]+;/g, `padding: ${currentState.padY}px ${currentState.padX}px;`);
            }
            if (currentState.bgColor) {
                if (currentState.variant === 'Outline') {
                    customizedCss = customizedCss
                        .replace(/background(-color)?:\s*[^;]+;/g, `background-color: transparent;\n  border: 2px solid ${currentState.bgColor};`)
                        .replace(/color:\s*[^;]+;/g, `color: ${currentState.bgColor};`);
                } else if (currentState.variant === 'Ghost') {
                    customizedCss = customizedCss
                        .replace(/background(-color)?:\s*[^;]+;/g, `background-color: transparent;\n  border: none;`)
                        .replace(/color:\s*[^;]+;/g, `color: ${currentState.bgColor};`);
                } else {
                    customizedCss = customizedCss
                        .replace(/background(-color)?:\s*[^;]+;/g, `background-color: ${currentState.bgColor};`);
                }
            }
        }

        // Populate Code Snippet Displays
        if (codeSnippetHtml) {
            codeSnippetHtml.innerHTML = highlightHTML(htmlMarkup);
        }
        if (codeSnippetCss) {
            codeSnippetCss.innerHTML = highlightCSS(customizedCss);
        }

        // Store active customized code for copying
        window._activeCustomHtml = htmlMarkup;
        window._activeCustomCss = customizedCss;
    }

    // 6. Bind Copy Handlers
    const btnCopyHtml = document.getElementById('btn-copy-html');
    if (btnCopyHtml) {
        btnCopyHtml.addEventListener('click', () => {
            copyToClipboard(window._activeCustomHtml || currentComponent.html_code, btnCopyHtml);
        });
    }

    const btnCopyCss = document.getElementById('btn-copy-css');
    if (btnCopyCss) {
        btnCopyCss.addEventListener('click', () => {
            copyToClipboard(window._activeCustomCss || currentComponent.css_code, btnCopyCss);
        });
    }

    const btnCopyCode = document.getElementById('btn-copy-code');
    if (btnCopyCode) {
        btnCopyCode.addEventListener('click', () => {
            const codeToCopy = (activeTab === 'html')
                ? (window._activeCustomHtml || currentComponent.html_code)
                : (window._activeCustomCss || currentComponent.css_code);
            copyToClipboard(codeToCopy, btnCopyCode);
        });
    }

    // Initialize Page
    init();
});
