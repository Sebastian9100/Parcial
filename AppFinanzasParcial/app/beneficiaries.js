async function loadBeneficiaries(forDropdown = false) {
    const workspaceId = getWorkspaceId();
    if (!workspaceId) return;

    try {
        const res = await request(`/beneficiarios?workspaceId=${workspaceId}`);
        const beneficiaries = res.data || [];

        if (forDropdown) {
            populateBeneficiaryDropdown(beneficiaries);
        } else {
            renderBeneficiariesTable(beneficiaries);
        }
    } catch (error) {
        console.error('Error loading beneficiaries', error);
    }
}

function renderBeneficiariesTable(beneficiaries) {
    const tbody = document.getElementById('beneficiaries-list');
    tbody.innerHTML = '';
    
    if (beneficiaries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2" style="text-align:center;color:var(--text-muted)">No hay beneficiarios registrados</td></tr>';
        return;
    }

    beneficiaries.forEach(ben => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${ben.nombre}</td>
            <td>${ben.activo ? 'Activo' : 'Inactivo'}</td>
        `;
        tbody.appendChild(tr);
    });
}

function populateBeneficiaryDropdown(beneficiaries) {
    const select = document.getElementById('tr-beneficiary');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccione...</option>';
    beneficiaries.forEach(ben => {
        if (ben.activo) {
            const option = document.createElement('option');
            option.value = ben.id;
            option.textContent = ben.nombre;
            select.appendChild(option);
        }
    });
}

function setupBeneficiaryListeners() {
    const btnNew = document.getElementById('btn-new-beneficiary');
    const modal = document.getElementById('modal-beneficiary');
    const form = document.getElementById('form-beneficiary');

    if (btnNew) {
        btnNew.addEventListener('click', () => {
            modal.classList.remove('hidden');
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nombre = document.getElementById('ben-name').value;
            const workspaceId = getWorkspaceId();

            try {
                await request('/beneficiarios', {
                    method: 'POST',
                    body: JSON.stringify({ workspaceId: parseInt(workspaceId), nombre })
                });
                showToast('Beneficiario creado exitosamente');
                modal.classList.add('hidden');
                form.reset();
                loadBeneficiaries();
            } catch (error) {
                // error handled in api
            }
        });
    }
}
