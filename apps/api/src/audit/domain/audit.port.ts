export type AuditAction = 'CREATE' | 'UPDATE' | 'DEACTIVATE' | 'LOGIN' | 'SALE' | 'VOID';
export type AuditEntity = 'USER' | 'PRODUCT' | 'SALE';

export interface AuditPort {
  log(
    userId: string,
    action: AuditAction,
    entity: AuditEntity,
    entityId?: string,
    details?: Record<string, unknown>,
  ): Promise<void>;
}

export const AUDIT_PORT = Symbol('AUDIT_PORT');
