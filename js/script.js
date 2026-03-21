const API_URL = 'https://finanzas-api.ubunifusoft.digital/api';
let chartObj = null;

// UI Utilities
const showLoading = () => document.getElementById('loading').classList.remove('hidden');
const hideLoading = () => document.getElementById('loading').classList.add('hidden');
const showToast = (msg, type = 'success') => {
    const c = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast toast-${type}`; t.textContent = msg;
    c.appendChild(t); setTimeout(() => t.remove(), 3000);
};

// API Wrapper
async function api(endpoint, options = {}) {
    showLoading();
    try {
        const token = localStorage.getItem('token');
        const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        
        const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        
        if (!res.ok) {
            if (res.status === 401) { logout(); throw new Error('Sesión expirada'); }
            if (err.includes('ck_fuente_pago')) {
                err = "No se pudo procesar el movimiento con la cuenta seleccionada. Intente usar otro método o fuente de pago.";
            } else if (err.includes('cuenta_tipo_check')) {
                err = "El tipo de cuenta seleccionado no es válido.";
            }
            showToast(err, 'error');
            throw new Error(err);
        }
        return data;
    } catch (e) {
        console.error(e);
        if (e.message === 'Failed to fetch') showToast('Error de conexión con la API', 'error');
        throw e;
    } finally {
        hideLoading();
    }
}

// Auth
function switchAuthTab(tab) {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.textContent.toLowerCase().includes(tab)));
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-pass').value;
    try {
        const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        finishAuth(res.data);
    } catch (e) {}
}

async function handleRegister(e) {
    e.preventDefault();
    const nombre = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-pass').value;
    try {
        const res = await api('/auth/registro', { method: 'POST', body: JSON.stringify({ nombre, email, password }) });
        showToast('¡Registro Exitoso!');
        finishAuth(res.data);
    } catch (e) {}
}

function finishAuth(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('wsId', data.workspaces?.[0]?.id || '');
    localStorage.setItem('wsName', data.workspaces?.[0]?.nombre || 'Principal');
    bootApp();
}

function logout() {
    localStorage.clear();
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
}

// Navigation & Boot
function navigate(route) {
    document.querySelectorAll('.section-view').forEach(s => s.classList.add('hidden'));
    document.getElementById(`view-${route}`).classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.getAttribute('onclick').includes(route)));
    
    if (route === 'dashboard') loadDashboard();
    if (route === 'categories') loadCategories();
    if (route === 'beneficiaries') loadBeneficiaries();
    if (route === 'accounts') loadAccounts();
    if (route === 'transactions') {
        loadCategories(true);
        loadBeneficiaries(true);
        loadAccounts(true);
        // default date to today
        document.getElementById('tx-fecha').valueAsDate = new Date();
    }
}

function bootApp() {
    if (!localStorage.getItem('token')) {
        logout();
        return;
    }
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
    document.getElementById('workspace-name').textContent = localStorage.getItem('wsName') || 'Workspace';
    
    // Populate Dash filters
    const m = document.getElementById('dash-month');
    const y = document.getElementById('dash-year');
    if (m.options.length === 0) {
        ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'].forEach((mes, i) => {
            m.add(new Option(mes, i+1));
        });
        m.value = new Date().getMonth() + 1;
    }
    if (y.options.length === 0) {
        const curr = new Date().getFullYear();
        for (let i = curr - 2; i <= curr + 1; i++) y.add(new Option(i, i));
        y.value = curr;
    }
    navigate('dashboard');
}

// --- Accounts ---
async function loadAccounts(forDropdown = false) {
    const wsId = localStorage.getItem('wsId');
    if (!wsId) return;
    try {
        const res = await api(`/cuentas?workspaceId=${wsId}`);
        const list = res.data || [];
        if (forDropdown) {
            const sel = document.getElementById('tx-cuenta');
            sel.innerHTML = '<option value="">Seleccione...</option>';
            list.forEach(i => sel.add(new Option(i.nombre, i.id)));
        } else {
            const tbody = document.getElementById('acc-list');
            tbody.innerHTML = list.length ? '' : '<tr><td colspan="3">Sin cuentas</td></tr>';
            list.forEach(i => {
                tbody.innerHTML += `<tr><td>${i.nombre}</td><td>${i.tipo}</td><td>${i.moneda}</td></tr>`;
            });
        }
    } catch (e) {}
}

async function handleAccount(e) {
    e.preventDefault();
    try {
        await api('/cuentas', {
            method: 'POST', 
            body: JSON.stringify({
                workspaceId: parseInt(localStorage.getItem('wsId')),
                nombre: document.getElementById('acc-name').value,
                tipo: document.getElementById('acc-tipo').value,
                moneda: 'COP', saldoInicial: 0
            })
        });
        showToast('Cuenta creada');
        e.target.reset();
        loadAccounts();
    } catch (e) {}
}

// --- Categories ---
let allCategories = [];
async function loadCategories(forDropdown = false) {
    const wsId = localStorage.getItem('wsId');
    if (!wsId) return;
    try {
        const res = await api(`/categorias?workspaceId=${wsId}`);
        allCategories = res.data || [];
        if (forDropdown) {
            filterCategories();
        } else {
            const tbody = document.getElementById('cat-list');
            tbody.innerHTML = allCategories.length ? '' : '<tr><td colspan="3">Sin categorías</td></tr>';
            allCategories.forEach(i => {
                const badge = i.tipo === 'INGRESO' ? 'badge-success' : 'badge-danger';
                tbody.innerHTML += `<tr><td>${i.nombre}</td><td><span class="badge ${badge}">${i.tipo}</span></td><td>${i.activa ? 'Activa' : 'Inactiva'}</td></tr>`;
            });
        }
    } catch (e) {}
}

async function handleCategory(e) {
    e.preventDefault();
    try {
        await api('/categorias', {
            method: 'POST', 
            body: JSON.stringify({
                workspaceId: parseInt(localStorage.getItem('wsId')),
                nombre: document.getElementById('cat-name').value,
                tipo: document.getElementById('cat-tipo').value
            })
        });
        showToast('Categoría creada');
        e.target.reset();
        loadCategories();
    } catch (e) {}
}

// --- Beneficiaries ---
async function loadBeneficiaries(forDropdown = false) {
    const wsId = localStorage.getItem('wsId');
    if (!wsId) return;
    try {
        const res = await api(`/beneficiarios?workspaceId=${wsId}`);
        const list = res.data || [];
        if (forDropdown) {
            const sel = document.getElementById('tx-beneficiario');
            sel.innerHTML = '<option value="">Ninguno</option>';
            list.forEach(i => sel.add(new Option(i.nombre, i.id)));
        } else {
            const tbody = document.getElementById('ben-list');
            tbody.innerHTML = list.length ? '' : '<tr><td colspan="2">Sin beneficiarios</td></tr>';
            list.forEach(i => {
                tbody.innerHTML += `<tr><td>${i.nombre}</td><td>${i.activo ? 'Activo' : 'Inactivo'}</td></tr>`;
            });
        }
    } catch (e) {}
}

async function handleBeneficiary(e) {
    e.preventDefault();
    try {
        await api('/beneficiarios', {
            method: 'POST', 
            body: JSON.stringify({
                workspaceId: parseInt(localStorage.getItem('wsId')),
                nombre: document.getElementById('ben-name').value
            })
        });
        showToast('Beneficiario creado');
        e.target.reset();
        loadBeneficiaries();
    } catch (e) {}
}

// --- Transactions ---
function filterCategories() {
    const tipo = document.getElementById('tx-tipo').value;
    const sel = document.getElementById('tx-categoria');
    sel.innerHTML = '<option value="">Seleccione...</option>';
    allCategories.filter(c => !tipo || c.tipo === tipo).forEach(i => sel.add(new Option(i.nombre, i.id)));
}

async function handleTransaction(e) {
    e.preventDefault();
    if (allCategories.length === 0) {
        showToast('Debe existir al menos una categoría antes de registrar movimientos.', 'error');
        return;
    }
    const payload = {
        workspaceId: parseInt(localStorage.getItem('wsId')),
        tipo: document.getElementById('tx-tipo').value,
        categoriaId: parseInt(document.getElementById('tx-categoria').value),
        beneficiarioId: document.getElementById('tx-beneficiario').value ? parseInt(document.getElementById('tx-beneficiario').value) : null,
        itemPresupuestoId: null,
        fecha: document.getElementById('tx-fecha').value,
        monto: parseFloat(document.getElementById('tx-monto').value),
        descripcion: document.getElementById('tx-desc').value,
        medioPago: document.getElementById('tx-tipo').value === 'INGRESO' ? 'TRANSFERENCIA' : 'EFECTIVO',
        cuentaId: parseInt(document.getElementById('tx-cuenta').value),
        tarjetaCreditoId: null
    };
    
    try {
        await api('/transactions', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Movimiento registrado satisfactoriamente');
        e.target.reset();
    } catch (err) {
        // Error is caught by api()
    }
}

// --- Dashboard ---
async function loadDashboard() {
    const wsId = localStorage.getItem('wsId');
    if (!wsId) return;
    const mes = document.getElementById('dash-month').value;
    const anio = document.getElementById('dash-year').value;
    try {
        const res = await api(`/dashboard/resumen-mensual?workspaceId=${wsId}&anio=${anio}&mes=${mes}`);
        const d = res.data || { totalIngresos: 0, totalGastos: 0, balanceNeto: 0 };
        
        const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
        document.getElementById('dash-in').textContent = fmt.format(d.totalIngresos);
        document.getElementById('dash-out').textContent = fmt.format(d.totalGastos);
        document.getElementById('dash-balance').textContent = fmt.format(d.balanceNeto);
        
        if (chartObj) chartObj.destroy();
        if (typeof Chart === 'undefined') return;
        chartObj = new Chart(document.getElementById('chart'), {
            type: 'doughnut',
            data: {
                labels: ['Ingresos', 'Gastos'],
                datasets: [{ data: [d.totalIngresos, d.totalGastos], backgroundColor: ['#10b981', '#ef4444'], hoverOffset: 4 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: '#f8fafc' } } }
            }
        });
    } catch (e) {}
}

// Init
window.addEventListener('DOMContentLoaded', bootApp);
