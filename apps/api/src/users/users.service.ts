import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AuditEntity, Prisma, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, QueryUsersDto, ResetPasswordDto, UpdateUserDto } from './users.dto';

const publicUser = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  createdById: true,
  updatedById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: QueryUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.isActive === undefined ? {} : { isActive: query.isActive }),
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: 'insensitive' } },
              { fullName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, data] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: publicUser,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async create(dto: CreateUserDto, actorId: string) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('El email ya está registrado');

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash: await argon2.hash(dto.password),
        fullName: dto.fullName,
        role: dto.role ?? Role.CASHIER,
        createdById: actorId,
      },
      select: publicUser,
    });

    await this.audit.log(actorId, AuditAction.CREATE, AuditEntity.USER, user.id);
    return user;
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUser });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto, actorId: string) {
    await this.findOne(id);

    if (dto.isActive === false) {
      await this.ensureNotLastAdmin(id);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.fullName === undefined ? {} : { fullName: dto.fullName }),
        ...(dto.role === undefined ? {} : { role: dto.role }),
        ...(dto.isActive === undefined ? {} : { isActive: dto.isActive }),
        updatedById: actorId,
      },
      select: publicUser,
    });

    await this.audit.log(actorId, AuditAction.UPDATE, AuditEntity.USER, id, { ...dto });
    return user;
  }

  async resetPassword(id: string, dto: ResetPasswordDto, actorId: string) {
    await this.findOne(id);
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await argon2.hash(dto.newPassword), updatedById: actorId },
    });
    await this.audit.log(actorId, AuditAction.UPDATE, AuditEntity.USER, id, { field: 'password' });
  }

  async deactivate(id: string, actorId: string) {
    if (id === actorId) throw new ConflictException('No puede desactivar su propio usuario');
    await this.findOne(id);
    await this.ensureNotLastAdmin(id);

    await this.prisma.user.update({
      where: { id },
      data: { isActive: false, updatedById: actorId },
    });
    await this.audit.log(actorId, AuditAction.DEACTIVATE, AuditEntity.USER, id);
  }

  private async ensureNotLastAdmin(id: string): Promise<void> {
    const admin = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (admin?.role !== Role.ADMIN) return;

    const activeAdmins = await this.prisma.user.count({
      where: { role: Role.ADMIN, isActive: true, id: { not: id } },
    });
    if (activeAdmins === 0) {
      throw new ConflictException('Debe existir al menos un administrador activo');
    }
  }
}
