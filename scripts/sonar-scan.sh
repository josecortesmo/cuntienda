
#!/usr/bin/env bash

# CUNTienda - Analisis local de calidad
# SonarQube Community Build + Jest + SonarScanner
# Ejecutar desde Git Bash: bash scripts/sonar-scan.sh

set -euo pipefail

# Ubicarse en la raiz del repositorio.
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Aplicacion a analizar: sin argumento se analizan las cuatro.
APPS="${1:-api web mobile desktop}"

case "$APPS" in
  api|web|mobile|desktop|"api web mobile desktop") ;;
  *)
    echo "Uso: bash scripts/sonar-scan.sh [api|web|mobile|desktop]"
    exit 1
    ;;
esac

run_api=0
run_web=0
run_mobile=0
run_desktop=0
case " $APPS " in *" api "*) run_api=1 ;; esac
case " $APPS " in *" web "*) run_web=1 ;; esac
case " $APPS " in *" mobile "*) run_mobile=1 ;; esac
case " $APPS " in *" desktop "*) run_desktop=1 ;; esac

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
echo "[2/5] Ejecutando pruebas y cobertura..."

if [ "$run_api" = "1" ]; then
  docker compose exec -T api \
    npm run test:cov -- --runInBand
fi

if [ "$run_web" = "1" ]; then
  docker compose exec -T web \
    npm run test:coverage
fi

if [ "$run_desktop" = "1" ]; then
  (
    cd apps/desktop &&
      mkdir -p coverage &&
      node --test --experimental-test-coverage \
        --test-reporter=spec --test-reporter-destination=stdout \
        --test-reporter=lcov --test-reporter-destination=coverage/lcov.info \
        --test-coverage-include=main.cjs \
        --test-coverage-include=build.cjs \
        --test-coverage-lines=100 \
        --test-coverage-branches=100 \
        --test-coverage-functions=100 \
        test/*.test.cjs
  )
fi

if [ "$run_mobile" = "1" ]; then
  (
    cd apps/mobile &&
      mkdir -p coverage &&
      node --test --experimental-test-coverage \
        --test-reporter=spec --test-reporter-destination=stdout \
        --test-reporter=lcov --test-reporter-destination=coverage/lcov.info \
        --test-coverage-include=build.cjs \
        --test-coverage-lines=100 \
        --test-coverage-branches=100 \
        --test-coverage-functions=100 \
        test/*.test.cjs
  )
fi

echo "[3/5] Preparando reportes de cobertura..."

prepare_lcov() {
  local original="$1"
  local adaptado="$2"
  local prefijo="$3"

  if [ ! -s "$original" ]; then
    echo "ERROR: No se encontro el reporte LCOV: $original"
    exit 1
  fi

  sed "s|^SF:src/|SF:${prefijo}/|" "$original" > "$adaptado"
}

prepare_wrapper_lcov() {
  local original="$1"
  local adaptado="$2"
  local prefijo="$3"

  if [ ! -s "$original" ]; then
    echo "ERROR: No se encontro el reporte LCOV: $original"
    exit 1
  fi

  sed "s|^SF:|SF:${prefijo}/|" "$original" > "$adaptado"
}

if [ "$run_api" = "1" ]; then
  prepare_lcov "apps/api/coverage/lcov.info" "apps/api/coverage/lcov-root.info" "apps/api/src"
fi

if [ "$run_web" = "1" ]; then
  prepare_lcov "apps/web/coverage/lcov.info" "apps/web/coverage/lcov-root.info" "apps/web/src"
fi

if [ "$run_desktop" = "1" ]; then
  prepare_wrapper_lcov "apps/desktop/coverage/lcov.info" "apps/desktop/coverage/lcov-root.info" "apps/desktop"
fi

if [ "$run_mobile" = "1" ]; then
  prepare_wrapper_lcov "apps/mobile/coverage/lcov.info" "apps/mobile/coverage/lcov-root.info" "apps/mobile"
fi

echo "Reportes LCOV preparados."

# Obtener la ruta del repositorio segun el sistema.
case "$(uname -s)" in
  MINGW*|MSYS*)
    REPO_PATH=$(pwd -W)
    ;;
  *)
    REPO_PATH=$(pwd -P)
    ;;
esac

# Ejecutar SonarScanner para cada aplicacion.
echo "[4/5] Ejecutando SonarScanner por aplicacion..."

for app in $APPS; do
  echo "  -> ${app}"

  MSYS2_ARG_CONV_EXCL='*' docker run --rm \
    --name "cuntienda-sonar-scanner-${app}" \
    --network cuntienda-quality_default \
    -e SONAR_HOST_URL=http://sonarqube:9000 \
    -e SONAR_TOKEN \
    --mount "type=bind,source=${REPO_PATH},target=/usr/src" \
    sonarsource/sonar-scanner-cli:12.5.0.4351_8.5.0 \
    -Dproject.settings="sonar/${app}.properties" \
    -Dsonar.working.directory="/tmp/scannerwork-${app}"
done

echo "[5/5] Informe enviado correctamente."
echo
echo "========================================"
echo " ANALISIS ENVIADO A SONARQUBE"
echo "========================================"
echo "Consulta el Quality Gate en:"
echo "  API:      http://localhost:9000/dashboard?id=cuntienda-api"
echo "  Web:      http://localhost:9000/dashboard?id=cuntienda-web"
echo "  Android:  http://localhost:9000/dashboard?id=cuntienda-mobile"
echo "  Windows:  http://localhost:9000/dashboard?id=cuntienda-desktop"
