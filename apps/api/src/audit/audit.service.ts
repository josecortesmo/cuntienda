import { Injectable, Logger } from '@nestjs/common';
import { AuditAction, AuditEntity } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(
    userId: string,
    action: AuditAction,
    entity: AuditEntity,
    entityId?: string,
    details?: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId,
          action,
          entity,
          entityId: entityId ?? null,
          details: (details ?? undefined) as never,
        },
      });
    } catch (error) {
      this.logger.error(`No se pudo registrar auditoría: ${(error as Error).message}`);
    }
  }
}
