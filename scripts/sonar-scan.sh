
#!/usr/bin/env bash

# CUNTienda - Analisis local de calidad
# SonarQube Community Build + Jest + SonarScanner
# Ejecutar desde Git Bash: bash scripts/sonar-scan.sh

set -euo pipefail

# Ubicarse en la raiz del repositorio.
cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "========================================"
echo " CUNTienda - Analisis de calidad"
echo "========================================"

# Solicitar el token si no esta disponible.
if [ -z "${SONAR_TOKEN:-}" ]; then
  read -rsp "Pega el token de SonarQube: " SONAR_TOKEN
  echo
fi

if [ -z "${SONAR_TOKEN:-}" ]; then
  echo "ERROR: Se requiere un token de SonarQube."
  exit 1
fi

export SONAR_TOKEN

# Verificar la infraestructura de calidad.
echo "[1/5] Verificando SonarQube..."

STATUS=$(curl --noproxy '*' -fsS --max-time 15 \
  http://127.0.0.1:9000/api/system/status)

if [[ "$STATUS" != *'"status":"UP"'* ]]; then
  echo "ERROR: SonarQube no esta operativo."
  exit 1
fi

echo "SonarQube operativo."

# Generar cobertura actualizada del backend.
echo "[2/5] Ejecutando pruebas de Jest..."

docker compose exec -T api \
  npm run test:cov -- --runInBand

# Adaptar las rutas del reporte LCOV.
echo "[3/5] Preparando reporte de cobertura..."

LCOV_ORIGINAL="apps/api/coverage/lcov.info"
LCOV_ADAPTADO="apps/api/coverage/lcov-root.info"

if [ ! -s "$LCOV_ORIGINAL" ]; then
  echo "ERROR: No se encontro el reporte LCOV."
  exit 1
fi

sed 's|^SF:src/|SF:apps/api/src/|' \
  "$LCOV_ORIGINAL" > "$LCOV_ADAPTADO"

while IFS= read -r archivo; do
  if [ ! -f "$archivo" ]; then
    echo "ERROR: Ruta LCOV invalida: $archivo"
    exit 1
  fi
done < <(grep '^SF:' "$LCOV_ADAPTADO" | cut -c4-)

echo "Reporte LCOV validado."

# Obtener la ruta del repositorio segun el sistema.
case "$(uname -s)" in
  MINGW*|MSYS*)
    REPO_PATH=$(pwd -W)
    ;;
  *)
    REPO_PATH=$(pwd -P)
    ;;
esac

# Ejecutar SonarScanner mediante Docker.
echo "[4/5] Ejecutando SonarScanner..."

MSYS2_ARG_CONV_EXCL='*' docker run --rm \
  --name cuntienda-sonar-scanner \
  --network cuntienda-quality_default \
  -e SONAR_HOST_URL=http://sonarqube:9000 \
  -e SONAR_TOKEN \
  --mount "type=bind,source=${REPO_PATH},target=/usr/src" \
  sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 \
  -Dsonar.working.directory=apps/api/coverage/.scannerwork

echo "[5/5] Informe enviado correctamente."
echo
echo "========================================"
echo " ANALISIS ENVIADO A SONARQUBE"
echo "========================================"
echo "Consulta el Quality Gate en:"
echo "http://localhost:9000/dashboard?id=cuntienda"
