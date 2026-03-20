const BASE_URL = 'https://finanzas-api.ubunifusoft.digital/api';

async function request(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
        ...options,
        headers
    };

    try {
        if (!options.hideSpinner) showLoading();
        
        const response = await fetch(`${BASE_URL}${endpoint}`, config);
        
        let data = {};
        const text = await response.text();
        if (text) {
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.warn('Response is not JSON', text);
            }
        }

        if (!response.ok) {
            let errorMsg = data.mensaje || 'Ha ocurrido un error inesperado';
            
            if (response.status === 401) {
                showToast('Sesión expirada', 'error');
                logout();
                throw new Error('Unauthorized');
            }
            if (response.status === 403) {
                errorMsg = 'No tienes permiso para realizar esta acción';
            }
            if (response.status === 400 && data.errors) {
                errorMsg = Object.values(data.errors).join(', ');
            }
            
            showToast(errorMsg, 'error');
            throw new Error(errorMsg);
        }

        return data;
    } catch (error) {
        if (error.message !== 'Unauthorized' && error.message !== 'Failed to fetch') {
            console.error('API Error:', error);
        } else if (error.message === 'Failed to fetch') {
            showToast('Error de conexión con el servidor', 'error');
        }
        throw error;
    } finally {
        if (!options.hideSpinner) hideLoading();
    }
}
