import { Injectable, Logger } from '@nestjs/common';
import {
  AuditAction as PrismaAuditAction,
  AuditAction,
  AuditEntity as PrismaAuditEntity,
  AuditEntity,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditPort } from '../domain/audit.port';

@Injectable()
export class PrismaAuditAdapter implements AuditPort {
  private readonly logger = new Logger(PrismaAuditAdapter.name);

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
          action: action as PrismaAuditAction,
          entity: entity as PrismaAuditEntity,
          entityId: entityId ?? null,
          details: details === undefined ? Prisma.JsonNull : (details as Prisma.InputJsonValue),
        },
      });
    } catch (error) {
      this.logger.error(`No se pudo registrar auditoria: ${(error as Error).message}`);
    }
  }
}
