import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AUDIT_PORT, AuditPort } from '../../audit/domain/audit.port';
import { CreateUserDto, QueryUsersDto, ResetPasswordDto, UpdateUserDto } from '../users.dto';
import { UserRole } from '../domain/user.entity';
import { USER_REPOSITORY, UserRepository } from '../domain/user.repository';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(AUDIT_PORT) private readonly audit: AuditPort,
  ) {}

  async list(query: QueryUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const result = await this.users.list({
      page,
      limit,
      search: query.search,
      role: query.role as unknown as UserRole | undefined,
      isActive: query.isActive,
    });

    return {
      data: result.data,
      meta: { page, limit, total: result.total, totalPages: Math.ceil(result.total / limit) },
    };
  }

  async create(dto: CreateUserDto, actorId: string) {
    const exists = await this.users.findByEmail(dto.email);
    if (exists) throw new ConflictException('El email ya esta registrado');

    const user = await this.users.create({
      email: dto.email,
      passwordHash: await argon2.hash(dto.password),
      fullName: dto.fullName,
      role: dto.role as unknown as UserRole | undefined,
      createdById: actorId,
    });

    await this.audit.log(actorId, 'CREATE', 'USER', user.id);
    return user;
  }

  async findOne(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actorId: string) {
    await this.findOne(id);

    if (dto.isActive === false) {
      await this.ensureNotLastAdmin(id);
    }

    const user = await this.users.update(id, {
      fullName: dto.fullName,
      role: dto.role as unknown as UserRole | undefined,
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
    if (id === actorId) throw new ConflictException('No puede desactivar su propio usuario');
    await this.findOne(id);
    await this.ensureNotLastAdmin(id);

    await this.users.update(id, { isActive: false, updatedById: actorId });
    await this.audit.log(actorId, 'DEACTIVATE', 'USER', id);
  }

  private async ensureNotLastAdmin(id: string): Promise<void> {
    if (!(await this.users.isAdmin(id))) return;

    const activeAdmins = await this.users.countActiveAdminsExcluding(id);
    if (activeAdmins === 0) {
      throw new ConflictException('Debe existir al menos un administrador activo');
    }
  }

}
