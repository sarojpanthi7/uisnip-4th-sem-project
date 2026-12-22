// UISNIP Navbar Interactions
document.addEventListener('DOMContentLoaded', () => {
    // Dropdown toggles
    const dropdownWrappers = document.querySelectorAll('.dropdown-wrapper');
    dropdownWrappers.forEach(wrapper => {
        const trigger = wrapper.querySelector('.dropdown-trigger');
        if (trigger) {
            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                wrapper.classList.toggle('open');
            });
        }
    });

    document.addEventListener('click', () => {
        dropdownWrappers.forEach(w => w.classList.remove('open'));
    });
});

