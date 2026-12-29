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

function getStoredAdminUser() {
  try {
    return JSON.parse(localStorage.getItem('adminUser') || 'null');
  } catch {
    return null;
  }
}

function showPasswordFeedback(el, type, message) {
  el.className = `admin-modal-feedback ${type}`;
  el.textContent = message;
}

function clearPasswordFeedback(el) {
  el.className = 'admin-modal-feedback';
  el.textContent = '';
}

function buildChangePasswordModal() {
  const existing = document.getElementById('admin-change-password-modal');
  if (existing) return existing;

  const fields = [
    { id: 'cp-current-password', label: 'Current Password', autocomplete: 'current-password', placeholder: 'Enter current password' },
    { id: 'cp-new-password', label: 'New Password', autocomplete: 'new-password', placeholder: 'At least 6 characters' },
    { id: 'cp-confirm-password', label: 'Confirm New Password', autocomplete: 'new-password', placeholder: 'Re-enter new password' }
  ];

  const fieldsHtml = fields.map(f => `
    <div class="form-group">
      <label class="form-label" for="${f.id}">${f.label}</label>
      <div class="admin-password-wrap">
        <input type="password" id="${f.id}" class="form-input" placeholder="${f.placeholder}" autocomplete="${f.autocomplete}" required>
        <button type="button" class="admin-password-toggle" data-target="${f.id}" aria-label="Toggle password visibility">
          <span class="material-symbols-outlined" style="font-size: 18px;">visibility_off</span>
        </button>
      </div>
    </div>
  `).join('');

  const overlay = document.createElement('div');
  overlay.id = 'admin-change-password-modal';
  overlay.className = 'admin-modal-overlay';
  overlay.innerHTML = `
    <div class="admin-modal-card" role="dialog" aria-modal="true" aria-labelledby="cp-modal-title">
      <div class="admin-modal-header">
        <div>
          <h3 id="cp-modal-title" class="admin-modal-title">Change Password</h3>
          <p class="admin-modal-subtitle">Update your admin account password stored in PostgreSQL.</p>
        </div>
        <button type="button" class="admin-modal-close" id="cp-close-btn" aria-label="Close modal">
          <span class="material-symbols-outlined" style="font-size: 20px;">close</span>
        </button>
      </div>
      <form id="admin-change-password-form" autocomplete="off" style="display: flex; flex-direction: column; gap: 14px;">
        ${fieldsHtml}
        <div id="cp-feedback" class="admin-modal-feedback" role="alert"></div>
        <div style="display: flex; gap: 10px; margin-top: 6px;">
          <button type="button" id="cp-cancel-btn" class="btn-admin-secondary" style="flex: 1; justify-content: center;">Cancel</button>
          <button type="submit" id="cp-submit-btn" class="btn-admin-primary" style="flex: 2; justify-content: center;">Update Password</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);

  const form = overlay.querySelector('#admin-change-password-form');
  const feedback = overlay.querySelector('#cp-feedback');
  const submitBtn = overlay.querySelector('#cp-submit-btn');

  const closeModal = () => {
    overlay.classList.remove('open');
    form.reset();
    clearPasswordFeedback(feedback);
    overlay.querySelectorAll('.admin-password-toggle').forEach(btn => {
      const input = document.getElementById(btn.getAttribute('data-target'));
      if (input) input.type = 'password';
      const icon = btn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = 'visibility_off';
    });
  };

  overlay.querySelector('#cp-close-btn').addEventListener('click', closeModal);
  overlay.querySelector('#cp-cancel-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
  });

  overlay.querySelectorAll('.admin-password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.getAttribute('data-target'));
      if (!input) return;
      const nextType = input.type === 'password' ? 'text' : 'password';
      input.type = nextType;
      const icon = btn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = nextType === 'password' ? 'visibility_off' : 'visibility';
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearPasswordFeedback(feedback);

    const currentPassword = document.getElementById('cp-current-password').value;
    const newPassword = document.getElementById('cp-new-password').value;
    const confirmPassword = document.getElementById('cp-confirm-password').value;

    if (newPassword.length < 6) {
      showPasswordFeedback(feedback, 'error', 'New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showPasswordFeedback(feedback, 'error', 'New passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      showPasswordFeedback(feedback, 'error', 'New password must be different from your current password.');
      return;
    }

    submitBtn.disabled = true;
    try {
      const res = await API.changeAdminPassword({ currentPassword, newPassword });
      showPasswordFeedback(feedback, 'success', res.message || 'Password updated successfully.');
      form.reset();
      setTimeout(closeModal, 900);
    } catch (err) {
      showPasswordFeedback(feedback, 'error', err.message || 'Failed to update password.');
    } finally {
      submitBtn.disabled = false;
    }
  });

  return overlay;
}

function openChangePasswordModal() {
  const modal = buildChangePasswordModal();
  modal.classList.add('open');
  const firstInput = document.getElementById('cp-current-password');
  if (firstInput) firstInput.focus();
}

function initAdminSidebarAccount() {
  const sidebar = document.querySelector('.admin-sidebar');
  if (sidebar && !sidebar.querySelector('.admin-sidebar-footer')) {
    const footer = document.createElement('div');
    footer.className = 'admin-sidebar-footer';
    footer.innerHTML = `
      <div class="admin-user-card">
        <div class="admin-user-info">
          <div class="admin-user-details">
            <div class="admin-avatar">A</div>
            <div class="admin-user-text">
              <h4>Admin User</h4>
              <p>admin@uisnip.com</p>
            </div>
          </div>
        </div>
        <div class="admin-user-actions">
          <button type="button" class="admin-user-action admin-change-password">
            <span class="material-symbols-outlined" style="font-size: 16px;">key</span> Change Password
          </button>
          <a href="../landing/login.html" class="admin-logout">
            <span class="material-symbols-outlined" style="font-size: 16px;">logout</span> Logout
          </a>
        </div>
      </div>
    `;
    sidebar.appendChild(footer);
  }

  const user = getStoredAdminUser();
  if (user) {
    const displayName = user.username ? `${user.username.charAt(0).toUpperCase()}${user.username.slice(1)} User` : 'Admin User';
    document.querySelectorAll('.admin-user-text h4').forEach(el => { el.textContent = displayName; });
    if (user.email) {
      document.querySelectorAll('.admin-user-text p').forEach(el => { el.textContent = user.email; });
    }
    const avatarChar = (user.username || user.email || 'A').charAt(0).toUpperCase();
    document.querySelectorAll('.admin-avatar').forEach(el => { el.textContent = avatarChar; });
  }

  document.querySelectorAll('.admin-change-password').forEach(btn => {
    btn.addEventListener('click', openChangePasswordModal);
  });

  document.querySelectorAll('.admin-logout').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      redirectToAdminLogin();
    });
  });
}

document.addEventListener('DOMContentLoaded', initAdminSidebarAccount);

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
  },

  changeAdminPassword(data) {
    return adminFetch('/api/admin/password', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }
};

window.UISNIP_ADMIN_API = API;
