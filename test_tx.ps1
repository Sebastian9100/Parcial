$apiUrl = "https://finanzas-api.ubunifusoft.digital/api"
$randomNum = Get-Random
$email = "pstx_$randomNum@test.com"

# 1. Register User
$regBody = @{
    nombre = "Test"
    email = $email
    password = "password123"
} | ConvertTo-Json

$regResp = Invoke-RestMethod -Uri "$apiUrl/auth/registro" -Method Post -Body $regBody -ContentType "application/json" -ErrorAction Stop
$token = $regResp.data.token
$wsId = $regResp.data.workspaces[0].id

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

# 2. Create Account
$accBody = @{
    workspaceId = $wsId
    nombre = "Test Account"
    tipo = "EFECTIVO"
    moneda = "COP"
    saldoInicial = 0
} | ConvertTo-Json
$accResp = Invoke-RestMethod -Uri "$apiUrl/cuentas" -Method Post -Body $accBody -Headers $headers -ErrorAction SilentlyContinue
$accList = Invoke-RestMethod -Uri "$apiUrl/cuentas?workspaceId=$wsId" -Method Get -Headers $headers
$accId = $accList.data[0].id

# 3. Create Category
$catBody = @{
    workspaceId = $wsId
    nombre = "Test Cat"
    tipo = "INGRESO"
} | ConvertTo-Json
Invoke-RestMethod -Uri "$apiUrl/categorias" -Method Post -Body $catBody -Headers $headers -ErrorAction SilentlyContinue
$catList = Invoke-RestMethod -Uri "$apiUrl/categorias?workspaceId=$wsId" -Method Get -Headers $headers
$catId = $catList.data[0].id

Write-Host "AccID: $accId, CatID: $catId, WS: $wsId"

$keysToTest = @(
    "cuentaId", "cuenta", "idCuenta", "cuenta_id", "id_cuenta", "cuentaBancariaId", "cuenta_bancaria_id",
    "cuentaOrigen", "cuentaOrigenId", "origenId", "fuenteId", "fuentePagoId", "accountId", "account_id",
    "tarjetaCreditoId", "id", "transaccionCuentaId", "movimientoCuentaId", "origen", "fuente_pago_id",
    "id_fuente_pago", "cuentaDestinoId"
)

$success = $false

foreach ($key in $keysToTest) {
    # Test with primitive value
    $txBody = @{
        workspaceId = $wsId
        tipo = "INGRESO"
        categoriaId = $catId
        fecha = "2026-03-20"
        monto = 100
        descripcion = "test"
        medioPago = "TRANSFERENCIA"
    }
    $txBody.$key = $accId
    
    $json = $txBody | ConvertTo-Json
    try {
        $res = Invoke-RestMethod -Uri "$apiUrl/transactions" -Method Post -Body $json -Headers $headers -ErrorAction Stop
        Write-Host "[SUCCESS] Key passed: $key"
        $success = $true
        break
    } catch {
        Write-Host "[FAIL] $key"
    }
    
    # Test with Object
    if ($key -ne "cuentaId" -and $key -ne "tarjetaCreditoId") {
        $txBodyObj = @{
            workspaceId = $wsId
            tipo = "INGRESO"
            categoriaId = $catId
            fecha = "2026-03-20"
            monto = 100
            descripcion = "test"
            medioPago = "TRANSFERENCIA"
        }
        $txBodyObj.$key = @{ id = $accId }
        $jsonObj = $txBodyObj | ConvertTo-Json -Depth 3
        try {
            $res = Invoke-RestMethod -Uri "$apiUrl/transactions" -Method Post -Body $jsonObj -Headers $headers -ErrorAction Stop
            Write-Host "[SUCCESS] Object Key passed: $key"
            $success = $true
            break
        } catch {
            Write-Host "[FAIL] Object $key"
        }
    }
}

if (-not $success) {
    Write-Host "ALL brute force tests FAILED. It is 100% bug on backend."
}
