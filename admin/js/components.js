// UISNIP Admin Components Management Controller
document.addEventListener('DOMContentLoaded', async () => {
    let allComponents = [];
    let allCategories = [];

    const tableBody = document.getElementById('components-table-body');
    const searchInput = document.getElementById('table-search-input');
    const headerSearch = document.getElementById('header-search-input');
    const catFilter = document.getElementById('table-category-filter');
    const statusFilter = document.getElementById('table-status-filter');

    const statTotalComps = document.getElementById('stat-total-comps');
    const statPublished = document.getElementById('stat-published-comps');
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

            // Update stats
            if (dashRes && dashRes.data && dashRes.data.stats) {
                const s = dashRes.data.stats;
                if (statTotalComps) statTotalComps.textContent = s.totalComponents;
                if (statPublished) statPublished.textContent = s.published;
                if (statTotalCats) statTotalCats.textContent = s.totalCategories;
            }

            // Populate category filter dropdown
            if (catFilter) {
                catFilter.innerHTML = '<option value="">All Categories</option>' +
                    allCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
            }

            renderTable();
        } catch (err) {
            console.error('Failed to load admin components:', err);
            if (tableBody) {
                tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:32px; color:#ef4444;">Error loading components: ${err.message}. Ensure backend is running.</td></tr>`;
            }
        }
    }

    function renderTable() {
        if (!tableBody) return;

        let filtered = allComponents;
        const query = (searchInput?.value || headerSearch?.value || '').toLowerCase().trim();
        const selectedCat = catFilter?.value || '';
        const selectedStatus = statusFilter?.value || '';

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

        if (filtered.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 48px; color: #6b7280;">
                        <span class="material-symbols-outlined" style="font-size: 36px; color: #9ca3af; margin-bottom: 8px; display: block;">category</span>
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

            const tagsHtml = (comp.tags && Array.isArray(comp.tags))
                ? comp.tags.slice(0, 2).map(t => `<span style="font-size:11px; background:#f3f4f6; color:#4b5563; padding:2px 8px; border-radius:10px; margin-right:4px;">${t}</span>`).join('')
                : '-';

            tr.innerHTML = `
                <td>
                    <div style="font-weight: 600; color: #111827;">${comp.name}</div>
                    <div style="font-size: 12px; color: #9ca3af; font-family: monospace;">/${comp.slug}</div>
                </td>
                <td>
                    <span style="display: inline-flex; align-items: center; gap: 4px; font-weight: 500; font-size: 13px; color: #374151;">
                        <span class="material-symbols-outlined" style="font-size: 16px; color: #7c3aed;">folder</span>
                        ${comp.category_name || 'Unassigned'}
                    </span>
                </td>
                <td>${statusBadge}</td>
                <td>${tagsHtml}</td>
                <td>
                    <div class="action-links" style="display: flex; gap: 12px; align-items: center;">
                        <a href="../landing/component.html?slug=${comp.slug}" target="_blank" class="action-link" style="color: #2563eb;" title="View on Website">
                            <span class="material-symbols-outlined" style="font-size: 16px;">visibility</span>
                        </a>
                        <a href="edit-component.html?id=${comp.id}" class="action-link" style="color: #4b5563;" title="Edit Component">
                            <span class="material-symbols-outlined" style="font-size: 16px;">edit</span>
                        </a>
                        <button class="btn-delete-comp" data-id="${comp.id}" data-name="${comp.name}" style="background:none; border:none; color: #ef4444; cursor: pointer; padding: 0;" title="Delete Component">
                            <span class="material-symbols-outlined" style="font-size: 16px;">delete</span>
                        </button>
                    </div>
                </td>
            `;

            tableBody.appendChild(tr);
        });

        // Bind delete buttons
        const deleteBtns = tableBody.querySelectorAll('.btn-delete-comp');
        deleteBtns.forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                if (confirm(`Are you sure you want to delete component "${name}"?`)) {
                    try {
                        await UISNIP_ADMIN_API.deleteAdminComponent(id);
                        allComponents = allComponents.filter(c => String(c.id) !== String(id));
                        renderTable();
                        if (statTotalComps) statTotalComps.textContent = allComponents.length;
                    } catch (err) {
                        alert(`Failed to delete: ${err.message}`);
                    }
                }
            });
        });
    }

    // Filter listeners
    if (searchInput) searchInput.addEventListener('input', renderTable);
    if (headerSearch) headerSearch.addEventListener('input', (e) => {
        if (searchInput) searchInput.value = e.target.value;
        renderTable();
    });
    if (catFilter) catFilter.addEventListener('change', renderTable);
    if (statusFilter) statusFilter.addEventListener('change', renderTable);

    // Initial load
    loadData();
});

