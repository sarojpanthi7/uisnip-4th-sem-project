// UISNIP Browse Components Library Controller
document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    let allCategories = [];
    let allComponents = [];
    let selectedCategory = (urlParams.get('category') || '').trim();
    let searchQuery = (urlParams.get('search') || '').trim().toLowerCase();

    const grid = document.getElementById('components-grid');
    const pillsContainer = document.getElementById('category-pills-container');
    const totalCountBadge = document.getElementById('total-count-badge');
    const sidebarList = document.getElementById('sidebar-categories-list');
    const sidebarSearch = document.getElementById('sidebar-search-input');
    const injectedStyles = document.getElementById('components-injected-styles');

    if (sidebarSearch && searchQuery) {
        sidebarSearch.value = searchQuery;
    }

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
        } catch (err) {
            console.error('Failed to load components:', err);
            grid.innerHTML = `<div style="padding:40px; text-align:center; color:#ef4444; grid-column:1/-1;">Error loading components: ${err.message}. Ensure backend is running.</div>`;
        }
    }

    // 2. Inject CSS Styles for All Previews (scoped per component ID so shared class names do not collide)
    function injectAllStyles() {
        if (!injectedStyles) return;
        let combinedCss = '';
        allComponents.forEach(comp => {
            if (comp.css_code) {
                const scoped = window.UISNIP_CSS
                    ? window.UISNIP_CSS.scopeComponentCss(comp.css_code, `.uisnip-scope-${comp.id}`)
                    : comp.css_code;
                combinedCss += `\n/* Component ${comp.id}: ${comp.name} */\n${scoped}\n`;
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

        // Sidebar Search (filters sidebar links and component grid)
        if (sidebarSearch) {
            sidebarSearch.addEventListener('input', (e) => {
                const val = e.target.value.toLowerCase().trim();
                searchQuery = val;
                renderComponentsGrid();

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
                    <div class="uisnip-scope-${comp.id}" style="pointer-events: none; transform: scale(0.95); display: flex; align-items: center; justify-content: center; width: 100%;">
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

    // Initialize
    loadData();
});

