document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('admin-login-form');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const errorMsg = document.getElementById('login-error');
    const togglePasswordBtn = document.getElementById('toggle-password');

    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);

            const icon = togglePasswordBtn.querySelector('.material-symbols-outlined');
            icon.textContent = type === 'password' ? 'visibility_off' : 'visibility';
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = emailInput.value.trim();
            const password = passwordInput.value.trim();
            errorMsg.style.display = 'none';

            try {
                const res = await window.UISNIP_API.adminLogin(email, password);
                if (res && res.success && res.data?.token) {
                    localStorage.setItem('isAdminLoggedIn', 'true');
                    localStorage.setItem('adminToken', res.data.token);
                    localStorage.setItem('adminUser', JSON.stringify(res.data));
                    window.location.href = '../admin/components.html';
                    return;
                }
                throw new Error('Invalid email or password');
            } catch (err) {
                errorMsg.textContent = err.message || 'Invalid email or password';
                errorMsg.style.display = 'block';
            }
        });
    }
});
