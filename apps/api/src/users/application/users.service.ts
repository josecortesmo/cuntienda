import * as argon2 from 'argon2';
import { AuditPort } from '../../audit/domain/audit.port';
import { ConflictError, NotFoundError } from '../../common/domain/errors';
import { CreateUserDto, QueryUsersDto, ResetPasswordDto, UpdateUserDto } from '../users.dto';
import { UserRepository } from '../domain/user.repository';

export class UsersService {
  constructor(
    private readonly users: UserRepository,
    private readonly audit: AuditPort,
  ) {}

  async list(query: QueryUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const result = await this.users.list({
      page,
      limit,
      search: query.search,
      role: query.role,
      isActive: query.isActive,
    });

    return {
      data: result.data,
      meta: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) },
    };
  }

  async create(dto: CreateUserDto, actorId: string) {
    const email = dto.email.trim().toLowerCase();
    const exists = await this.users.findByEmail(email);
    if (exists) throw new ConflictError('El email ya está registrado');

    const user = await this.users.create({
      email,
      passwordHash: await argon2.hash(dto.password),
      fullName: dto.fullName,
      role: dto.role,
      createdById: actorId,
    });

    await this.audit.log(actorId, 'CREATE', 'USER', user.id);
    return user;
  }

  async findOne(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('Usuario no encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actorId: string) {
    await this.findOne(id);

    if (dto.isActive === false) {
      await this.ensureNotLastAdmin(id);
    }

    const user = await this.users.update(id, {
      fullName: dto.fullName,
      role: dto.role,
      isActive: dto.isActive,
      updatedById: actorId,
    });

    await this.audit.log(actorId, 'UPDATE', 'USER', id, { ...dto });
    return user;
  }

  async resetPassword(id: string, dto: ResetPasswordDto, actorId: string) {
    await this.findOne(id);

    await this.users.update(id, {
      passwordHash: await argon2.hash(dto.newPassword),
      updatedById: actorId,
    });

    await this.audit.log(actorId, 'UPDATE', 'USER', id, { field: 'password' });
  }

  async deactivate(id: string, actorId: string) {
    if (id === actorId) throw new ConflictError('No puede desactivar su propio usuario');
    await this.findOne(id);
    await this.ensureNotLastAdmin(id);

    await this.users.update(id, { isActive: false, updatedById: actorId });
    await this.audit.log(actorId, 'DEACTIVATE', 'USER', id);
  }

  private async ensureNotLastAdmin(id: string): Promise<void> {
    if (!(await this.users.isAdmin(id))) return;

    const activeAdmins = await this.users.countActiveAdminsExcluding(id);
    if (activeAdmins === 0) {
      throw new ConflictError('Debe existir al menos un administrador activo');
    }
  }
}
