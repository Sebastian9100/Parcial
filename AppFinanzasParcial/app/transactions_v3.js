let accountsFetched = false;

async function loadCuentas() {
    const workspaceId = getWorkspaceId();
    if (!workspaceId) return;

    try {
        const res = await request(`/cuentas?workspaceId=${workspaceId}`);
        let accounts = res.data || [];

        if (accounts.length === 0) {
            // Auto-create a default account to satisfy API requirements
            const defaultAcc = await request('/cuentas', {
                method: 'POST',
                body: JSON.stringify({
                    workspaceId: parseInt(workspaceId),
                    nombre: 'Principal (Efectivo)',
                    tipo: 'EFECTIVO',
                    moneda: 'COP',
                    saldoInicial: 0
                })
            });
            if (defaultAcc && defaultAcc.data) {
                accounts.push(defaultAcc.data);
            }
        }

        const select = document.getElementById('tr-cuenta');
        if (select) {
            select.innerHTML = '<option value="">Seleccione cuenta...</option>';
            accounts.forEach(acc => {
                const opt = document.createElement('option');
                opt.value = acc.id;
                opt.textContent = acc.nombre;
                select.appendChild(opt);
            });
        }
        accountsFetched = true;
    } catch (error) {
        console.error('Error loading accounts', error);
    }
}

function setupTransactionListeners() {
    const form = document.getElementById('form-transaction');
    const typeSelect = document.getElementById('tr-type');
    const catSelect = document.getElementById('tr-category');

    // Filter categories based on transaction type if type changes
    if (typeSelect && catSelect) {
        typeSelect.addEventListener('change', () => {
            const selectedType = typeSelect.value;
            Array.from(catSelect.options).forEach(opt => {
                if (opt.value === "") return;
                
                if (!selectedType || opt.dataset.tipo === selectedType) {
                    opt.style.display = '';
                } else {
                    opt.style.display = 'none';
                }
            });
            // Reset category selection
            catSelect.value = '';
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (!hasCategories()) {
                showToast('Debe crear al menos una categoría antes de registrar movimientos', 'error');
                return;
            }

            const tipo = document.getElementById('tr-type').value;
            const categoriaId = document.getElementById('tr-category').value;
            const beneficiarioId = document.getElementById('tr-beneficiary').value;
            const cuentaId = document.getElementById('tr-cuenta').value;
            const fecha = document.getElementById('tr-date').value;
            const monto = document.getElementById('tr-amount').value;
            const descripcion = document.getElementById('tr-desc').value;

            if (!cuentaId || isNaN(parseInt(cuentaId))) {
                showToast('Debe seleccionar una cuenta válida.', 'error');
                return;
            }
            const workspaceId = getWorkspaceId();

            // validation that category type matches transaction type
            const selectedCatOption = document.getElementById('tr-category').selectedOptions[0];
            if (selectedCatOption && selectedCatOption.dataset.tipo !== tipo) {
                showToast('El tipo de categoría no coincide con el tipo de movimiento', 'error');
                return;
            }

            const payload = {
                workspaceId: parseInt(workspaceId),
                tipo,
                categoriaId: parseInt(categoriaId),
                cuentaId: parseInt(cuentaId),
                cuenta_id: parseInt(cuentaId),   // Shotgun JSON field 1
                idCuenta: parseInt(cuentaId),    // Shotgun JSON field 2
                fuenteId: parseInt(cuentaId),    // Shotgun JSON field 3
                cuenta: { id: parseInt(cuentaId) }, // Shotgun nested
                beneficiarioId: beneficiarioId ? parseInt(beneficiarioId) : null,
                fecha,
                monto: parseFloat(monto),
                descripcion,
                medioPago: 'EFECTIVO', // Restored to EFECTIVO
                medio_pago: 'EFECTIVO'
            };

            try {
                await request('/transactions', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showToast('Movimiento registrado exitosamente');
                form.reset();
            } catch (error) {
                // error handled in api.js
            }
        });
    }
}
