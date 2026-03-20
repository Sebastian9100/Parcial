let categoriesFetched = false;

function hasCategories() {
    return categoriesFetched;
}

async function loadCategories(forDropdown = false) {
    const workspaceId = getWorkspaceId();
    if (!workspaceId) return;

    try {
        const res = await request(`/categorias?workspaceId=${workspaceId}`);
        const categories = res.data || [];
        categoriesFetched = categories.length > 0;

        if (forDropdown) {
            populateCategoryDropdown(categories);
        } else {
            renderCategoriesTable(categories);
        }
    } catch (error) {
        console.error('Error loading categories', error);
    }
}

function renderCategoriesTable(categories) {
    const tbody = document.getElementById('categories-list');
    tbody.innerHTML = '';
    
    if (categories.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:var(--text-muted)">No hay categorías registradas</td></tr>';
        return;
    }

    categories.forEach(cat => {
        const tr = document.createElement('tr');
        const badgeClass = cat.tipo === 'INGRESO' ? 'badge-success' : 'badge-danger';
        
        tr.innerHTML = `
            <td>${cat.nombre}</td>
            <td><span class="badge ${badgeClass}">${cat.tipo}</span></td>
            <td>${cat.activa ? 'Activa' : 'Inactiva'}</td>
        `;
        tbody.appendChild(tr);
    });
}

function populateCategoryDropdown(categories) {
    const select = document.getElementById('tr-category');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccione...</option>';
    categories.forEach(cat => {
        if (cat.activa) {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = `${cat.nombre} (${cat.tipo})`;
            option.dataset.tipo = cat.tipo;
            select.appendChild(option);
        }
    });
}

function setupCategoryListeners() {
    const btnNew = document.getElementById('btn-new-category');
    const modal = document.getElementById('modal-category');
    const form = document.getElementById('form-category');

    if (btnNew) {
        btnNew.addEventListener('click', () => {
            modal.classList.remove('hidden');
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nombre = document.getElementById('cat-name').value;
            const tipo = document.getElementById('cat-type').value;
            const workspaceId = getWorkspaceId();

            try {
                await request('/categorias', {
                    method: 'POST',
                    body: JSON.stringify({ workspaceId: parseInt(workspaceId), nombre, tipo })
                });
                showToast('Categoría creada exitosamente');
                modal.classList.add('hidden');
                form.reset();
                loadCategories();
            } catch (error) {
                // error handled in api
            }
        });
    }
}
