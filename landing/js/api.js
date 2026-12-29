const API_BASE_URL = 'http://localhost:3000';

const API = {
  async getCategories() {
    const res = await fetch(`${API_BASE_URL}/api/public/categories`);
    if (!res.ok) throw new Error('Failed to load categories');
    return await res.json();
  },

  async getComponents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/api/public/components${query ? '?' + query : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load components');
    return await res.json();
  },

  async getComponent(idOrSlug) {
    const res = await fetch(`${API_BASE_URL}/api/public/components/${encodeURIComponent(idOrSlug)}`);
    if (!res.ok) throw new Error('Component not found');
    return await res.json();
  },

  async likeComponent(id) {
    const res = await fetch(`${API_BASE_URL}/api/public/components/${id}/like`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to like component');
    return await res.json();
  },

  async adminLogin(email, password) {
    const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Invalid credentials');
    }
    return await res.json();
  }
};

function splitCssSelectors(selectorText) {
  const selectors = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < selectorText.length; i++) {
    const ch = selectorText[i];
    if (ch === '(' || ch === '[') depth++;
    else if ((ch === ')' || ch === ']') && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      if (current.trim()) selectors.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) selectors.push(current.trim());
  return selectors;
}

/**
 * Scope top-level CSS selectors to a wrapper selector so multiple components
 * sharing class names (e.g. .uisnip-btn) never override one another on grid pages.
 */
function scopeComponentCss(cssText, scopeSelector) {
  if (!cssText || !scopeSelector) return '';
  const stripped = String(cssText).replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '';
  let i = 0;

  while (i < stripped.length) {
    const braceOpen = stripped.indexOf('{', i);
    if (braceOpen === -1) break;

    const prelude = stripped.slice(i, braceOpen).trim();
    let depth = 1;
    let pos = braceOpen + 1;
    while (pos < stripped.length && depth > 0) {
      if (stripped[pos] === '{') depth++;
      else if (stripped[pos] === '}') depth--;
      pos++;
    }
    const body = stripped.slice(braceOpen + 1, pos - 1);
    i = pos;

    if (!prelude) continue;

    if (/^@(keyframes|-webkit-keyframes|font-face)/i.test(prelude)) {
      out += `${prelude} {${body}}\n`;
    } else if (/^@/.test(prelude)) {
      out += `${prelude} {\n${scopeComponentCss(body, scopeSelector)}}\n`;
    } else {
      const scoped = splitCssSelectors(prelude)
        .map(sel => (sel === ':root' || sel.startsWith(scopeSelector)) ? sel : `${scopeSelector} ${sel}`)
        .join(', ');
      out += `${scoped} {${body}}\n`;
    }
  }

  return out;
}

/**
 * Update declarations inside a single CSS rule block (defaulting to the first rule)
 * without touching :hover states or corrupting similar property names (e.g. background-color vs color).
 */
function updateCssRule(cssText, updates, selectorRegex = null) {
  const css = String(cssText || '');
  const ruleRegex = selectorRegex
    ? new RegExp(`(${selectorRegex}[^{}]*\\{)([\\s\\S]*?)(\\})`, 'i')
    : /([^{}]+\{)([\s\S]*?)(\})/;
  const match = css.match(ruleRegex);
  if (!match) return css;

  let body = match[2];
  Object.entries(updates).forEach(([prop, value]) => {
    const propPattern = prop === 'background-color'
      ? '(?:background-color|background)'
      : prop.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const declRegex = new RegExp(`(^|\\n|;)([ \\t]*)(${propPattern})(\\s*:\\s*)([^;\\n]+)(;)`, 'i');

    if (declRegex.test(body)) {
      body = body.replace(declRegex, (m, prefix, indent, matchedProp, colon) => {
        const targetProp = prop === 'background-color' ? prop : matchedProp;
        return `${prefix}${indent}${targetProp}${colon}${value};`;
      });
    } else {
      const trimmedEnd = body.replace(/\s*$/, '');
      body = `${trimmedEnd}\n  ${prop}: ${value};\n`;
    }
  });

  return css.replace(ruleRegex, (m, open, _oldBody, close) => `${open}${body}${close}`);
}

window.UISNIP_API = API;
window.UISNIP_CSS = { scopeComponentCss, updateCssRule };
