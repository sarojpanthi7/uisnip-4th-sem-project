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
            
            try {
                if (window.UISNIP_API) {
                    const res = await window.UISNIP_API.adminLogin(email, password);
                    if (res && res.success) {
                        errorMsg.style.display = 'none';
                        localStorage.setItem('isAdminLoggedIn', 'true');
                        localStorage.setItem('adminUser', JSON.stringify(res.data));
                        window.location.href = '../admin/components.html';
                        return;
                    }
                }
            } catch (err) {
                console.warn('API login check failed, evaluating fallback:', err.message);
            }

            // Fallback check
            if (email === 'admin@uisnip.com' && password === 'admin123') {
                errorMsg.style.display = 'none';
                localStorage.setItem('isAdminLoggedIn', 'true');
                window.location.href = '../admin/components.html';
            } else {
                errorMsg.textContent = 'Invalid email or password';
                errorMsg.style.display = 'block';
            }
        });
    }
});
