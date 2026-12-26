import { describe, expect, it, jest } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { JwtTokenIssuerAdapter } from './jwt-token-issuer.adapter';

describe('JwtTokenIssuerAdapter', () => {
  it('firma el token con la expiracion configurada', async () => {
    const signAsync = jest.fn(async () => 'token-firmado');
    const adapter = new JwtTokenIssuerAdapter({ signAsync } as unknown as JwtService);

    const token = await adapter.issue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'admin@cuntienda.local',
      role: 'ADMIN',
      fullName: 'Administrador',
    });

    expect(token).toBe('token-firmado');
    expect(signAsync).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'admin@cuntienda.local', role: 'ADMIN' }),
      { expiresIn: expect.anything() },
    );
  });
});
