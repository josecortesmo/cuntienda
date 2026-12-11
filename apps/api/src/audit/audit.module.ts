import { Global, Module } from '@nestjs/common';
import { AUDIT_PORT } from './domain/audit.port';
import { PrismaAuditAdapter } from './infrastructure/prisma-audit.adapter';

@Global()
@Module({
  providers: [{ provide: AUDIT_PORT, useClass: PrismaAuditAdapter }],
  exports: [AUDIT_PORT],
})
export class AuditModule {}
