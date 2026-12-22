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

    // Syntax highlighting helper
    function highlightHTML(code) {
        return code
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/(&lt;\/?)([a-zA-Z0-9\-]+)/g, '$1<span class="token-tag">$2</span>')
            .replace(/([a-zA-Z0-9\-]+)=(&quot;|"|')([^"']*)&quot;/g, '<span class="token-attr">$1</span>=<span class="token-val">"$3"</span>')
            .replace(/([a-zA-Z0-9\-]+)="([^"]*)"/g, '<span class="token-attr">$1</span>=<span class="token-val">"$2"</span>');
    }

    function highlightCSS(code) {
        return code
            .replace(/([^{]+){/g, '<span class="token-tag">$1</span>{')
            .replace(/([a-zA-Z0-9\-]+):/g, '<span class="token-attr">$1</span>:')
            .replace(/:([^;]+);/g, ':<span class="token-val">$1</span>;');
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
            setupVarietyModal();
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
        let controls = [];
        if (currentComponent.variables && currentComponent.variables.controls && Array.isArray(currentComponent.variables.controls)) {
            controls = currentComponent.variables.controls;
        }

        // Fallback default controls if empty
        if (controls.length === 0) {
            controls = [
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

        // If text variable present, update relevant text inside markup
        if (currentState.text) {
            // Replace inside button text or title
            htmlMarkup = htmlMarkup.replace(
                /(<span class="btn-text">)([^<]*)(<\/span>)/g,
                `$1${currentState.text}$3`
            );
            htmlMarkup = htmlMarkup.replace(
                /(<h3 class="card-title">)([^<]*)(<\/h3>)/g,
                `$1${currentState.text}$3`
            );
            htmlMarkup = htmlMarkup.replace(
                /(<div class="stepper-text">)([^<]*)(<\/div>)/g,
                `$1${currentState.text}$3`
            );
            htmlMarkup = htmlMarkup.replace(
                /(<label class="uisnip-input-label">)([^<]*)(<\/label>)/g,
                `$1${currentState.text}$3`
            );
        }

        demoContainer.innerHTML = htmlMarkup;

        // Find primary element to apply styles
        const targetElement = demoContainer.firstElementChild;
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
                // Adjust text contrast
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

        // Generate Customized CSS String
        let customizedCss = currentComponent.css_code;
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

        // Populate Code Snippet Displays
        if (codeSnippetHtml) {
            codeSnippetHtml.innerHTML = highlightHTML(htmlMarkup);
        }
        if (codeSnippetCss) {
            codeSnippetCss.innerHTML = highlightCSS(customizedCss);
        }

        // Store active customized code for copying and uploading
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

    // 7. Setup Upload Custom Variety Modal
    function setupVarietyModal() {
        const openModalBtn = document.getElementById('btn-open-upload-modal');
        const modal = document.getElementById('upload-modal');
        const closeModalBtn = document.getElementById('btn-close-modal');
        const cancelModalBtn = document.getElementById('btn-cancel-modal');
        const form = document.getElementById('upload-variety-form');
        const catSelect = document.getElementById('variety-category');
        const nameInput = document.getElementById('variety-name');

        if (!modal || !openModalBtn) return;

        // Populate category dropdown
        if (catSelect) {
            catSelect.innerHTML = allCategories.map(c => 
                `<option value="${c.id}" ${c.id === currentComponent.category_id ? 'selected' : ''}>${c.name}</option>`
            ).join('');
        }

        openModalBtn.addEventListener('click', () => {
            if (nameInput) {
                const variantSuffix = currentState.variant ? ` (${currentState.variant})` : ' Custom';
                nameInput.value = `${currentComponent.name}${variantSuffix}`;
            }
            modal.style.display = 'flex';
        });

        const hideModal = () => { modal.style.display = 'none'; };
        if (closeModalBtn) closeModalBtn.addEventListener('click', hideModal);
        if (cancelModalBtn) cancelModalBtn.addEventListener('click', hideModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal();
        });

        // Form Submit
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = document.getElementById('btn-submit-variety');
                const originalBtnText = submitBtn.innerHTML;
                submitBtn.disabled = true;
                submitBtn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s linear infinite;">progress_activity</span> Uploading...`;

                try {
                    const varietyName = nameInput.value.trim();
                    const categoryId = parseInt(catSelect.value, 10);
                    const desc = document.getElementById('variety-desc').value.trim() || `Custom variety of ${currentComponent.name}`;

                    const payload = {
                        name: varietyName,
                        category_id: categoryId,
                        description: desc,
                        html_code: window._activeCustomHtml || currentComponent.html_code,
                        css_code: window._activeCustomCss || currentComponent.css_code,
                        tags: [...(currentComponent.tags || ['Pure HTML & CSS']), 'Variety'],
                        variables: {
                            controls: currentComponent.variables?.controls || []
                        }
                    };

                    const result = await UISNIP_API.uploadComponent(payload);
                    hideModal();
                    showToast('Variety uploaded successfully!');

                    // Redirect to the new variety
                    if (result && result.data && result.data.slug) {
                        setTimeout(() => {
                            window.location.href = `component.html?slug=${result.data.slug}`;
                        }, 1000);
                    }
                } catch (err) {
                    console.error('Failed to upload variety:', err);
                    alert(`Upload failed: ${err.message}`);
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnText;
                }
            });
        }
    }

    // Initialize Page
    init();
});
