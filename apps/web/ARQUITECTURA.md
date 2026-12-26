# Arquitectura del frontend de CUNTienda

Este documento describe cómo está organizado el cliente React y qué dependencias se permiten entre sus capas. Web, Android y Windows comparten la misma interfaz; los clientes nativos empaquetan los recursos producidos por `apps/web`.

## Flujo de composición

`main.tsx` monta `app/App.tsx`. La aplicación resuelve la ruta, compone el shell y administra la sesión. `AppPage` selecciona una página publicada por cada feature. Las páginas llaman las funciones de su dominio; estas usan el transporte HTTP compartido.

```text
main → app → routing / layout / session → features → shared
                                      features/*/api → shared/api/http
```

`apps/mobile` y `apps/desktop` compilan e incluyen la salida web. No duplican páginas ni reglas comerciales.

## Carpetas

| Carpeta | Responsabilidad |
| --- | --- |
| `src/app` | Composición de la app, rutas, shell y ciclo de sesión. |
| `src/api` | Fachada de compatibilidad que reúne los servicios de dominio; se usa para pruebas y composición transversal. |
| `src/features/<dominio>/pages` | Páginas del dominio y sus pruebas de interacción. |
| `src/features/<dominio>/api` | Rutas y operaciones HTTP propias del dominio. |
| `src/features/sales/model` | Reglas puras de pago, resumen y validación de venta. |
| `src/shared/api` | Transporte HTTP, errores comunes y health API. |
| `src/shared/session` | Persistencia del token, expiración y sincronización de identidad. |
| `src/shared/ui` | Componentes visuales genéricos, agrupados por tipo; `src/shared/ui.tsx` conserva el punto de importación común. |
| `src/shared/input`, `validation`, `utils` | Máscaras, reglas de validación y utilidades puras. |
| `src/shared/styles` | Tokens, entrada CSS y capas de estilos en orden de cascada. |
| `src/test` | Configuración global del entorno de pruebas. |

## Reglas de dependencia

1. `app` puede componer `features` y `shared`; los detalles de una pantalla no viven en el shell.
2. Una feature publica su página desde `index.ts` y sus operaciones desde `api/index.ts`.
3. Una feature puede usar APIs públicas de otra feature cuando un flujo realmente depende de ella; no importa archivos internos de otra feature.
4. Las APIs de features solo dependen de `shared/api/http` y de tipos compartidos.
5. `shared` no importa `app` ni `features`. Los componentes de UI no hacen solicitudes de negocio.
6. `src/api/client.ts` agrupa APIs existentes sin cambiar rutas HTTP, métodos, payloads ni respuestas.
7. `apps/api`, Prisma, SQL y migraciones quedan fuera de los cambios de frontend.

## Sesión y rutas

- `app/session/useAuthSession.ts` restaura y verifica la sesión, reacciona al evento de no autorizado y ofrece iniciar/cerrar/reintentar.
- `useSessionActivity.ts` conserva el cierre por inactividad y el registro de actividad.
- `useSessionRevision.ts` detecta cambios de identidad entre pestañas y solicita la reconstrucción de la app para volver a validar `/auth/me`.
- `app/routing/routes.ts` define las rutas, visibilidad por rol y rutas de desarrollo.
- `AppShell.tsx` conserva navegación y estructura visual; `AppPage.tsx` monta solo la página activa.

## API cliente

`shared/api/http.ts` conserva timeout, Bearer, parsing, errores y cierre por 401 válido para la sesión actual. Los módulos de dominio declaran sus operaciones y la fachada `src/api/client.ts` mantiene la forma `api.auth`, `api.products`, `api.users`, `api.sales`, `api.refunds` y `api.health` para los consumidores que aún la necesitan.

La configuración del origen por plataforma y el contrato servido por el backend siguen siendo decisiones separadas. Cualquier cambio de URL se coordina con el responsable del despliegue; no se cambia el backend desde este paquete.

## CSS

`shared/styles/app.css` sigue siendo la entrada importada por `main.tsx`. Importa los archivos de capa en el orden que ya tenía la hoja integrada para preservar la cascada visual. Las reglas repetidas de iteraciones anteriores se dejaron intactas en esta pasada; su consolidación requiere comparación visual en navegador, Android y Electron.

## Verificación esperada por cambio

- Revisar el listado exacto de rutas modificadas; no agregar todo el repositorio.
- Ejecutar lint, pruebas unitarias, informe de cobertura y build web.
- Verificar los flujos E2E de web y Electron con datos de prueba aislados.
- Confirmar que `git diff --name-only` no incluya `apps/api`, Prisma, SQL ni migraciones.
- Revisar visualmente responsive y estilos antes de consolidar reglas CSS.
