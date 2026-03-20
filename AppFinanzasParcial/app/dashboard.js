let cashflowChart = null;

// Populate year/month dropdowns
function initFilters() {
    const monthSelect = document.getElementById('dash-month');
    const yearSelect = document.getElementById('dash-year');
    
    if (monthSelect.options.length === 0) {
        const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        months.forEach((m, i) => {
            const opt = document.createElement('option');
            opt.value = i + 1;
            opt.textContent = m;
            monthSelect.appendChild(opt);
        });
        monthSelect.value = new Date().getMonth() + 1;
    }

    if (yearSelect.options.length === 0) {
        const currentYear = new Date().getFullYear();
        for (let y = currentYear - 2; y <= currentYear + 1; y++) {
            const opt = document.createElement('option');
            opt.value = y;
            opt.textContent = y;
            yearSelect.appendChild(opt);
        }
        yearSelect.value = currentYear;
    }
}

async function renderDashboard() {
    const workspaceId = getWorkspaceId();
    if (!workspaceId) return;

    initFilters();
    
    const mes = document.getElementById('dash-month').value;
    const anio = document.getElementById('dash-year').value;

    try {
        const res = await request(`/dashboard/resumen-mensual?workspaceId=${workspaceId}&anio=${anio}&mes=${mes}`);
        const data = res.data || { totalIngresos: 0, totalGastos: 0, balanceNeto: 0 };

        const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

        document.getElementById('dash-incomes').textContent = formatter.format(data.totalIngresos);
        document.getElementById('dash-expenses').textContent = formatter.format(data.totalGastos);
        document.getElementById('dash-balance').textContent = formatter.format(data.balanceNeto);

        // Update Chart
        updateChart(data.totalIngresos, data.totalGastos);
    } catch (error) {
        console.error('Dashboard error', error);
    }
}

function updateChart(ingresos, gastos) {
    const ctx = document.getElementById('cashflow-chart');
    if (!ctx) return;

    if (cashflowChart) {
        cashflowChart.destroy();
    }

    // Chart JS is expected to be loaded via CDN
    if (typeof Chart === 'undefined') return;

    cashflowChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Ingresos', 'Gastos'],
            datasets: [{
                data: [ingresos, gastos],
                backgroundColor: ['#10b981', '#ef4444'],
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#f8fafc' }
                }
            }
        }
    });
}

function setupDashboardListeners() {
    const btnRefresh = document.getElementById('btn-refresh-dash');
    if (btnRefresh) {
        btnRefresh.addEventListener('click', renderDashboard);
    }
}
