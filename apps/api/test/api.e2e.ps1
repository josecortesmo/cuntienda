$base = "http://localhost:3100/api"
$pass = 0; $fail = 0

function Req {
  param($Method, $Path, $Body, $Token)
  $headers = @{}
  if ($Token) { $headers["Authorization"] = "Bearer $Token" }
  $params = @{ Uri = "$base$Path"; Method = $Method; Headers = $headers; SkipHttpErrorCheck = $true; TimeoutSec = 30 }
  if ($null -ne $Body) {
    $params["Body"] = ($Body | ConvertTo-Json -Depth 10)
    $params["ContentType"] = "application/json"
  }
  $r = Invoke-WebRequest @params
  $json = $null
  if ($r.Content) { try { $json = $r.Content | ConvertFrom-Json } catch { } }
  [pscustomobject]@{ Status = [int]$r.StatusCode; Body = $json }
}

function Check([string]$name, [bool]$ok, [string]$detail = "") {
  if ($ok) { $script:pass++; "PASS  $name" } else { $script:fail++; "FAIL  $name  $detail" }
}

$login = Req POST "/auth/login" @{ email = "admin@cuntienda.local"; password = "Admin1234" } $null
Check "POST /auth/login (200)" ($login.Status -eq 200) "status=$($login.Status)"
$token = $login.Body.accessToken
Check "login devuelve token" ([bool]$token)

$bad = Req POST "/auth/login" @{ email = "admin@cuntienda.local"; password = "incorrecta" } $null
Check "login invalido (401)" ($bad.Status -eq 401) "status=$($bad.Status)"

$noAuth = Req GET "/users" $null $null
Check "GET /users sin token (401)" ($noAuth.Status -eq 401) "status=$($noAuth.Status)"

$me = Req GET "/auth/me" $null $token
Check "GET /auth/me (200)" ($me.Status -eq 200 -and $me.Body.email -eq "admin@cuntienda.local") "status=$($me.Status)"

$newUser = Req POST "/users" @{ email = "cajero@cuntienda.local"; password = "Cajero1234"; fullName = "Cajero Uno"; role = "CASHIER" } $token
Check "POST /users (201)" ($newUser.Status -eq 201) "status=$($newUser.Status)"
$cashierId = $newUser.Body.id

$dup = Req POST "/users" @{ email = "cajero@cuntienda.local"; password = "Cajero1234"; fullName = "Duplicado"; role = "CASHIER" } $token
Check "POST /users duplicado (409)" ($dup.Status -eq 409) "status=$($dup.Status)"

$listUsers = Req GET "/users?page=1&limit=10&search=cajero" $null $token
Check "GET /users (200, filtra)" ($listUsers.Status -eq 200 -and $listUsers.Body.meta.total -ge 1) "status=$($listUsers.Status)"

$getUser = Req GET "/users/$cashierId" $null $token
Check "GET /users/:id (200)" ($getUser.Status -eq 200) "status=$($getUser.Status)"

$patchUser = Req PATCH "/users/$cashierId" @{ fullName = "Cajero Principal" } $token
Check "PATCH /users/:id (200)" ($patchUser.Status -eq 200 -and $patchUser.Body.fullName -eq "Cajero Principal") "status=$($patchUser.Status)"

$reset = Req PATCH "/users/$cashierId/password" @{ newPassword = "Cajero9999" } $token
Check "PATCH /users/:id/password (204)" ($reset.Status -eq 204) "status=$($reset.Status)"

$loginCashier = Req POST "/auth/login" @{ email = "cajero@cuntienda.local"; password = "Cajero9999" } $null
Check "login cajero (200)" ($loginCashier.Status -eq 200) "status=$($loginCashier.Status)"
$cashierToken = $loginCashier.Body.accessToken

$forbidden = Req GET "/users" $null $cashierToken
Check "GET /users como cajero (403)" ($forbidden.Status -eq 403) "status=$($forbidden.Status)"

$prod1 = Req POST "/products" @{ sku = "CAF-001"; name = "Cafe 500g"; cost = 8000; price = 12000; stock = 25; minStock = 10 } $token
Check "POST /products (201)" ($prod1.Status -eq 201) "status=$($prod1.Status) $($prod1.Body.message)"
$p1 = $prod1.Body.id

$prod2 = Req POST "/products" @{ sku = "AZU-001"; name = "Azucar 1kg"; cost = 4000; price = 6000; stock = 3; minStock = 5 } $token
Check "POST /products 2 (201)" ($prod2.Status -eq 201) "status=$($prod2.Status)"
$p2 = $prod2.Body.id

$prodDup = Req POST "/products" @{ sku = "CAF-001"; name = "Otro"; cost = 1; price = 2; stock = 1; minStock = 1 } $token
Check "POST /products SKU duplicado (409)" ($prodDup.Status -eq 409) "status=$($prodDup.Status)"

$prodBad = Req POST "/products" @{ sku = "NEG-001"; name = "Negativo"; cost = -1; price = 2; stock = 1; minStock = 1 } $token
Check "POST /products precio negativo (400)" ($prodBad.Status -eq 400) "status=$($prodBad.Status)"

$listProd = Req GET "/products?search=cafe" $null $cashierToken
Check "GET /products (200, cajero)" ($listProd.Status -eq 200 -and $listProd.Body.meta.total -ge 1) "status=$($listProd.Status)"

$getProd = Req GET "/products/$p1" $null $cashierToken
Check "GET /products/:id (200)" ($getProd.Status -eq 200) "status=$($getProd.Status)"

$patchProd = Req PATCH "/products/$p1" @{ price = 12500 } $token
Check "PATCH /products/:id (200)" ($patchProd.Status -eq 200 -and $patchProd.Body.price -eq "12500.00") "status=$($patchProd.Status) price=$($patchProd.Body.price)"

$low = Req GET "/products/low-stock" $null $token
$hasLow = $false
if ($low.Status -eq 200) { $hasLow = [bool]($low.Body.data | Where-Object { $_.sku -eq "AZU-001" }) }
Check "GET /products/low-stock (200, incluye azucar)" ($low.Status -eq 200 -and $hasLow) "status=$($low.Status)"

$sale = Req POST "/sales" @{ items = @(@{ productId = $p1; quantity = 2 }, @{ productId = $p2; quantity = 1 }); note = "Venta de prueba" } $cashierToken
Check "POST /sales (201)" ($sale.Status -eq 201) "status=$($sale.Status) $($sale.Body.message)"
Check "venta calcula total 31000" ($sale.Body.total -eq "31000.00") "total=$($sale.Body.total)"
$saleId = $sale.Body.id

$after = Req GET "/products/$p1" $null $token
Check "stock descontado (25 -> 23)" ($after.Body.stock -eq 23) "stock=$($after.Body.stock)"

$noStock = Req POST "/sales" @{ items = @(@{ productId = $p2; quantity = 999 }) } $cashierToken
Check "POST /sales sin stock (409)" ($noStock.Status -eq 409) "status=$($noStock.Status)"

$dupItem = Req POST "/sales" @{ items = @(@{ productId = $p1; quantity = 1 }, @{ productId = $p1; quantity = 1 }) } $cashierToken
Check "POST /sales item repetido (409)" ($dupItem.Status -eq 409) "status=$($dupItem.Status)"

$salesList = Req GET "/sales?page=1&limit=5" $null $token
Check "GET /sales (200)" ($salesList.Status -eq 200 -and $salesList.Body.meta.total -ge 1) "status=$($salesList.Status)"

$salesCashier = Req GET "/sales" $null $cashierToken
Check "GET /sales como cajero (403)" ($salesCashier.Status -eq 403) "status=$($salesCashier.Status)"

$saleGet = Req GET "/sales/$saleId" $null $token
Check "GET /sales/:id (200, 2 items)" ($saleGet.Status -eq 200 -and $saleGet.Body.items.Count -eq 2) "status=$($saleGet.Status)"

$ind = Req GET "/sales/indicators?groupBy=day&topLimit=5" $null $token
Check "GET /sales/indicators (200)" ($ind.Status -eq 200 -and $ind.Body.salesCount -ge 1) "status=$($ind.Status)"

$tmp = Req POST "/users" @{ email = "tmp@cuntienda.local"; password = "Temporal1234"; fullName = "Temporal"; role = "CASHIER" } $token
$delUser = Req DELETE "/users/$($tmp.Body.id)" $null $token
Check "DELETE /users/:id (204)" ($delUser.Status -eq 204) "status=$($delUser.Status)"

$tmpProd = Req POST "/products" @{ sku = "TMP-001"; name = "Temporal"; cost = 1; price = 2; stock = 1; minStock = 1 } $token
$delProd = Req DELETE "/products/$($tmpProd.Body.id)" $null $token
Check "DELETE /products/:id (204)" ($delProd.Status -eq 204) "status=$($delProd.Status)"

$changePwd = Req PATCH "/auth/password" @{ currentPassword = "Admin1234"; newPassword = "Admin1234" } $token
Check "PATCH /auth/password (204)" ($changePwd.Status -eq 204) "status=$($changePwd.Status)"

""
"RESULTADO: PASS=$pass FAIL=$fail"
