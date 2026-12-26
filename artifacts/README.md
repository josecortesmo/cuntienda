# Artefactos descargables — CUNTienda

Aplicaciones compiladas listas para instalar, versionadas en el repositorio.

| Artefacto | Plataforma | Descarga |
|---|---|---|
| `CUNTienda-0.1.0-android-debug.apk` | Android (`com.cuntienda.app`) | `artifacts/CUNTienda-0.1.0-android-debug.apk` (archivo en Git) |
| `CUNTienda-0.1.0-Windows-x64.exe` | Windows x64 (instalador NSIS) | `artifacts/CUNTienda-0.1.0-Windows-x64.exe` (Git LFS, 116 MB) |

> Requisito: tener `git-lfs` instalado para clonar el `.exe` (`git lfs install`). En GitHub el archivo aparece con botón **Download**.

## Instalación

- **Android:** `adb install -r artifacts/CUNTienda-0.1.0-android-debug.apk` (con la API local: `adb reverse tcp:3100 tcp:3100`).
- **Windows:** ejecutar `artifacts/CUNTienda-0.1.0-Windows-x64.exe` (requiere API en `http://127.0.0.1:3100`).

## Alternativa: GitHub Releases

También se pueden publicar ambos artefactos como assets de una release (descarga sin instalar Git LFS):

```powershell
$env:GITHUB_TOKEN = "<token con permiso de escritura>"
powershell -ExecutionPolicy Bypass -File scripts\publish-release.ps1
```

Crea la release `v0.1.0` y sube el `.exe` y el `.apk`; al finalizar imprime las URLs de descarga.
