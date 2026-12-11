import { Role, User } from '@prisma/client';
import { UserEntity, UserRole, UserWithSecret } from '../domain/user.entity';

export const toUserEntity = (user: User): UserEntity => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  role: String(user.role) as UserRole,
  isActive: user.isActive,
  createdById: user.createdById,
  updatedById: user.updatedById,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const toUserWithSecret = (user: User): UserWithSecret => ({
  ...toUserEntity(user),
  passwordHash: user.passwordHash,
});

export const toPrismaRole = (role: UserRole): Role => role as unknown as Role;
