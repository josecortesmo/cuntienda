# Capa movil (Expo / React Native)

Esta carpeta queda preparada para la app movil. **No hay codigo todavia**: el
proyecto se crea con el generador oficial y las capas Docker ya estan listas.

## 1. Crear la app (una sola vez)

```bash
cd apps/mobile
npx create-expo-app@latest . --template blank-typescript
npm install
```

`create-expo-app` exige el directorio vacio salvo por los archivos de esta capa.
Si se queja, mover `README.md`, `Dockerfile` y `.dockerignore` fuera, generar la
app y volver a copiarlos.

## 2. Desarrollo

En el host (recomendado, para QR y dispositivo fisico):

```bash
cd apps/mobile
npx expo start
```

Con Docker (Metro dentro del contenedor, cliente en el host):

```bash
docker compose --profile mobile up mobile
```

Limite real: el contenedor expone Metro en `8081`, pero un emulador Android/iOS
o un `expo run:*` nativo **no** corren dentro de Docker; requieren SDK de Android,
Xcode (solo macOS) o un dispositivo con Expo Go.

## 3. Que aporta Docker aqui

- Entorno Node reproducible para `expo start` y para tareas de lint/typecheck.
- Nada mas: los binarios iOS/Android se generan con EAS o con el SDK del host.

## Variables

| Variable | Uso |
|---|---|
| `MOBILE_PORT` | Puerto de Metro en el host (default `8081`). |
