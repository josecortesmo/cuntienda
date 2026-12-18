import * as argon2 from 'argon2';
import { AuditPort } from '../../audit/domain/audit.port';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../../common/domain/errors';
import { UserRepository } from '../../users/domain/user.repository';
import { ChangePasswordDto, LoginDto } from '../auth.dto';
import { TokenIssuer } from '../domain/token-issuer.port';

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenIssuer,
    private readonly audit: AuditPort,
  ) {}

  async login(dto: LoginDto): Promise<{
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    user: { id: string; email: string; fullName: string; role: string };
  }> {
    const user = await this.users.findByEmail(dto.email.trim().toLowerCase());
    if (!user) throw new UnauthorizedError('Credenciales inválidas');
    if (!user.isActive) throw new ForbiddenError('Usuario inactivo');

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) throw new UnauthorizedError('Credenciales inválidas');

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
    if (!user) throw new NotFoundError('Usuario no encontrado');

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
    if (!user) throw new NotFoundError('Usuario no encontrado');

    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) throw new ForbiddenError('Contraseña actual incorrecta');

    await this.users.update(userId, {
      passwordHash: await argon2.hash(dto.newPassword),
      updatedById: userId,
    });

    await this.audit.log(userId, 'UPDATE', 'USER', userId, { field: 'password' });
  }
}
