import { Role } from '@prisma/client';
import { UserRole } from '../../common/domain/roles';
import { UserEntity, UserWithSecret } from '../domain/user.entity';

type UserRow = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export const toDomainRole = (role: string): UserRole => (role === 'ADMIN' ? 'ADMIN' : 'CASHIER');

export const toPrismaRole = (role: UserRole): Role =>
  role === 'ADMIN' ? Role.ADMIN : Role.CASHIER;

export const toUserEntity = (user: UserRow): UserEntity => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  role: toDomainRole(user.role),
  isActive: user.isActive,
  createdById: user.createdById,
  updatedById: user.updatedById,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const toUserWithSecret = (user: UserRow & { passwordHash: string }): UserWithSecret => ({
  ...toUserEntity(user),
  passwordHash: user.passwordHash,
});
