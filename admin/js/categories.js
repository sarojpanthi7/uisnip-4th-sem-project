// UISNIP Admin Categories Controller
document.addEventListener('DOMContentLoaded', async () => {
    let categories = [];

    const grid = document.getElementById('categories-grid-container');
    const modal = document.getElementById('add-category-modal');
    const openBtn1 = document.getElementById('btn-open-add-cat');
    const openBtn2 = document.getElementById('btn-add-cat-top');
    const closeBtn = document.getElementById('btn-close-cat-modal');
    const cancelBtn = document.getElementById('btn-cancel-cat');
    const form = document.getElementById('add-category-form');

    async function loadCategories() {
        try {
            const res = await UISNIP_ADMIN_API.getAdminCategories();
            categories = res.data || [];
            renderGrid();
        } catch (err) {
            console.error('Error loading categories:', err);
            if (grid) grid.innerHTML = `<div style="color:#ef4444; padding:20px;">Failed to load categories: ${err.message}</div>`;
        }
    }

    function renderGrid() {
        if (!grid) return;
        if (categories.length === 0) {
            grid.innerHTML = `<div style="grid-column: 1 / -1; padding: 40px; text-align: center; color: #6b7280;">No categories found. Click "Add Category" to create one.</div>`;
            return;
        }

        grid.innerHTML = '';
        categories.forEach(cat => {
            const card = document.createElement('div');
            card.className = 'category-card';

            const compCount = cat.component_count || 0;

            card.innerHTML = `
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                        <div class="cat-icon-box">
                            <span class="material-symbols-outlined" style="font-size: 24px;">${cat.icon || 'folder'}</span>
                        </div>
                        <span style="font-size: 12px; font-weight: 600; color: var(--admin-text-muted); background: var(--admin-surface); border: 1px solid var(--admin-border); padding: 3px 10px; border-radius: 9999px;">
                            ${compCount} ${compCount === 1 ? 'component' : 'components'}
                        </span>
                    </div>
                    <h3 style="font-family: var(--admin-font-display); margin: 0 0 4px 0; font-size: 18px; font-weight: 700; color: var(--admin-charcoal);">${cat.name}</h3>
                    <div style="font-size: 12px; color: var(--admin-text-muted); font-family: monospace; margin-bottom: 8px;">slug: ${cat.slug}</div>
                    <p style="font-size: 13px; color: var(--admin-text-muted); line-height: 1.4; margin: 0 0 16px 0;">${cat.description || 'No description provided.'}</p>
                </div>
                <div style="border-top: 1px solid var(--admin-border); padding-top: 12px; display: flex; justify-content: space-between; align-items: center;">
                    <a href="components.html" style="font-size: 13px; color: var(--admin-charcoal); text-decoration: none; font-weight: 600;">
                        View Components &rarr;
                    </a>
                    <button class="btn-delete-cat" data-id="${cat.id}" data-name="${cat.name}" style="background: none; border: none; color: var(--admin-text-muted); cursor: pointer; padding: 4px;" title="Delete Category">
                        <span class="material-symbols-outlined" style="font-size: 18px;">delete</span>
                    </button>
                </div>
            `;

            grid.appendChild(card);
        });

        // Bind delete buttons
        grid.querySelectorAll('.btn-delete-cat').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                const name = btn.getAttribute('data-name');
                if (confirm(`Are you sure you want to delete category "${name}"? Components assigned to this category will become unassigned.`)) {
                    try {
                        await UISNIP_ADMIN_API.deleteAdminCategory(id);
                        loadCategories();
                    } catch (err) {
                        alert(`Failed to delete category: ${err.message}`);
                    }
                }
            });
        });
    }

    // Modal controls
    const showModal = () => { if (modal) modal.style.display = 'flex'; };
    const hideModal = () => { if (modal) modal.style.display = 'none'; };

    if (openBtn1) openBtn1.addEventListener('click', showModal);
    if (openBtn2) openBtn2.addEventListener('click', showModal);
    if (closeBtn) closeBtn.addEventListener('click', hideModal);
    if (cancelBtn) cancelBtn.addEventListener('click', hideModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal();
        });
    }

    // Submit new category
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('btn-submit-cat');
            submitBtn.disabled = true;

            try {
                const name = document.getElementById('cat-name').value.trim();
                const icon = document.getElementById('cat-icon').value.trim() || 'folder';
                const description = document.getElementById('cat-desc').value.trim();

                await UISNIP_ADMIN_API.createAdminCategory({ name, icon, description });
                hideModal();
                form.reset();
                loadCategories();
            } catch (err) {
                console.error('Failed to create category:', err);
                alert(`Error: ${err.message}`);
            } finally {
                submitBtn.disabled = false;
            }
        });
    }

    // Initial load
    loadCategories();
});

