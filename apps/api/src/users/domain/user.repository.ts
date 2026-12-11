import { NewUser, UserChanges, UserEntity, UserListQuery, UserPage, UserWithSecret } from './user.entity';

export interface UserRepository {
  findByEmail(email: string): Promise<UserWithSecret | null>;
  findById(id: string): Promise<UserEntity | null>;
  findSecretById(id: string): Promise<UserWithSecret | null>;
  isAdmin(id: string): Promise<boolean>;
  countActiveAdminsExcluding(id: string): Promise<number>;
  list(query: UserListQuery): Promise<UserPage>;
  create(data: NewUser): Promise<UserEntity>;
  update(id: string, changes: UserChanges): Promise<UserEntity>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
