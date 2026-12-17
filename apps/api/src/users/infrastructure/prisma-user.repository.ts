import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRole } from '../../common/domain/roles';
import {
  NewUser,
  UserChanges,
  UserEntity,
  UserListQuery,
  UserPage,
  UserWithSecret,
} from '../domain/user.entity';
import { UserRepository } from '../domain/user.repository';
import { toPrismaRole, toUserEntity, toUserWithSecret } from './user.mapper';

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
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<UserWithSecret | null> {
    const user = await this.prisma.user.findFirst({
      where: { email: { equals: email.trim(), mode: 'insensitive' } },
    });
    return user ? toUserWithSecret(user) : null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUser });
    return user ? toUserEntity(user) : null;
  }

  async findSecretById(id: string): Promise<UserWithSecret | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? toUserWithSecret(user) : null;
  }

  async isAdmin(id: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    return user?.role === Role.ADMIN;
  }

  async countActiveAdminsExcluding(id: string): Promise<number> {
    return this.prisma.user.count({
      where: { role: Role.ADMIN, isActive: true, id: { not: id } },
    });
  }

  async list(query: UserListQuery): Promise<UserPage> {
    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: toPrismaRole(query.role) } : {}),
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

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: publicUser,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { data: rows.map(toUserEntity), total };
  }

  async create(data: NewUser): Promise<UserEntity> {
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        fullName: data.fullName,
        role: data.role ? toPrismaRole(data.role) : Role.CASHIER,
        createdById: data.createdById,
      },
      select: publicUser,
    });

    return toUserEntity(user);
  }

  async update(id: string, changes: UserChanges): Promise<UserEntity> {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(changes.fullName === undefined ? {} : { fullName: changes.fullName }),
        ...(changes.role === undefined ? {} : { role: toPrismaRole(changes.role as UserRole) }),
        ...(changes.isActive === undefined ? {} : { isActive: changes.isActive }),
        ...(changes.passwordHash === undefined ? {} : { passwordHash: changes.passwordHash }),
        updatedById: changes.updatedById,
      },
      select: publicUser,
    });

    return toUserEntity(user);
  }
}
