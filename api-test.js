const email = `test_${Math.random()}@example.com`;
async function run() {
  console.log('Registering user...');
  const res = await fetch('https://finanzas-api.ubunifusoft.digital/api/auth/registro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombre: 'Tester', email, password: 'password123' })
  });
  const data = await res.json();
  const token = data.data.token;
  const workspaceId = data.data.workspaces[0].id;
  console.log('Workspace ID:', workspaceId);

  const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };

  console.log('Creating category...');
  const catRes = await fetch('https://finanzas-api.ubunifusoft.digital/api/categorias', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, nombre: 'Test', tipo: 'INGRESO' })
  });
  const catId = (await catRes.json()).data.id;

  console.log('Creating account...');
  const accRes = await fetch('https://finanzas-api.ubunifusoft.digital/api/cuentas', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, nombre: 'Acc', tipo: 'EFECTIVO', moneda: 'COP', saldoInicial: 0 })
  });
  const accId = (await accRes.json()).data.id;

  console.log('Test 1: Normal payload with EFECTIVO and cuentaId');
  const tx1 = await fetch('https://finanzas-api.ubunifusoft.digital/api/transactions', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, tipo: 'INGRESO', categoriaId: catId, cuentaId: accId, fecha: '2026-01-01', monto: 100, descripcion: 'test1', medioPago: 'EFECTIVO' })
  });
  console.log('TX1 Status:', tx1.status, await tx1.text());

  console.log('\nTest 2: Normal payload with TRANSFERENCIA and cuentaId');
  const tx2 = await fetch('https://finanzas-api.ubunifusoft.digital/api/transactions', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, tipo: 'INGRESO', categoriaId: catId, cuentaId: accId, fecha: '2026-01-01', monto: 100, descripcion: 'test2', medioPago: 'TRANSFERENCIA' })
  });
  console.log('TX2 Status:', tx2.status, await tx2.text());

  console.log('\nTest 3: Using fuenteId instead of cuentaId with TRANSFERENCIA');
  const tx3 = await fetch('https://finanzas-api.ubunifusoft.digital/api/transactions', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, tipo: 'INGRESO', categoriaId: catId, fuenteId: accId, fecha: '2026-01-01', monto: 100, descripcion: 'test3', medioPago: 'TRANSFERENCIA' })
  });
  console.log('TX3 Status:', tx3.status, await tx3.text());

  console.log('\nTest 4: Credit Card ID instead of Cuenta ID');
  // create CC
  const ccRes = await fetch('https://finanzas-api.ubunifusoft.digital/api/credit-cards', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, nombre: 'CC', moneda: 'COP', cupo: 1000, diaCorte: 1, diaPago: 15 })
  });
  const ccId = (await ccRes.json()).data.id;

  const tx4 = await fetch('https://finanzas-api.ubunifusoft.digital/api/transactions', {
    method: 'POST', headers,
    body: JSON.stringify({ workspaceId, tipo: 'INGRESO', categoriaId: catId, tarjetaCreditoId: ccId, fecha: '2026-01-01', monto: 100, descripcion: 'test4', medioPago: 'TARJETA_CREDITO' })
  });
  console.log('TX4 Status:', tx4.status, await tx4.text());
}
run().catch(console.error);
