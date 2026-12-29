// UISNIP Landing Page Main Script
document.addEventListener('DOMContentLoaded', () => {
    // 1. Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId && targetId !== '#') {
                const target = document.querySelector(targetId);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });

    // 2. Hero search bar navigation
    const heroSearchInput = document.getElementById('hero-search-input');
    const heroSearchBtn = document.getElementById('hero-search-btn');

    function handleHeroSearch() {
        const q = heroSearchInput ? heroSearchInput.value.trim() : '';
        window.location.href = q
            ? `components.html?search=${encodeURIComponent(q)}`
            : 'components.html';
    }

    if (heroSearchBtn) {
        heroSearchBtn.addEventListener('click', handleHeroSearch);
    }
    if (heroSearchInput) {
        heroSearchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleHeroSearch();
            }
        });
    }

    // 3. Load Actual Uploaded Components dynamically from PostgreSQL API
    const favoritesGrid = document.getElementById('community-favorites-grid');
    const favoritesStyles = document.getElementById('favorites-injected-styles');

    function escapeText(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async function loadCommunityFavorites() {
        if (!favoritesGrid || !window.UISNIP_API) return;

        try {
            const res = await window.UISNIP_API.getComponents({ limit: 6 });
            const items = res.data || [];

            if (items.length === 0) {
                favoritesGrid.innerHTML = `
                    <div class="component-card" style="text-align: center; padding: 48px 24px;">
                        <h4 class="component-title">No Published Components Yet</h4>
                        <p class="component-desc">Upload components from the Admin Panel and they will appear here automatically.</p>
                        <a href="components.html" class="btn-secondary favorite-card-link">EXPLORE CATALOG</a>
                    </div>
                `;
                return;
            }

            if (favoritesStyles) {
                favoritesStyles.textContent = items
                    .map(comp => {
                        if (!comp.css_code) return '';
                        const scoped = window.UISNIP_CSS
                            ? window.UISNIP_CSS.scopeComponentCss(comp.css_code, `.uisnip-scope-${comp.id}`)
                            : comp.css_code;
                        return `/* ${comp.name} */\n${scoped}`;
                    })
                    .join('\n\n');
            }

            favoritesGrid.innerHTML = items.map((comp, idx) => {
                const variantClass = `component-card-${(idx % 4) + 1}`;
                const isListCard = comp.category_slug === 'lists';
                const targetUrl = isListCard
                    ? 'lists.html'
                    : `component.html?slug=${encodeURIComponent(comp.slug)}`;
                const ctaLabel = isListCard ? 'OPEN LIST BUILDER' : 'GET SNIPPET';
                const categoryName = escapeText(comp.category_name || 'Component');
                const compName = escapeText(comp.name);
                const compDesc = escapeText(comp.description || 'Modular HTML and CSS snippet ready for your project.');
                const featuredBadge = comp.is_featured
                    ? `<span style="display:inline-flex; align-items:center; gap:3px; font-size:10px; font-weight:700; color:var(--color-charcoal); background:rgba(27,28,26,0.06); padding:3px 8px; border-radius:9999px;"><span class="material-symbols-outlined" style="font-size:12px;">star</span> Featured</span>`
                    : '';

                return `
                    <div class="component-card ${variantClass}">
                        <a href="${targetUrl}" class="favorite-preview-box" aria-label="Preview ${compName}">
                            <div class="uisnip-scope-${comp.id}" style="pointer-events: none; transform: scale(0.95); display: flex; align-items: center; justify-content: center; width: 100%;">
                                ${comp.html_code || ''}
                            </div>
                        </a>
                        <div class="favorite-card-meta">
                            <span class="favorite-cat-pill">${categoryName}</span>
                            ${featuredBadge}
                        </div>
                        <a href="${targetUrl}">
                            <h4 class="component-title">${compName}</h4>
                        </a>
                        <p class="component-desc">${compDesc}</p>
                        <a href="${targetUrl}" class="btn-secondary favorite-card-link">${ctaLabel}</a>
                    </div>
                `;
            }).join('');
        } catch (err) {
            console.error('Failed to load community favorites:', err);
            favoritesGrid.innerHTML = `
                <div class="component-card" style="text-align: center; padding: 48px 24px;">
                    <h4 class="component-title">Unable to Load Components</h4>
                    <p class="component-desc">Ensure the UISNIP backend server is running, or browse the component library directly.</p>
                    <a href="components.html" class="btn-secondary favorite-card-link">BROWSE COMPONENTS</a>
                </div>
            `;
        }
    }

    loadCommunityFavorites();
});
