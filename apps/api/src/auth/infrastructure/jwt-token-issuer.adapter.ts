import { Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { TokenIssuer, TokenPayload } from '../domain/token-issuer.port';

@Injectable()
export class JwtTokenIssuerAdapter implements TokenIssuer {
  constructor(private readonly jwt: JwtService) {}

  issue(payload: TokenPayload): Promise<string> {
    return this.jwt.signAsync(payload, {
      expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as JwtSignOptions['expiresIn'],
    });
  }
}
