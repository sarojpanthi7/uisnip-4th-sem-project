// UISNIP Interactive List Builder (UL, OL, DL/DT/DD)
document.addEventListener('DOMContentLoaded', () => {
    const MARKER_OPTIONS = {
        ul: [
            { value: 'disc', label: 'Disc •' },
            { value: 'circle', label: 'Circle ◦' },
            { value: 'square', label: 'Square ▪' },
            { value: '—', label: 'Dash —' },
            { value: '✓', label: 'Check ✓' }
        ],
        ol: [
            { value: 'decimal', label: '1, 2, 3' },
            { value: 'decimal-leading-zero', label: '01, 02' },
            { value: 'lower-alpha', label: 'a, b, c' },
            { value: 'upper-roman', label: 'I, II, III' }
        ],
        dl: [
            { value: 'stacked', label: 'Stacked' },
            { value: 'grid', label: '2-Col Grid' },
            { value: 'accent', label: 'Accent Bar' }
        ]
    };

    const DEFAULT_STATE = {
        type: 'ul',
        marker: 'disc',
        layout: 'plain',
        fontSize: 15,
        gap: 10,
        indent: 20,
        markerColor: '#1b1c1a',
        textColor: '#1b1c1a',
        items: [
            { text: 'Modular Snippets', desc: 'Pure HTML and CSS components ready to drop in.' },
            { text: 'Zero Dependencies', desc: 'No heavy runtime bundles or external frameworks.' },
            { text: 'Instant Customization', desc: 'Switch varieties and copy clean code in one click.' }
        ]
    };

    let state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    let activeTab = 'html';

    // DOM refs
    const itemsEditor = document.getElementById('list-items-editor');
    const newItemInput = document.getElementById('new-list-item-input');
    const newDescInput = document.getElementById('new-list-desc-input');
    const btnAddItem = document.getElementById('btn-add-list-item');
    const bulkInput = document.getElementById('bulk-list-input');
    const btnApplyBulk = document.getElementById('btn-apply-bulk');
    const previewContainer = document.getElementById('list-preview-container');
    const dynamicStyle = document.getElementById('dynamic-list-style');

    const codeHtmlEl = document.getElementById('list-code-html');
    const codeCssEl = document.getElementById('list-code-css');
    const codeTextEl = document.getElementById('list-code-text');

    const typeButtons = document.querySelectorAll('#ctrl-list-type .control-toggle');
    const markerGroup = document.getElementById('ctrl-marker-style');
    const markerLabel = document.getElementById('label-marker-style');
    const layoutButtons = document.querySelectorAll('#ctrl-layout-style .control-toggle');

    const fontSizeSlider = document.getElementById('ctrl-font-size');
    const gapSlider = document.getElementById('ctrl-item-gap');
    const indentSlider = document.getElementById('ctrl-indent');
    const valFontSize = document.getElementById('val-font-size');
    const valGap = document.getElementById('val-item-gap');
    const valIndent = document.getElementById('val-indent');

    const markerSwatches = document.querySelectorAll('#ctrl-marker-colors .color-swatch[data-color]');
    const customMarkerColor = document.getElementById('custom-marker-color');

    const toast = document.getElementById('toast-notify');
    const toastMsg = document.getElementById('toast-message');

    function showToast(msg) {
        if (!toast || !toastMsg) return;
        toastMsg.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2200);
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function highlightHTML(code) {
        return code.replace(/(<\/?)([a-zA-Z0-9\-]+)([^>]*?)(\/?>)|([^<]+)/g, (match, open, tagName, attrs, close, text) => {
            if (text !== undefined) return escapeHtml(text);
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

    function copyText(text, btn, message = 'Copied to clipboard!') {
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
        if (btn) {
            const orig = btn.innerHTML;
            btn.innerHTML = `<span class="material-symbols-outlined">check</span> Copied!`;
            setTimeout(() => { btn.innerHTML = orig; }, 1600);
        }
        showToast(message);
    }

    function syncInputVisibility() {
        const isDl = state.type === 'dl';
        if (newItemInput) {
            newItemInput.placeholder = isDl ? 'Term (<dt>)...' : 'Add a new item...';
        }
        if (newDescInput) {
            newDescInput.style.display = isDl ? 'block' : 'none';
        }
        if (markerLabel) {
            markerLabel.textContent = isDl ? 'DL Style Variety' : 'Marker Variety';
        }
    }

    function renderMarkerOptions() {
        if (!markerGroup) return;
        const options = MARKER_OPTIONS[state.type] || MARKER_OPTIONS.ul;
        if (!options.some(o => o.value === state.marker)) {
            state.marker = options[0].value;
        }
        markerGroup.innerHTML = options.map(opt => `
            <button class="control-toggle ${opt.value === state.marker ? 'active' : ''}" data-marker="${escapeHtml(opt.value)}" style="min-width: 64px; padding: 6px 8px;">
                ${escapeHtml(opt.label)}
            </button>
        `).join('');

        markerGroup.querySelectorAll('.control-toggle').forEach(btn => {
            btn.addEventListener('click', () => {
                markerGroup.querySelectorAll('.control-toggle').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.marker = btn.getAttribute('data-marker');
                if (state.type === 'ul') {
                    const isCustom = state.marker === '—' || state.marker === '✓';
                    state.indent = isCustom ? 0 : Math.max(20, state.indent);
                    if (indentSlider) indentSlider.value = state.indent;
                    if (valIndent) valIndent.textContent = `${state.indent}px`;
                }
                updateOutputs();
            });
        });
    }

    function renderItemsEditor() {
        if (!itemsEditor) return;
        itemsEditor.innerHTML = '';
        const isDl = state.type === 'dl';

        state.items.forEach((item, idx) => {
            const row = document.createElement('div');
            row.className = 'list-item-row';
            row.style.flexDirection = isDl ? 'column' : 'row';
            row.style.alignItems = isDl ? 'stretch' : 'center';

            if (isDl) {
                row.innerHTML = `
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span style="font-size: 11px; font-weight: 700; color: rgba(27,28,26,0.45); width: 22px;">DT</span>
                        <input type="text" class="list-item-input list-item-term" style="font-weight:600;" value="${escapeHtml(item.text)}" placeholder="Term...">
                        <button class="list-item-action move-up" title="Move up" type="button" ${idx === 0 ? 'disabled style="opacity:0.3;"' : ''}>
                            <span class="material-symbols-outlined" style="font-size:15px;">arrow_upward</span>
                        </button>
                        <button class="list-item-action move-down" title="Move down" type="button" ${idx === state.items.length - 1 ? 'disabled style="opacity:0.3;"' : ''}>
                            <span class="material-symbols-outlined" style="font-size:15px;">arrow_downward</span>
                        </button>
                        <button class="list-item-action delete" title="Remove item" type="button">
                            <span class="material-symbols-outlined" style="font-size:15px;">close</span>
                        </button>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; border-top:1px solid rgba(27,28,26,0.06); padding-top:4px;">
                        <span style="font-size: 11px; font-weight: 700; color: rgba(27,28,26,0.45); width: 22px;">DD</span>
                        <input type="text" class="list-item-input list-item-desc" style="color:rgba(27,28,26,0.72);" value="${escapeHtml(item.desc || '')}" placeholder="Description...">
                    </div>
                `;
                row.querySelector('.list-item-term').addEventListener('input', (e) => {
                    state.items[idx].text = e.target.value;
                    updateOutputs();
                });
                row.querySelector('.list-item-desc').addEventListener('input', (e) => {
                    state.items[idx].desc = e.target.value;
                    updateOutputs();
                });
            } else {
                row.innerHTML = `
                    <span style="font-size: 11px; font-weight: 700; color: rgba(27,28,26,0.4); width: 18px; text-align: center;">${idx + 1}</span>
                    <input type="text" class="list-item-input" value="${escapeHtml(item.text)}" aria-label="List item ${idx + 1}">
                    <button class="list-item-action move-up" title="Move up" type="button" ${idx === 0 ? 'disabled style="opacity:0.3;"' : ''}>
                        <span class="material-symbols-outlined" style="font-size:15px;">arrow_upward</span>
                    </button>
                    <button class="list-item-action move-down" title="Move down" type="button" ${idx === state.items.length - 1 ? 'disabled style="opacity:0.3;"' : ''}>
                        <span class="material-symbols-outlined" style="font-size:15px;">arrow_downward</span>
                    </button>
                    <button class="list-item-action delete" title="Remove item" type="button">
                        <span class="material-symbols-outlined" style="font-size:15px;">close</span>
                    </button>
                `;
                row.querySelector('.list-item-input').addEventListener('input', (e) => {
                    state.items[idx].text = e.target.value;
                    updateOutputs();
                });
            }

            row.querySelector('.move-up').addEventListener('click', () => {
                if (idx > 0) {
                    [state.items[idx - 1], state.items[idx]] = [state.items[idx], state.items[idx - 1]];
                    renderItemsEditor();
                    updateOutputs();
                }
            });

            row.querySelector('.move-down').addEventListener('click', () => {
                if (idx < state.items.length - 1) {
                    [state.items[idx + 1], state.items[idx]] = [state.items[idx], state.items[idx + 1]];
                    renderItemsEditor();
                    updateOutputs();
                }
            });

            row.querySelector('.delete').addEventListener('click', () => {
                if (state.items.length <= 1) {
                    showToast('List must have at least one item');
                    return;
                }
                state.items.splice(idx, 1);
                renderItemsEditor();
                updateOutputs();
            });

            itemsEditor.appendChild(row);
        });
    }

    function generateHTML() {
        if (state.type === 'dl') {
            const classList = ['uisnip-dl', `uisnip-dl--${state.marker}`];
            if (state.layout !== 'plain') classList.push(`uisnip-dl--${state.layout}`);
            const entries = state.items.map(item =>
                `  <dt>${escapeHtml(item.text)}</dt>\n  <dd>${escapeHtml(item.desc || 'Description details...')}</dd>`
            ).join('\n');
            return `<dl class="${classList.join(' ')}">\n${entries}\n</dl>`;
        }

        const tag = state.type === 'ol' ? 'ol' : 'ul';
        const classList = ['uisnip-list', `uisnip-list--${state.type}`];
        if (state.layout !== 'plain') classList.push(`uisnip-list--${state.layout}`);
        const liLines = state.items.map(item => `  <li>${escapeHtml(item.text)}</li>`).join('\n');
        return `<${tag} class="${classList.join(' ')}">\n${liLines}\n</${tag}>`;
    }

    function generateCSS() {
        if (state.type === 'dl') {
            const cardCss = state.layout === 'card'
                ? `\n  background: #ffffff;\n  border: 1px solid rgba(27, 28, 26, 0.1);\n  border-radius: 12px;\n  padding: 20px 24px;`
                : '';

            if (state.marker === 'grid') {
                return `.uisnip-dl {
  display: grid;
  grid-template-columns: minmax(130px, auto) 1fr;
  gap: ${state.gap}px 20px;
  margin: 0;
  padding-left: ${state.indent}px;
  font-size: ${state.fontSize}px;
  line-height: 1.5;
  color: ${state.textColor};${cardCss}
}

.uisnip-dl dt {
  font-weight: 700;
  color: ${state.markerColor};
}

.uisnip-dl dd {
  margin: 0;
  opacity: 0.78;
}${state.layout === 'divided' ? `\n\n.uisnip-dl dd {\n  padding-bottom: ${state.gap}px;\n  border-bottom: 1px dashed rgba(27, 28, 26, 0.16);\n}\n\n.uisnip-dl dd:last-child {\n  padding-bottom: 0;\n  border-bottom: none;\n}` : ''}`;
            }

            if (state.marker === 'accent') {
                return `.uisnip-dl {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding-left: ${state.indent}px;
  font-size: ${state.fontSize}px;
  line-height: 1.5;
  color: ${state.textColor};${cardCss}
}

.uisnip-dl dt {
  font-weight: 700;
  color: ${state.markerColor};
  border-left: 3px solid ${state.markerColor};
  padding-left: 12px;
}

.uisnip-dl dd {
  margin: 2px 0 ${state.gap}px 0;
  border-left: 3px solid ${state.markerColor};
  padding-left: 12px;
  opacity: 0.78;
}

.uisnip-dl dd:last-child {
  margin-bottom: 0;
}`;
            }

            return `.uisnip-dl {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding-left: ${state.indent}px;
  font-size: ${state.fontSize}px;
  line-height: 1.5;
  color: ${state.textColor};${cardCss}
}

.uisnip-dl dt {
  font-weight: 700;
  color: ${state.markerColor};
}

.uisnip-dl dd {
  margin: 2px 0 ${state.gap}px 0;
  opacity: 0.78;
}

.uisnip-dl dd:last-child {
  margin-bottom: 0;
}${state.layout === 'divided' ? `\n\n.uisnip-dl dd {\n  padding-bottom: ${state.gap}px;\n  border-bottom: 1px dashed rgba(27, 28, 26, 0.16);\n}\n\n.uisnip-dl dd:last-child {\n  border-bottom: none;\n  padding-bottom: 0;\n}` : ''}`;
        }

        const isCustomUlMarker = state.type === 'ul' && (state.marker === '—' || state.marker === '✓');
        const isNativeMarker = (state.type === 'ul' && !isCustomUlMarker) || state.type === 'ol';
        const indentValue = isNativeMarker ? `${Math.max(16, state.indent)}px` : `${state.indent}px`;
        const cardCss = state.layout === 'card'
            ? `\n  background: #ffffff;\n  border: 1px solid rgba(27, 28, 26, 0.1);\n  border-radius: 12px;\n  padding: 18px 22px 18px ${isNativeMarker ? Math.max(36, state.indent + 16) : 22}px;`
            : '';

        let baseCss = `.uisnip-list {
  display: flex;
  flex-direction: column;
  gap: ${state.gap}px;
  margin: 0;
  padding-left: ${indentValue};
  font-size: ${state.fontSize}px;
  line-height: 1.5;
  color: ${state.textColor};
  list-style-type: ${isNativeMarker ? state.marker : 'none'};${cardCss}
}`;

        if (isNativeMarker) {
            baseCss += `\n\n.uisnip-list li::marker {\n  color: ${state.markerColor};\n  font-weight: 600;\n}`;
        } else {
            const safeMarker = state.marker.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            baseCss += `\n\n.uisnip-list li {\n  position: relative;\n  padding-left: 22px;\n}\n\n.uisnip-list li::before {\n  content: "${safeMarker}";\n  position: absolute;\n  left: 0;\n  color: ${state.markerColor};\n  font-weight: 700;\n}`;
        }

        if (state.layout === 'divided') {
            baseCss += `\n\n.uisnip-list li {\n  padding-bottom: ${state.gap}px;\n  border-bottom: 1px dashed rgba(27, 28, 26, 0.18);\n}\n\n.uisnip-list li:last-child {\n  padding-bottom: 0;\n  border-bottom: none;\n}`;
        }

        return baseCss;
    }

    function toRoman(num) {
        const vals = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
        let res = '';
        let n = num;
        for (const [v, sym] of vals) {
            while (n >= v) { res += sym; n -= v; }
        }
        return res;
    }

    function generatePlainText() {
        if (state.type === 'dl') {
            return state.items.map(item => `${item.text}\n  ${item.desc || ''}`.trimEnd()).join('\n\n');
        }
        return state.items.map((item, idx) => {
            if (state.type === 'ol') {
                if (state.marker === 'decimal-leading-zero') return `${String(idx + 1).padStart(2, '0')}. ${item.text}`;
                if (state.marker === 'lower-alpha') return `${String.fromCharCode(97 + (idx % 26))}. ${item.text}`;
                if (state.marker === 'upper-roman') return `${toRoman(idx + 1)}. ${item.text}`;
                return `${idx + 1}. ${item.text}`;
            }
            if (state.type === 'ul') {
                const sym = state.marker === 'circle'
                    ? '◦'
                    : (state.marker === 'square' ? '▪' : (state.marker === '—' || state.marker === '✓' ? state.marker : '•'));
                return `${sym} ${item.text}`;
            }
            return `${item.text}`;
        }).join('\n');
    }

    function updateOutputs() {
        const html = generateHTML();
        const css = generateCSS();
        const plain = generatePlainText();

        if (dynamicStyle) dynamicStyle.textContent = css;
        if (previewContainer) previewContainer.innerHTML = html;
        if (codeHtmlEl) codeHtmlEl.innerHTML = highlightHTML(html);
        if (codeCssEl) codeCssEl.innerHTML = highlightCSS(css);
        if (codeTextEl) codeTextEl.textContent = plain;

        window._listHtml = html;
        window._listCss = css;
        window._listText = plain;
    }

    // Bind Type Toggles
    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            typeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.type = btn.getAttribute('data-type');
            if (state.type === 'dl') {
                state.indent = 0;
                if (indentSlider) indentSlider.value = 0;
                if (valIndent) valIndent.textContent = '0px';
            } else if (state.indent === 0) {
                state.indent = 20;
                if (indentSlider) indentSlider.value = 20;
                if (valIndent) valIndent.textContent = '20px';
            }
            syncInputVisibility();
            renderMarkerOptions();
            renderItemsEditor();
            updateOutputs();
        });
    });

    // Bind Layout Toggles
    layoutButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            layoutButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.layout = btn.getAttribute('data-layout');
            updateOutputs();
        });
    });

    // Sliders
    if (fontSizeSlider) {
        fontSizeSlider.addEventListener('input', (e) => {
            state.fontSize = parseInt(e.target.value, 10);
            if (valFontSize) valFontSize.textContent = `${state.fontSize}px`;
            updateOutputs();
        });
    }
    if (gapSlider) {
        gapSlider.addEventListener('input', (e) => {
            state.gap = parseInt(e.target.value, 10);
            if (valGap) valGap.textContent = `${state.gap}px`;
            updateOutputs();
        });
    }
    if (indentSlider) {
        indentSlider.addEventListener('input', (e) => {
            state.indent = parseInt(e.target.value, 10);
            if (valIndent) valIndent.textContent = `${state.indent}px`;
            updateOutputs();
        });
    }

    // Colors
    markerSwatches.forEach(swatch => {
        swatch.addEventListener('click', () => {
            markerSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            state.markerColor = swatch.getAttribute('data-color');
            updateOutputs();
        });
    });
    if (customMarkerColor) {
        customMarkerColor.addEventListener('input', (e) => {
            markerSwatches.forEach(s => s.classList.remove('active'));
            state.markerColor = e.target.value;
            customMarkerColor.parentElement.style.backgroundColor = e.target.value;
            updateOutputs();
        });
    }

    // Add item
    function addNewItem() {
        const val = newItemInput ? newItemInput.value.trim() : '';
        if (!val) return;
        const desc = newDescInput ? newDescInput.value.trim() : '';
        state.items.push({ text: val, desc: desc || 'Description details...' });
        newItemInput.value = '';
        if (newDescInput) newDescInput.value = '';
        renderItemsEditor();
        updateOutputs();
    }
    if (btnAddItem) btnAddItem.addEventListener('click', addNewItem);
    if (newItemInput) {
        newItemInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addNewItem();
            }
        });
    }
    if (newDescInput) {
        newDescInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addNewItem();
            }
        });
    }

    // Bulk paste lines (supports "Term: Description" for <dl>)
    if (btnApplyBulk && bulkInput) {
        btnApplyBulk.addEventListener('click', () => {
            const lines = bulkInput.value
                .split('\n')
                .map(line => line.trim().replace(/^([-*•—–✓✔★]|\d+[.)]|[a-zA-Z][.)])\s+/, '').trim())
                .filter(Boolean);
            if (lines.length === 0) {
                showToast('Paste at least one line first');
                return;
            }
            state.items = lines.map(line => {
                const sepIdx = line.indexOf(':');
                if (sepIdx > 0 && sepIdx < line.length - 1) {
                    return {
                        text: line.slice(0, sepIdx).trim(),
                        desc: line.slice(sepIdx + 1).trim()
                    };
                }
                return { text: line, desc: 'Description details...' };
            });
            renderItemsEditor();
            updateOutputs();
            showToast(`Loaded ${lines.length} list items`);
        });
    }

    // Tabs
    const codeTabs = document.querySelectorAll('.code-tab');
    const tabContents = {
        html: document.getElementById('tab-html'),
        css: document.getElementById('tab-css'),
        text: document.getElementById('tab-text')
    };
    codeTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            codeTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeTab = tab.getAttribute('data-tab');
            Object.keys(tabContents).forEach(k => {
                if (tabContents[k]) tabContents[k].style.display = k === activeTab ? 'block' : 'none';
            });
        });
    });

    // Copy buttons
    const btnCopyActive = document.getElementById('btn-copy-active-code');
    if (btnCopyActive) {
        btnCopyActive.addEventListener('click', () => {
            const text = activeTab === 'css' ? window._listCss : (activeTab === 'text' ? window._listText : window._listHtml);
            copyText(text, btnCopyActive);
        });
    }
    const btnCopyHtml = document.getElementById('btn-copy-list-html');
    if (btnCopyHtml) btnCopyHtml.addEventListener('click', () => copyText(window._listHtml, btnCopyHtml, 'HTML copied!'));

    const btnCopyCss = document.getElementById('btn-copy-list-css');
    if (btnCopyCss) btnCopyCss.addEventListener('click', () => copyText(window._listCss, btnCopyCss, 'CSS copied!'));

    function getCombinedSnippet() {
        return `<style>\n${window._listCss}\n</style>\n\n${window._listHtml}`;
    }

    const btnCopyBoth = document.getElementById('btn-copy-list-both');
    if (btnCopyBoth) {
        btnCopyBoth.addEventListener('click', () => {
            copyText(getCombinedSnippet(), btnCopyBoth, 'HTML + CSS copied!');
        });
    }

    const btnOneClickCopy = document.getElementById('btn-one-click-copy');
    if (btnOneClickCopy) {
        btnOneClickCopy.addEventListener('click', () => {
            copyText(getCombinedSnippet(), btnOneClickCopy, 'HTML + CSS copied!');
        });
    }

    const btnCopyText = document.getElementById('btn-copy-list-text');
    if (btnCopyText) btnCopyText.addEventListener('click', () => copyText(window._listText, btnCopyText, 'Plain text list copied!'));

    // Reset button
    const btnReset = document.getElementById('btn-reset-list');
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            state = JSON.parse(JSON.stringify(DEFAULT_STATE));
            typeButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-type') === state.type));
            layoutButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-layout') === state.layout));
            if (fontSizeSlider) fontSizeSlider.value = state.fontSize;
            if (gapSlider) gapSlider.value = state.gap;
            if (indentSlider) indentSlider.value = state.indent;
            if (valFontSize) valFontSize.textContent = `${state.fontSize}px`;
            if (valGap) valGap.textContent = `${state.gap}px`;
            if (valIndent) valIndent.textContent = `${state.indent}px`;
            markerSwatches.forEach(s => s.classList.toggle('active', s.getAttribute('data-color') === state.markerColor));
            syncInputVisibility();
            renderMarkerOptions();
            renderItemsEditor();
            updateOutputs();
            showToast('List builder reset');
        });
    }

    // Initialize
    syncInputVisibility();
    renderMarkerOptions();
    renderItemsEditor();
    updateOutputs();
});
