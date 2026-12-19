import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { USER_REPOSITORY } from '../users/domain/user.repository';
import type { UserRepository } from '../users/domain/user.repository';
import { IS_PUBLIC_KEY, type AuthUser } from './auth.decorators';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const header: string | undefined = request.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token requerido');
    }

    let payload: { id?: unknown };
    try {
      payload = await this.jwt.verifyAsync<{ id?: unknown }>(header.slice(7));
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
    if (
      typeof payload?.id !== 'string' ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(payload.id)
    ) {
      throw new UnauthorizedException('Identidad inválida');
    }

    const user = await this.currentUser(payload.id);
    if (!user?.isActive) {
      throw new UnauthorizedException('Sesión no válida');
    }
    const { id, email, fullName, role } = user;
    request.user = { id, email, fullName, role } satisfies AuthUser;
    return true;
  }

  private async currentUser(id: string) {
    try {
      return await this.users.findById(id);
    } catch {
      throw new ServiceUnavailableException('No fue posible verificar la sesión');
    }
  }
}
