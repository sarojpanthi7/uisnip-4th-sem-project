// UISNIP Admin Components Management Controller
document.addEventListener('DOMContentLoaded', async () => {
    let allComponents = [];
    let allCategories = [];

    const tableBody = document.getElementById('components-table-body');
    const searchInput = document.getElementById('table-search-input');
    const headerSearch = document.getElementById('header-search-input');
    const catFilter = document.getElementById('table-category-filter');
    const statusFilter = document.getElementById('table-status-filter');
    const featuredFilter = document.getElementById('table-featured-filter');

    const statTotalComps = document.getElementById('stat-total-comps');
    const statPublished = document.getElementById('stat-published-comps');
    const statFeatured = document.getElementById('stat-featured-comps');
    const statTotalCats = document.getElementById('stat-total-cats');

    async function loadData() {
        try {
            const [dashRes, compsRes, catsRes] = await Promise.all([
                UISNIP_ADMIN_API.getAdminDashboard(),
                UISNIP_ADMIN_API.getAdminComponents(),
                UISNIP_ADMIN_API.getAdminCategories()
            ]);

            allComponents = compsRes.data || [];
            allCategories = catsRes.data || [];

            if (dashRes && dashRes.data && dashRes.data.stats) {
                const s = dashRes.data.stats;
                if (statTotalComps) statTotalComps.textContent = s.totalComponents;
                if (statPublished) statPublished.textContent = s.published;
                if (statFeatured) statFeatured.textContent = s.featured || 0;
                if (statTotalCats) statTotalCats.textContent = s.totalCategories;
            }

            if (catFilter) {
                catFilter.innerHTML = '<option value="">All Categories</option>' +
                    allCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
            }

            renderTable();
        } catch (err) {
            console.error('Failed to load admin components:', err);
            if (tableBody) {
                tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:32px; color:var(--admin-error);">Error loading components: ${err.message}. Ensure backend is running.</td></tr>`;
            }
        }
    }

    function updateStats() {
        if (statTotalComps) statTotalComps.textContent = allComponents.length;
        if (statPublished) statPublished.textContent = allComponents.filter(c => c.status === 'published').length;
        if (statFeatured) statFeatured.textContent = allComponents.filter(c => Boolean(c.is_featured)).length;
    }

    function renderTable() {
        if (!tableBody) return;

        let filtered = allComponents;
        const query = (searchInput?.value || headerSearch?.value || '').toLowerCase().trim();
        const selectedCat = catFilter?.value || '';
        const selectedStatus = statusFilter?.value || '';
        const selectedFeatured = featuredFilter?.value || '';

        if (query) {
            filtered = filtered.filter(c =>
                c.name.toLowerCase().includes(query) ||
                (c.slug && c.slug.toLowerCase().includes(query)) ||
                (c.category_name && c.category_name.toLowerCase().includes(query))
            );
        }

        if (selectedCat) {
            filtered = filtered.filter(c => String(c.category_id) === String(selectedCat));
        }

        if (selectedStatus) {
            filtered = filtered.filter(c => c.status === selectedStatus);
        }

        if (selectedFeatured === 'true') {
            filtered = filtered.filter(c => Boolean(c.is_featured));
        } else if (selectedFeatured === 'false') {
            filtered = filtered.filter(c => !c.is_featured);
        }

        if (filtered.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 48px; color: var(--admin-text-muted);">
                        <span class="material-symbols-outlined" style="font-size: 36px; color: rgba(27, 28, 26, 0.35); margin-bottom: 8px; display: block;">category</span>
                        No components found matching the criteria.
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = '';
        filtered.forEach(comp => {
            const tr = document.createElement('tr');

            const isPublished = comp.status === 'published';
            const statusBadge = isPublished
                ? `<span class="badge-published">Published</span>`
                : `<span class="badge-draft">Draft</span>`;

            const isFeatured = Boolean(comp.is_featured);
            const featuredBtn = `
                <button
                    class="btn-feature-toggle ${isFeatured ? 'active' : ''}"
                    data-id="${comp.id}"
                    title="${isFeatured ? 'Remove from Home Community Favorites' : 'Show in Home Community Favorites'}"
                >
                    <span class="material-symbols-outlined" style="font-size: 14px;">${isFeatured ? 'star' : 'star_outline'}</span>
                    ${isFeatured ? 'Featured' : 'Feature'}
                </button>
            `;

            const tagsHtml = (comp.tags && Array.isArray(comp.tags) && comp.tags.length > 0)
                ? comp.tags.slice(0, 2).map(t => `<span class="table-tag">${t}</span>`).join('')
                : '<span class="text-muted">-</span>';

            tr.innerHTML = `
                <td>
                    <div style="font-weight: 600; color: var(--admin-charcoal);">${comp.name}</div>
                    <div style="font-size: 12px; color: var(--admin-text-muted); font-family: monospace; margin-top: 2px;">/${comp.slug}</div>
                </td>
                <td>
                    <span style="display: inline-flex; align-items: center; gap: 6px; font-weight: 500; font-size: 13px; color: var(--admin-charcoal);">
                        <span class="material-symbols-outlined" style="font-size: 16px; color: var(--admin-text-muted);">folder</span>
                        ${comp.category_name || 'Unassigned'}
                    </span>
                </td>
                <td>${statusBadge}</td>
                <td>${featuredBtn}</td>
                <td>${tagsHtml}</td>
                <td>
                    <div class="action-links" style="justify-content: flex-end;">
                        <a href="../landing/component.html?slug=${comp.slug}" target="_blank" class="table-action-btn" title="View on Website">
                            <span class="material-symbols-outlined" style="font-size: 18px;">visibility</span>
                        </a>
                        <a href="edit-component.html?id=${comp.id}" class="table-action-btn" title="Edit Component">
                            <span class="material-symbols-outlined" style="font-size: 18px;">edit</span>
                        </a>
                        <button class="table-action-btn danger btn-delete-comp" data-id="${comp.id}" data-name="${comp.name}" title="Delete Component">
                            <span class="material-symbols-outlined" style="font-size: 18px;">delete</span>
                        </button>
                    </div>
                </td>
            `;

            tableBody.appendChild(tr);
        });

        tableBody.querySelectorAll('.btn-feature-toggle').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                const comp = allComponents.find(c => String(c.id) === String(id));
                if (!comp) return;

                const nextState = !Boolean(comp.is_featured);
                btn.disabled = true;
                try {
                    await UISNIP_ADMIN_API.updateAdminComponent(id, { is_featured: nextState });
                    comp.is_featured = nextState;
                    renderTable();
                    updateStats();
                } catch (err) {
                    alert(`Failed to update featured status: ${err.message}`);
                    btn.disabled = false;
                }
            });
        });

        tableBody.querySelectorAll('.btn-delete-comp').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                if (confirm(`Are you sure you want to delete component "${name}"?`)) {
                    try {
                        await UISNIP_ADMIN_API.deleteAdminComponent(id);
                        allComponents = allComponents.filter(c => String(c.id) !== String(id));
                        renderTable();
                        updateStats();
                    } catch (err) {
                        alert(`Failed to delete: ${err.message}`);
                    }
                }
            });
        });
    }

    if (searchInput) searchInput.addEventListener('input', renderTable);
    if (headerSearch) headerSearch.addEventListener('input', (e) => {
        if (searchInput) searchInput.value = e.target.value;
        renderTable();
    });
    if (catFilter) catFilter.addEventListener('change', renderTable);
    if (statusFilter) statusFilter.addEventListener('change', renderTable);
    if (featuredFilter) featuredFilter.addEventListener('change', renderTable);

    loadData();
});
