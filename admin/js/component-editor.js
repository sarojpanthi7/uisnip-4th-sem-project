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

    function showToast(message) {
        if (!toast) return;
        toastText.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    // 1. Load Categories
    async function init() {
        try {
            const catRes = await UISNIP_ADMIN_API.getAdminCategories();
            const categories = catRes.data || [];
            
            categorySelect.innerHTML = categories.map(c => 
                `<option value="${c.id}">${c.name}</option>`
            ).join('');

            if (isEditMode) {
                await loadComponentForEdit(editId);
            } else {
                updateLivePreview();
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
            htmlTextarea.value = existingComponent.html_code;
            cssTextarea.value = existingComponent.css_code;

            // Update playground defaults if variables exist
            if (existingComponent.variables && existingComponent.variables.controls) {
                existingComponent.variables.controls.forEach(ctrl => {
                    if (ctrl.id === 'text' && pgText) pgText.value = ctrl.default;
                    if (ctrl.id === 'variant' && pgVariant) pgVariant.value = ctrl.default;
                    if (ctrl.id === 'bgColor' && pgColor) pgColor.value = ctrl.default;
                    if (ctrl.id === 'radius' && pgRadius) {
                        pgRadius.value = ctrl.default;
                        if (pgValRadius) pgValRadius.textContent = `${ctrl.default}px`;
                    }
                    if (ctrl.id === 'padX' && pgPadX) {
                        pgPadX.value = ctrl.default;
                        if (pgValPadX) pgValPadX.textContent = `${ctrl.default}px`;
                    }
                    if (ctrl.id === 'padY' && pgPadY) {
                        pgPadY.value = ctrl.default;
                        if (pgValPadY) pgValPadY.textContent = `${ctrl.default}px`;
                    }
                });
            }

            updateLivePreview();
        } catch (err) {
            console.error('Failed to load component for editing:', err);
            alert(`Failed to load component: ${err.message}`);
        }
    }

    // 3. Live Preview & Interaction
    function updateLivePreview() {
        if (!previewCanvas || !injectedStyles) return;

        // Injected CSS
        injectedStyles.textContent = cssTextarea.value;

        // Injected HTML
        let htmlMarkup = htmlTextarea.value;

        // Content replacement if text variable is adjusted
        const customText = pgText ? pgText.value : '';
        if (customText) {
            htmlMarkup = htmlMarkup.replace(/(<span class="btn-text">)([^<]*)(<\/span>)/g, `$1${customText}$3`);
            htmlMarkup = htmlMarkup.replace(/(<h3 class="card-title">)([^<]*)(<\/h3>)/g, `$1${customText}$3`);
            htmlMarkup = htmlMarkup.replace(/(<label class="uisnip-input-label">)([^<]*)(<\/label>)/g, `$1${customText}$3`);
            htmlMarkup = htmlMarkup.replace(/(<div class="stepper-text">)([^<]*)(<\/div>)/g, `$1${customText}$3`);
        }

        previewCanvas.innerHTML = htmlMarkup;

        // Apply interactive playground styles to the first element
        const targetEl = previewCanvas.firstElementChild;
        if (targetEl) {
            const radius = pgRadius ? pgRadius.value : 8;
            const padX = pgPadX ? pgPadX.value : 32;
            const padY = pgPadY ? pgPadY.value : 12;
            const variant = pgVariant ? pgVariant.value : 'Filled';
            const color = pgColor ? pgColor.value : '#1b1c1a';

            targetEl.style.borderRadius = `${radius}px`;
            targetEl.style.padding = `${padY}px ${padX}px`;

            if (variant === 'Filled') {
                targetEl.style.backgroundColor = color;
                targetEl.style.borderColor = 'transparent';
                targetEl.style.color = (color === '#fff' || color === '#ffffff') ? '#111827' : '#ffffff';
            } else if (variant === 'Outline') {
                targetEl.style.backgroundColor = 'transparent';
                targetEl.style.borderColor = color;
                targetEl.style.borderWidth = '2px';
                targetEl.style.borderStyle = 'solid';
                targetEl.style.color = color;
            } else if (variant === 'Ghost') {
                targetEl.style.backgroundColor = 'transparent';
                targetEl.style.border = 'none';
                targetEl.style.color = color;
            }
        }
    }

    // Listen to code edits
    htmlTextarea.addEventListener('input', updateLivePreview);
    cssTextarea.addEventListener('input', updateLivePreview);

    // Listen to playground adjustments
    if (pgText) pgText.addEventListener('input', updateLivePreview);
    if (pgVariant) pgVariant.addEventListener('change', updateLivePreview);
    if (pgColor) pgColor.addEventListener('input', updateLivePreview);
    if (pgRadius) {
        pgRadius.addEventListener('input', (e) => {
            if (pgValRadius) pgValRadius.textContent = `${e.target.value}px`;
            updateLivePreview();
        });
    }
    if (pgPadX) {
        pgPadX.addEventListener('input', (e) => {
            if (pgValPadX) pgValPadX.textContent = `${e.target.value}px`;
            updateLivePreview();
        });
    }
    if (pgPadY) {
        pgPadY.addEventListener('input', (e) => {
            if (pgValPadY) pgValPadY.textContent = `${e.target.value}px`;
            updateLivePreview();
        });
    }

    // 4. Save & Publish Handling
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

        // Build variables controls schema
        const variables = {
            controls: [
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
            status: targetStatus
        };

        // Disable buttons while saving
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

    // Attach listeners
    if (btnPublish) btnPublish.addEventListener('click', () => saveComponent('published'));
    if (btnBottomPublish) btnBottomPublish.addEventListener('click', () => saveComponent('published'));
    if (btnDraft) btnDraft.addEventListener('click', () => saveComponent('draft'));
    if (btnBottomDraft) btnBottomDraft.addEventListener('click', () => saveComponent('draft'));

    // Start
    init();
});

