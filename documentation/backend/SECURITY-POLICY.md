# Política de seguridad — Cuntienda

Alineada con ISO/IEC 27001:2022 (Anexo A). No es una certificación; es la política interna
del proyecto y la evidencia de los controles aplicados.

## 1. Alcance

Backend (`apps/api`), base de datos PostgreSQL, repositorio y entornos de despliegue.

## 2. Activos

| Activo | Tipo | Responsable |
|--------|------|-------------|
| Código fuente | Información | Equipo de desarrollo |
| Base de datos `cuntienda` | Información | Equipo de desarrollo |
| Credenciales de usuarios | Información sensible | Cada usuario |
| `JWT_SECRET` y credenciales de BD | Secreto | Administrador |
| API y contenedores | Servicio | Equipo de desarrollo |
| Repositorio GitHub | Servicio | Owner |

## 3. Roles y accesos

| Rol | Permisos |
|-----|----------|
| `ADMIN` | Gestión de usuarios y productos; consulta de ventas e indicadores |
| `CASHIER` | Consulta de productos y registro de ventas |
| Owner del repo | Administración de GitHub y secretos |

- Principio de mínimo privilegio.
- Acceso privilegiado solo con `ADMIN`.
- Sin cuentas compartidas; cada usuario tiene credenciales propias.

## 4. Controles aplicados

| Control | Implementación |
|---------|----------------|
| A.5.15 Control de acceso | JWT + roles + guard global |
| A.8.2 Acceso privilegiado | Rol `ADMIN` para usuarios y productos |
| A.8.9 Configuración segura | Helmet, CORS restringido, `x-powered-by` desactivado |
| A.8.24 Criptografía | Argon2id para contraseñas; JWT firmado con HS256 |
| A.8.28 Codificación segura | Validación de DTOs, consultas parametrizadas (Prisma), ESLint |
| A.8.8 Vulnerabilidades | `npm audit` en CI |
| A.8.32 Gestión de cambios | Ramas `main/develop/feature/*` + Pull Request + CI |
| A.8.16 Monitoreo | `/api/health` |

## 5. Gestión de secretos

- `.env` no se versiona; plantilla en `.env.example`.
- `JWT_SECRET` y `DB_PASSWORD` se generan aleatorios y se guardan fuera del repositorio.
- Nunca se registran secretos en logs ni en mensajes de error.
- Rotación de `JWT_SECRET` invalida las sesiones activas.

## 6. Contraseñas

- Almacenadas con **Argon2id**; nunca en texto plano.
- Mínimo 8 caracteres; se recomienda 12.
- No se devuelven en ninguna respuesta (`passwordHash` excluido siempre).
- Cambio propio exige la contraseña actual; el reset por admin no la exige.

## 7. Registro y auditoría

- Registrar inicio de sesión fallido, cambios de usuario y errores 5xx.
- No registrar contraseñas, tokens ni datos personales innecesarios.
- Los logs se conservan según la política del entorno.

## 8. Copias de seguridad

- Respaldo diario de PostgreSQL en producción.
- Verificación de restauración al menos una vez por periodo.
- El respaldo se almacena fuera del servidor de aplicación.

## 9. Vulnerabilidades y dependencias

- `npm audit --audit-level=high` en cada PR.
- Revisión de dependencias antes de agregar una nueva.
- Actualización de parches de seguridad con prioridad alta.

## 10. Respuesta a incidentes

1. Detectar y registrar el incidente.
2. Contener (revocar tokens, desactivar usuario, aislar servicio).
3. Erradicar la causa.
4. Recuperar y verificar.
5. Documentar la lección aprendida.

## 11. Revisión

Esta política se revisa al cierre de cada corte académico o cuando cambie el alcance.
