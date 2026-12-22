// UISNIP Browse Components Library Controller
document.addEventListener('DOMContentLoaded', async () => {
    let allCategories = [];
    let allComponents = [];
    let selectedCategory = '';
    let searchQuery = '';

    const grid = document.getElementById('components-grid');
    const pillsContainer = document.getElementById('category-pills-container');
    const totalCountBadge = document.getElementById('total-count-badge');
    const sidebarList = document.getElementById('sidebar-categories-list');
    const sidebarSearch = document.getElementById('sidebar-search-input');
    const injectedStyles = document.getElementById('components-injected-styles');

    // 1. Initial Load
    async function loadData() {
        try {
            const [catsRes, compsRes] = await Promise.all([
                UISNIP_API.getCategories(),
                UISNIP_API.getComponents()
            ]);

            allCategories = catsRes.data || [];
            allComponents = compsRes.data || [];

            renderSidebar();
            renderCategoryPills();
            renderComponentsGrid();
            injectAllStyles();
            setupUploadModal();
        } catch (err) {
            console.error('Failed to load components:', err);
            grid.innerHTML = `<div style="padding:40px; text-align:center; color:#ef4444; grid-column:1/-1;">Error loading components: ${err.message}. Ensure backend is running.</div>`;
        }
    }

    // 2. Inject CSS Styles for All Previews
    function injectAllStyles() {
        if (!injectedStyles) return;
        let combinedCss = '';
        allComponents.forEach(comp => {
            if (comp.css_code) {
                combinedCss += `\n/* Component ${comp.id}: ${comp.name} */\n` + comp.css_code + '\n';
            }
        });
        injectedStyles.textContent = combinedCss;
    }

    // 3. Render Sidebar
    function renderSidebar() {
        if (!sidebarList) return;
        sidebarList.innerHTML = '';

        allCategories.forEach(cat => {
            const catComponents = allComponents.filter(c => c.category_id === cat.id);

            const li = document.createElement('li');
            li.className = 'sidebar-nav-item';

            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'sidebar-nav-btn';
            toggleBtn.innerHTML = `
                <div class="sidebar-nav-btn-left">
                    <span class="material-symbols-outlined">${cat.icon || 'category'}</span>
                    ${cat.name}
                </div>
                <span class="material-symbols-outlined toggle-icon">expand_more</span>
            `;

            const sublist = document.createElement('ul');
            sublist.className = 'sidebar-nav-sublist';
            sublist.style.display = 'none';

            catComponents.forEach(comp => {
                const subLi = document.createElement('li');
                subLi.innerHTML = `
                    <a class="sidebar-subnav-link" href="component.html?slug=${comp.slug}">
                        ${comp.name}
                    </a>
                `;
                sublist.appendChild(subLi);
            });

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

        // Sidebar Search
        if (sidebarSearch) {
            sidebarSearch.addEventListener('input', (e) => {
                const val = e.target.value.toLowerCase().trim();
                const allLinks = sidebarList.querySelectorAll('.sidebar-subnav-link');
                allLinks.forEach(link => {
                    const text = link.textContent.toLowerCase();
                    link.parentElement.style.display = text.includes(val) ? 'block' : 'none';
                });
            });
        }
    }

    // 4. Render Category Filter Pills
    function renderCategoryPills() {
        if (!pillsContainer) return;
        totalCountBadge.textContent = allComponents.length;

        pillsContainer.innerHTML = `
            <button class="category-pill ${selectedCategory === '' ? 'active' : ''}" data-category="">
                All Components <span class="category-pill-count">${allComponents.length}</span>
            </button>
        `;

        allCategories.forEach(cat => {
            const count = allComponents.filter(c => c.category_id === cat.id).length;
            const btn = document.createElement('button');
            btn.className = `category-pill ${selectedCategory === String(cat.id) ? 'active' : ''}`;
            btn.setAttribute('data-category', cat.id);
            btn.innerHTML = `
                <span class="material-symbols-outlined" style="font-size:16px;">${cat.icon || 'category'}</span>
                ${cat.name}
                <span class="category-pill-count">${count}</span>
            `;
            pillsContainer.appendChild(btn);
        });

        // Pill Click Listener
        const pills = pillsContainer.querySelectorAll('.category-pill');
        pills.forEach(pill => {
            pill.addEventListener('click', () => {
                pills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                selectedCategory = pill.getAttribute('data-category') || '';
                renderComponentsGrid();
            });
        });
    }

    // 5. Render Components Masonry Grid
    function renderComponentsGrid() {
        if (!grid) return;

        let filtered = allComponents;

        if (selectedCategory) {
            filtered = filtered.filter(c => String(c.category_id) === String(selectedCategory));
        }

        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(c => 
                c.name.toLowerCase().includes(q) || 
                (c.description && c.description.toLowerCase().includes(q)) ||
                (c.tags && c.tags.some(t => t.toLowerCase().includes(q)))
            );
        }

        if (filtered.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; padding: 60px 20px; text-align: center; color: #6b7280;">
                    <span class="material-symbols-outlined" style="font-size: 48px; color: #9ca3af; margin-bottom: 12px; display: block;">search_off</span>
                    <h3 style="margin: 0 0 8px 0; font-size: 18px; color: #111827;">No components found</h3>
                    <p style="margin: 0; font-size: 14px;">Try searching with different terms or selecting another category.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = '';
        filtered.forEach(comp => {
            const cardLink = document.createElement('a');
            cardLink.href = `component.html?slug=${comp.slug}`;
            cardLink.className = 'component-card-link';

            const card = document.createElement('div');
            card.className = 'component-card';

            const categoryName = comp.category_name || (allCategories.find(c => c.id === comp.category_id)?.name) || 'General';

            card.innerHTML = `
                <div class="card-preview-container">
                    <div style="pointer-events: none; transform: scale(0.95); display: flex; align-items: center; justify-content: center; width: 100%;">
                        ${comp.html_code}
                    </div>
                </div>
                <div style="padding-top: 16px; flex-grow: 1; display: flex; flex-direction: column;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #7c3aed; background: #f3e8ff; padding: 2px 8px; border-radius: 6px;">${categoryName}</span>
                        ${comp.likes ? `<span style="font-size: 12px; color: #ef4444; display: flex; align-items: center; gap: 3px;"><span class="material-symbols-outlined" style="font-size: 14px;">favorite</span> ${comp.likes}</span>` : ''}
                    </div>
                    <h4 class="component-title" style="margin: 4px 0 6px 0; font-size: 18px;">${comp.name}</h4>
                    <p class="component-desc" style="font-size: 13px; color: #6b7280; margin: 0 0 16px 0; flex-grow: 1;">${comp.description || 'Modular UI snippet for frontend velocity.'}</p>
                    <div class="component-meta" style="margin-top: auto; display: flex; align-items: center; justify-content: space-between;">
                        <span class="tech-stack" style="font-size: 12px; color: #4b5563;">Pure HTML/CSS</span>
                        <span style="font-size: 12px; font-weight: 600; color: #111827; display: flex; align-items: center; gap: 2px;">
                            Customize <span class="material-symbols-outlined" style="font-size: 14px;">arrow_forward</span>
                        </span>
                    </div>
                </div>
            `;

            cardLink.appendChild(card);
            grid.appendChild(cardLink);
        });
    }

    // 6. Setup Upload Modal
    function setupUploadModal() {
        const openBtn = document.getElementById('btn-open-upload-modal');
        const modal = document.getElementById('upload-component-modal');
        const closeBtn = document.getElementById('btn-close-upload-modal');
        const cancelBtn = document.getElementById('btn-cancel-upload');
        const form = document.getElementById('upload-component-form');
        const catSelect = document.getElementById('new-comp-category');

        if (!modal || !openBtn) return;

        // Populate Categories
        if (catSelect) {
            catSelect.innerHTML = allCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }

        const openModal = () => { modal.style.display = 'flex'; };
        const closeModal = () => { modal.style.display = 'none'; };

        openBtn.addEventListener('click', openModal);
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        // Submit Form
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = document.getElementById('btn-submit-upload');
                const origText = submitBtn.innerHTML;
                submitBtn.disabled = true;
                submitBtn.innerHTML = `<span class="material-symbols-outlined" style="animation:spin 1s linear infinite;">progress_activity</span> Uploading...`;

                try {
                    const name = document.getElementById('new-comp-name').value.trim();
                    const categoryId = parseInt(catSelect.value, 10);
                    const desc = document.getElementById('new-comp-desc').value.trim();
                    const htmlCode = document.getElementById('new-comp-html').value;
                    const cssCode = document.getElementById('new-comp-css').value;
                    const rawTags = document.getElementById('new-comp-tags').value.trim();
                    const tags = rawTags ? rawTags.split(',').map(t => t.trim()) : ['Pure HTML & CSS'];

                    const payload = {
                        name,
                        category_id: categoryId,
                        description: desc,
                        html_code: htmlCode,
                        css_code: cssCode,
                        tags,
                        variables: {
                            controls: [
                                { id: 'text', type: 'text', label: 'Text Content', default: 'Preview' },
                                { id: 'variant', type: 'select', label: 'Variant', options: ['Filled', 'Outline', 'Ghost'], default: 'Filled' },
                                { id: 'radius', type: 'slider', label: 'Border Radius', min: 0, max: 24, unit: 'px', default: 8 },
                                { id: 'padX', type: 'slider', label: 'Padding X', min: 8, max: 48, unit: 'px', default: 24 },
                                { id: 'padY', type: 'slider', label: 'Padding Y', min: 4, max: 24, unit: 'px', default: 12 },
                                { id: 'bgColor', type: 'color', label: 'Color Accent', options: ['#1b1c1a', '#7c3aed', '#059669', '#2563eb', '#dc2626'], default: '#7c3aed' }
                            ]
                        }
                    };

                    const res = await UISNIP_API.uploadComponent(payload);
                    closeModal();
                    form.reset();

                    // Re-fetch and update list
                    const compsRes = await UISNIP_API.getComponents();
                    allComponents = compsRes.data || [];
                    renderCategoryPills();
                    renderComponentsGrid();
                    injectAllStyles();

                    // Redirect to the newly created component
                    if (res && res.data && res.data.slug) {
                        window.location.href = `component.html?slug=${res.data.slug}`;
                    }
                } catch (err) {
                    console.error('Failed to upload component:', err);
                    alert(`Upload failed: ${err.message}`);
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = origText;
                }
            });
        }
    }

    // Initialize
    loadData();
});

