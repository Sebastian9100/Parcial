// UI Helpers
function showLoading() {
    document.getElementById('loading-overlay').classList.remove('hidden');
}

function hideLoading() {
    document.getElementById('loading-overlay').classList.add('hidden');
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Router
function navigate(route) {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    
    if (route === 'auth') {
        document.getElementById('app-layout').classList.add('hidden');
        document.getElementById('auth-view').classList.remove('hidden');
        return;
    }

    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-layout').classList.remove('hidden');

    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.route === route);
    });

    const viewContent = document.getElementById(`view-${route}`);
    if (viewContent) {
        viewContent.classList.remove('hidden');
    }

    // Call specific logic per route
    switch(route) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'categories':
            loadCategories();
            break;
        case 'beneficiaries':
            loadBeneficiaries();
            break;
        case 'transactions':
            loadCategories(true);
            loadBeneficiaries(true);
            if (typeof loadCuentas === 'function') loadCuentas();
            break;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Setup modal close listeners
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').classList.add('hidden');
        });
    });

    setupAuthListeners();
    setupDashboardListeners();
    setupCategoryListeners();
    setupBeneficiaryListeners();
    setupTransactionListeners();

    // Setup navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            navigate(e.target.dataset.route);
        });
    });

    document.getElementById('btn-logout').addEventListener('click', logout);

    // Initial application boot
    if (checkAuth()) {
        try {
            await loadWorkspace();
            navigate('dashboard');
        } catch (e) {
            logout();
        }
    } else {
        navigate('auth');
    }
});
