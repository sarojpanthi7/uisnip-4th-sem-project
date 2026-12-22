// UISNIP Admin API Client
const API_BASE_URL = (window.location.protocol === 'file:' || (window.location.port && window.location.port !== '3000'))
  ? 'http://localhost:3000'
  : '';

const API = {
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
  },

  async getAdminDashboard() {
    const res = await fetch(`${API_BASE_URL}/api/admin/dashboard`);
    if (!res.ok) throw new Error('Failed to load dashboard stats');
    return await res.json();
  },

  async getAdminComponents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE_URL}/api/admin/components${query ? '?' + query : ''}`);
    if (!res.ok) throw new Error('Failed to load admin components');
    return await res.json();
  },

  async getAdminComponent(id) {
    const res = await fetch(`${API_BASE_URL}/api/admin/components/${id}`);
    if (!res.ok) throw new Error('Failed to load component');
    return await res.json();
  },

  async createAdminComponent(data) {
    const res = await fetch(`${API_BASE_URL}/api/admin/components`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Failed to create component');
    }
    return await res.json();
  },

  async updateAdminComponent(id, data) {
    const res = await fetch(`${API_BASE_URL}/api/admin/components/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Failed to update component');
    }
    return await res.json();
  },

  async deleteAdminComponent(id) {
    const res = await fetch(`${API_BASE_URL}/api/admin/components/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete component');
    return await res.json();
  },

  async getAdminCategories() {
    const res = await fetch(`${API_BASE_URL}/api/admin/categories`);
    if (!res.ok) throw new Error('Failed to load categories');
    return await res.json();
  },

  async createAdminCategory(data) {
    const res = await fetch(`${API_BASE_URL}/api/admin/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || 'Failed to create category');
    }
    return await res.json();
  },

  async deleteAdminCategory(id) {
    const res = await fetch(`${API_BASE_URL}/api/admin/categories/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to delete category');
    return await res.json();
  }
};

window.UISNIP_ADMIN_API = API;

