function checkAuth() {
    return !!localStorage.getItem('token');
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('workspaceId');
    localStorage.removeItem('workspaceName');
    navigate('auth');
}

function setupAuthListeners() {
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');

    tabLogin.addEventListener('click', () => {
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        formLogin.classList.remove('hidden');
        formRegister.classList.add('hidden');
    });

    tabRegister.addEventListener('click', () => {
        tabRegister.classList.add('active');
        tabLogin.classList.remove('active');
        formRegister.classList.remove('hidden');
        formLogin.classList.add('hidden');
    });

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const res = await request('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });
            await handleAuthSuccess(res.data);
        } catch (error) {
            // Handled in api.js
        }
    });

    formRegister.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nombre = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;

        try {
            const res = await request('/auth/registro', {
                method: 'POST',
                body: JSON.stringify({ nombre, email, password })
            });
            showToast('Registro exitoso. Bienvenido!');
            await handleAuthSuccess(res.data);
        } catch (error) {
            // Handled in api.js
        }
    });
}

async function handleAuthSuccess(data) {
    if (data && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({ email: data.email, nombre: data.nombre }));
        
        if (data.workspaces && data.workspaces.length > 0) {
            localStorage.setItem('workspaceId', data.workspaces[0].id);
            localStorage.setItem('workspaceName', data.workspaces[0].nombre);
        }
        
        await loadWorkspace();
        navigate('dashboard');
    } else {
        showToast('Respuesta de autenticación inválida', 'error');
    }
}
