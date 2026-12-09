
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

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
          throw new Error(
            `JWT_SECRET debe tener al menos ${MIN_SECRET_LENGTH} caracteres.`,
          );
        }

        return {
          secret,
          signOptions: {
            expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as never,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
