import { ForbiddenException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AUDIT_PORT, AuditPort } from '../../audit/domain/audit.port';
import { USER_REPOSITORY, UserRepository } from '../../users/domain/user.repository';
import { ChangePasswordDto, LoginDto } from '../auth.dto';
import { TOKEN_ISSUER, TokenIssuer } from '../domain/token-issuer.port';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(TOKEN_ISSUER) private readonly tokens: TokenIssuer,
    @Inject(AUDIT_PORT) private readonly audit: AuditPort,
  ) {}

  async login(dto: LoginDto): Promise<{
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    user: { id: string; email: string; fullName: string; role: string };
  }> {
    const user = await this.users.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Credenciales invalidas');
    if (!user.isActive) throw new ForbiddenException('Usuario inactivo');

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) throw new UnauthorizedException('Credenciales invalidas');

    const accessToken = await this.tokens.issue({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    await this.audit.log(user.id, 'LOGIN', 'USER', user.id);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 86400,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    };
  }

  async me(userId: string): Promise<Record<string, unknown>> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      createdById: user.createdById,
      updatedById: user.updatedById,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.users.findSecretById(userId);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) throw new ForbiddenException('Contrasena actual incorrecta');

    await this.users.update(userId, {
      passwordHash: await argon2.hash(dto.newPassword),
      updatedById: userId,
    });

    await this.audit.log(userId, 'UPDATE', 'USER', userId, { field: 'password' });
  }
}
