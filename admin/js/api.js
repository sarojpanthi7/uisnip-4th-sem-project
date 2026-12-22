// UISNIP Admin API Client & Session Guard
const API_BASE_URL = (window.location.protocol === 'file:' || (window.location.port && window.location.port !== '3000'))
  ? 'http://localhost:3000'
  : '';

function clearAdminSession() {
  localStorage.removeItem('isAdminLoggedIn');
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
}

function redirectToAdminLogin() {
  clearAdminSession();
  window.location.replace('../landing/login.html');
}

function getAdminToken() {
  const isLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
  const token = localStorage.getItem('adminToken');
  if (!isLoggedIn || !token) {
    redirectToAdminLogin();
    return null;
  }
  return token;
}

// Enforce authentication immediately when any admin page loads
getAdminToken();

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.admin-logout').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      redirectToAdminLogin();
    });
  });
});

async function adminFetch(path, options = {}) {
  const token = getAdminToken();
  if (!token) throw new Error('Admin authentication required');

  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`
  };

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (res.status === 401) {
    redirectToAdminLogin();
    throw new Error('Admin session expired');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Request failed (${res.status})`);
  }
  return await res.json();
}

const API = {
  getAdminDashboard() {
    return adminFetch('/api/admin/dashboard');
  },

  getAdminComponents(params = {}) {
    const query = new URLSearchParams(params).toString();
    return adminFetch(`/api/admin/components${query ? '?' + query : ''}`);
  },

  getAdminComponent(id) {
    return adminFetch(`/api/admin/components/${encodeURIComponent(id)}`);
  },

  createAdminComponent(data) {
    return adminFetch('/api/admin/components', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateAdminComponent(id, data) {
    return adminFetch(`/api/admin/components/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  deleteAdminComponent(id) {
    return adminFetch(`/api/admin/components/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  getAdminCategories() {
    return adminFetch('/api/admin/categories');
  },

  createAdminCategory(data) {
    return adminFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  deleteAdminCategory(id) {
    return adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }
};

window.UISNIP_ADMIN_API = API;
