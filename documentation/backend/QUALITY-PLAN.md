# Plan de calidad — Cuntienda

Objetivo: que la calidad sea **verificable**, no declarada. Cada norma citada debe tener un
artefacto que se pueda ejecutar o revisar.

## Alcance

Backend (`apps/api`) primero. Web, móvil y escritorio cuando existan como aplicación.

## Herramientas y para qué

| Herramienta | Norma que evidencia | Resultado esperado |
|-------------|---------------------|--------------------|
| ESLint + Prettier | 9001 (proceso), 25010 (mantenibilidad) | `npm run lint` sin errores |
| Jest + Supertest | 29119, 25010 (fiabilidad) | `npm test` en verde |
| GitHub Actions | 9001 (control), 27001 (cambios) | CI en cada PR |
| SonarQube | 25010, 27001 (A.8.28) | Reporte sin bloqueantes |
| Helmet + validación | 27001 (A.8.9) | Cabeceras y DTOs validados |
| Argon2id + JWT | 27001 (A.8.24) | Contraseñas y sesiones seguras |
| Registro de eventos | 27001 (A.8.15) | Logs de acceso y errores |

## Criterios de salida (definition of done)

1. `npm run lint` termina sin errores.
2. `npm test` ejecuta al menos un test y pasa.
3. `npm run build` compila.
4. El workflow de CI corre los tres pasos y queda en verde.
5. Existe `TEST-PLAN.md` con casos y trazabilidad.
6. Existe `SECURITY-POLICY.md` con activos, riesgos y controles.
7. SonarQube analiza el proyecto sin bloqueantes críticos.

## Fases

| Fase | Entregable | Norma |
|------|------------|-------|
| 1 | ESLint + Prettier + scripts | 9001, 25010 |
| 2 | Jest + Supertest + primer test e2e | 29119, 25010 |
| 3 | CI en GitHub Actions | 9001, 27001 |
| 4 | SonarQube | 25010, 27001 |
| 5 | Plan de pruebas y política de seguridad | 29119, 27001 |
| 6 | Helmet, validación, logging y Argon2 en la API | 27001 |

## Métricas de seguimiento

| Métrica | Objetivo |
|---------|----------|
| Cobertura de pruebas | ≥ 60 % en módulos de negocio |
| Errores de lint | 0 |
| Vulnerabilidades altas (`npm audit`) | 0 |
| Duplicación (Sonar) | < 3 % |
| Deuda técnica (Sonar) | < 5 días |

## Regla

Una norma solo se marca como cumplida cuando su evidencia está en el repositorio y se puede
ejecutar. Un documento que describe la práctica no sustituye la práctica.
