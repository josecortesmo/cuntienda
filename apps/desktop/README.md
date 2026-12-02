# Capa escritorio (Electron + React + Vite)

Esta carpeta queda preparada para la app de escritorio. **No hay codigo todavia.**

## Por que Electron

El stack ya elegido es React + Vite (web) y Expo/React Native (movil). Electron
reutiliza el mismo React + Vite en el renderer, el mismo Node del monorepo y no
exige un toolchain adicional (Tauri requeriria Rust). Coste: instaladores mas
pesados.

## 1. Crear la app (una sola vez)

```bash
cd apps/desktop
npm create @quick-start/electron@latest . -- --template react-ts
npm install
```

Cualquier plantilla Electron + Vite + React sirve; la condicion es que
`npm run build` genere `dist/` y que `electron-builder` produzca `release/`.

## 2. Scripts esperados en package.json

```json
{
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "dist": "electron-builder",
    "dist:linux": "electron-builder --linux AppImage"
  }
}
```

## 3. Desarrollo y empaquetado

- **Desarrollo:** en el host (`npm run dev`), porque Electron necesita display.
- **Instaladores Windows/macOS:** en el host objetivo (o CI de ese SO). Compilar
  instaladores Windows desde Linux exige Wine; no se asume.
- **Artefacto Linux en contenedor:** `docker compose --profile desktop-build run --rm desktop-build`
  deja el AppImage en `apps/desktop/release/`.

## Alcance en Docker

El contenedor solo empaqueta. No hay servicio de ejecucion de escritorio en
Compose: un GUI dentro de un contenedor no es una forma valida de operar la app.
