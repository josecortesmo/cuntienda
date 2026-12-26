import { Module } from '@nestjs/common';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { AuditPort, AUDIT_PORT } from '../audit/domain/audit.port';
import { UserRepository, USER_REPOSITORY } from '../users/domain/user.repository';
import { UsersModule } from '../users/users.module';
import { AuthService } from './application/auth.service';
import { AuthController } from './auth.controller';
import { TokenIssuer, TOKEN_ISSUER } from './domain/token-issuer.port';
import { JwtTokenIssuerAdapter } from './infrastructure/jwt-token-issuer.adapter';

const MIN_SECRET_LENGTH = 32;

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const secret = process.env.JWT_SECRET?.trim();

        if (!secret) {
          throw new Error('JWT_SECRET no esta configurado en el entorno.');
        }

        if (secret.length < MIN_SECRET_LENGTH) {
          throw new Error(`JWT_SECRET debe tener al menos ${MIN_SECRET_LENGTH} caracteres.`);
        }

        return {
          secret,
          signOptions: {
            expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as JwtSignOptions['expiresIn'],
          },
        };
      },
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [
    {
      provide: AuthService,
      useFactory: (users: UserRepository, tokens: TokenIssuer, audit: AuditPort) =>
        new AuthService(users, tokens, audit),
      inject: [USER_REPOSITORY, TOKEN_ISSUER, AUDIT_PORT],
    },
    { provide: TOKEN_ISSUER, useClass: JwtTokenIssuerAdapter },
  ],
  exports: [AuthService],
})
export class AuthModule {}
