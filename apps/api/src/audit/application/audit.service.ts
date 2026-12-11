import { Inject, Injectable } from '@nestjs/common';
import { AuditAction, AuditEntity, AuditPort, AUDIT_PORT } from '../domain/audit.port';

@Injectable()
export class AuditService implements AuditPort {
  constructor(@Inject(AUDIT_PORT) private readonly port: AuditPort) {}

  log(
    userId: string,
    action: AuditAction,
    entity: AuditEntity,
    entityId?: string,
    details?: Record<string, unknown>,
  ): Promise<void> {
    return this.port.log(userId, action, entity, entityId, details);
  }
}
