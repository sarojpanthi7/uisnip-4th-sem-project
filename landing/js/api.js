// UISNIP Public API Client
const API_BASE_URL = (window.location.protocol === 'file:' || (window.location.port && window.location.port !== '3000'))
  ? 'http://localhost:3000'
  : '';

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

window.UISNIP_API = API;
