import type { UserRole } from '../../common/domain/roles';

export type { UserRole };
export { USER_ROLES } from '../../common/domain/roles';

export interface UserEntity {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdById: string | null;
  updatedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithSecret extends UserEntity {
  passwordHash: string;
}

export interface NewUser {
  email: string;
  passwordHash: string;
  fullName: string;
  role?: UserRole;
  createdById: string;
}

export interface UserChanges {
  fullName?: string;
  role?: UserRole;
  isActive?: boolean;
  passwordHash?: string;
  updatedById: string;
}

export interface UserListQuery {
  page: number;
  limit: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface UserPage {
  data: UserEntity[];
  total: number;
}
