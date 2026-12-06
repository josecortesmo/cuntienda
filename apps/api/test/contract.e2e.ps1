$base = "http://localhost:3100/api"
$pass = 0; $fail = 0
$failures = @()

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
  [pscustomobject]@{ Status = [int]$r.StatusCode; Body = $json; Raw = $r.Content }
}

function Has($obj, [string]$field) {
  return ($null -ne $obj) -and ($obj.PSObject.Properties.Name -contains $field)
}

function Check([string]$name, [bool]$ok, [string]$detail = "") {
  if ($ok) { $script:pass++; "PASS  $name" }
  else { $script:fail++; $script:failures += "$name $detail"; "FAIL  $name  $detail" }
}

function CheckFields([string]$name, $obj, [string[]]$fields) {
  $missing = @()
  foreach ($f in $fields) { if (-not (Has $obj $f)) { $missing += $f } }
  Check $name ($missing.Count -eq 0) "faltan: $($missing -join ',')"
}

$login = Req POST "/auth/login" @{ email = "admin@cuntienda.local"; password = "Admin1234" } $null
Check "POST /auth/login 200" ($login.Status -eq 200)
CheckFields "login response" $login.Body @("accessToken", "tokenType", "expiresIn", "user")
CheckFields "login user" $login.Body.user @("id", "email", "fullName", "role")
$token = $login.Body.accessToken

$me = Req GET "/auth/me" $null $token
Check "GET /auth/me 200" ($me.Status -eq 200)
CheckFields "me response" $me.Body @("id", "email", "fullName", "role", "isActive", "createdById", "updatedById", "createdAt", "updatedAt")
Check "me no expone passwordHash" (-not (Has $me.Body "passwordHash"))

$stamp = [DateTimeOffset]::Now.ToUnixTimeSeconds()
$email = "validate$stamp@cuntienda.local"
$newUser = Req POST "/users" @{ email = $email; password = "Valid1234"; fullName = "Validacion"; role = "CASHIER" } $token
Check "POST /users 201" ($newUser.Status -eq 201)
CheckFields "user response" $newUser.Body @("id", "email", "fullName", "role", "isActive", "createdById", "updatedById", "createdAt", "updatedAt")
Check "user no expone passwordHash" (-not (Has $newUser.Body "passwordHash"))
$uid = $newUser.Body.id

$users = Req GET "/users?page=1&limit=5" $null $token
Check "GET /users 200" ($users.Status -eq 200)
CheckFields "users page" $users.Body @("data", "meta")
CheckFields "users meta" $users.Body.meta @("page", "limit", "total", "totalPages")

$inactive = Req GET "/users?isActive=false" $null $token
$allInactive = $true
if ($inactive.Status -eq 200 -and $inactive.Body.data.Count -gt 0) {
  foreach ($u in $inactive.Body.data) { if ($u.isActive -ne $false) { $allInactive = $false } }
}
Check "GET /users?isActive=false filtra" ($inactive.Status -eq 200 -and $allInactive) "status=$($inactive.Status) count=$($inactive.Body.data.Count)"

$userGet = Req GET "/users/$uid" $null $token
Check "GET /users/:id 200" ($userGet.Status -eq 200)

$userPatch = Req PATCH "/users/$uid" @{ fullName = "Validacion Editada" } $token
Check "PATCH /users/:id 200" ($userPatch.Status -eq 200 -and $userPatch.Body.updatedById -ne $null) "updatedById=$($userPatch.Body.updatedById)"

$userPwd = Req PATCH "/users/$uid/password" @{ newPassword = "Valid9999" } $token
Check "PATCH /users/:id/password 204" ($userPwd.Status -eq 204)

$sku = "VAL-$stamp"
$prod = Req POST "/products" @{ sku = $sku; name = "Producto Validacion"; cost = 1000; price = 1500; stock = 2; minStock = 5 } $token
Check "POST /products 201" ($prod.Status -eq 201)
CheckFields "product response" $prod.Body @("id", "sku", "name", "cost", "price", "stock", "minStock", "isActive", "lowStock", "createdById", "updatedById", "createdAt", "updatedAt")
Check "cost es string 1000.00" ($prod.Body.cost -eq "1000.00") "cost=$($prod.Body.cost)"
$productId = $prod.Body.id

$prods = Req GET "/products?page=1&limit=5" $null $token
Check "GET /products 200" ($prods.Status -eq 200)
CheckFields "products meta" $prods.Body.meta @("page", "limit", "total", "totalPages")

$low = Req GET "/products/low-stock" $null $token
$lowOk = $true
if ($low.Status -eq 200) { foreach ($p in $low.Body.data) { if ($p.stock -gt $p.minStock) { $lowOk = $false } } }
Check "GET /products/low-stock 200 y coherente" ($low.Status -eq 200 -and $lowOk)

$prodGet = Req GET "/products/$productId" $null $token
Check "GET /products/:id 200" ($prodGet.Status -eq 200)

$prodPatch = Req PATCH "/products/$productId" @{ price = 1800 } $token
Check "PATCH /products/:id 200 y updatedById" ($prodPatch.Status -eq 200 -and $prodPatch.Body.updatedById -ne $null)

$sale = Req POST "/sales" @{ items = @(@{ productId = $productId; quantity = 1 }); note = "validacion" } $token
Check "POST /sales 201" ($sale.Status -eq 201)
CheckFields "sale response" $sale.Body @("id", "userId", "userName", "total", "note", "createdAt", "updatedById", "items")
CheckFields "sale item" $sale.Body.items[0] @("id", "productId", "productSku", "productName", "quantity", "unitPrice", "subtotal")
Check "sale no expone unitCost" (-not (Has $sale.Body.items[0] "unitCost"))
Check "sale total 1800.00" ($sale.Body.total -eq "1800.00") "total=$($sale.Body.total)"
$saleId = $sale.Body.id

$sales = Req GET "/sales?limit=5" $null $token
Check "GET /sales 200" ($sales.Status -eq 200)
CheckFields "sales response" $sales.Body @("data", "meta", "totals")
CheckFields "sales meta" $sales.Body.meta @("page", "limit", "total", "totalPages")
CheckFields "sales totals" $sales.Body.totals @("count", "amount")

$saleGet = Req GET "/sales/$saleId" $null $token
Check "GET /sales/:id 200" ($saleGet.Status -eq 200)
CheckFields "sale detail" $saleGet.Body @("id", "userId", "userName", "total", "createdAt", "items")

$ind = Req GET "/sales/indicators?groupBy=day&topLimit=5" $null $token
Check "GET /sales/indicators 200" ($ind.Status -eq 200)
CheckFields "indicators" $ind.Body @("from", "to", "salesCount", "totalAmount", "averageTicket", "topProducts", "series")
if ($ind.Status -eq 200 -and $ind.Body.topProducts.Count -gt 0) {
  CheckFields "indicators top" $ind.Body.topProducts[0] @("productId", "name", "quantity", "amount")
}

$health = Req GET "/health" $null $null
Check "GET /health 200" ($health.Status -eq 200)
CheckFields "health" $health.Body @("status", "api", "db", "timestamp")

$delProd = Req DELETE "/products/$productId" $null $token
Check "DELETE /products/:id 204" ($delProd.Status -eq 204)

$inactiveProd = Req GET "/products?isActive=false" $null $token
$allInactiveP = $true
if ($inactiveProd.Status -eq 200) { foreach ($p in $inactiveProd.Body.data) { if ($p.isActive -ne $false) { $allInactiveP = $false } } }
Check "GET /products?isActive=false filtra" ($inactiveProd.Status -eq 200 -and $allInactiveP) "count=$($inactiveProd.Body.data.Count)"

$delUser = Req DELETE "/users/$uid" $null $token
Check "DELETE /users/:id 204" ($delUser.Status -eq 204)

$selfDelete = Req DELETE "/users/$($me.Body.id)" $null $token
Check "DELETE propio usuario 409" ($selfDelete.Status -eq 409) "status=$($selfDelete.Status)"

$pwd = Req PATCH "/auth/password" @{ currentPassword = "Admin1234"; newPassword = "Admin1234" } $token
Check "PATCH /auth/password 204" ($pwd.Status -eq 204)

""
"RESULTADO: PASS=$pass FAIL=$fail"
if ($failures.Count -gt 0) { "FALLOS:"; $failures | ForEach-Object { " - $_" } }
