import { UserRole } from '../../users/domain/user.entity';

export interface TokenPayload {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export interface TokenIssuer {
  issue(payload: TokenPayload): Promise<string>;
}

export const TOKEN_ISSUER = Symbol('TOKEN_ISSUER');
