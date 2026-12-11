import { Module } from '@nestjs/common';
import { AuditPort, AUDIT_PORT } from '../audit/domain/audit.port';
import { UsersService } from './application/users.service';
import { UserRepository, USER_REPOSITORY } from './domain/user.repository';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { UsersController } from './users.controller';

@Module({
  controllers: [UsersController],
  providers: [
    {
      provide: UsersService,
      useFactory: (users: UserRepository, audit: AuditPort) => new UsersService(users, audit),
      inject: [USER_REPOSITORY, AUDIT_PORT],
    },
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
  ],
  exports: [USER_REPOSITORY],
})
export class UsersModule {}
