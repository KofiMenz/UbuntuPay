import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { config } from '../src/config';
import { ApiError } from '../src/lib/errors';
import {
  durationSeconds,
  hashRefreshToken,
  hashToken,
  issueRefreshToken,
  makeReference,
  makeSimulationToken,
  signAccessToken,
  verifyAccessToken,
} from '../src/lib/tokens';

describe('access tokens', () => {
  it('round-trips a signed access token', () => {
    const { token } = signAccessToken({ id: 'usr_test', role: 'USER' });
    expect(verifyAccessToken(token)).toEqual({ sub: 'usr_test', role: 'USER', type: 'access' });
  });

  it('rejects tokens signed for another audience', () => {
    const token = jwt.sign({ sub: 'usr_test', role: 'USER', type: 'access' }, config.jwtAccessSecret, {
      expiresIn: '5m',
      issuer: 'ubuntupay-api',
      audience: 'someone-else',
    });
    expect(() => verifyAccessToken(token)).toThrowError(ApiError);
    try {
      verifyAccessToken(token);
    } catch (error) {
      expect((error as ApiError).code).toBe('INVALID_TOKEN');
    }
  });

  it('flags expired tokens distinctly', () => {
    const token = jwt.sign({ sub: 'usr_test', role: 'USER', type: 'access' }, config.jwtAccessSecret, {
      expiresIn: -10,
      issuer: 'ubuntupay-api',
      audience: 'ubuntupay-clients',
    });
    try {
      verifyAccessToken(token);
      throw new Error('expected an error');
    } catch (error) {
      expect((error as ApiError).code).toBe('TOKEN_EXPIRED');
    }
  });

  it('rejects malformed tokens', () => {
    try {
      verifyAccessToken('not-a-jwt');
      throw new Error('expected an error');
    } catch (error) {
      expect((error as ApiError).code).toBe('INVALID_TOKEN');
    }
  });
});

describe('refresh tokens', () => {
  it('hashes with the configured pepper and is deterministic', () => {
    const token = 'refresh-token-value';
    expect(hashRefreshToken(token)).toBe(hashRefreshToken(token));
    expect(hashRefreshToken(token)).not.toBe(hashToken(token));
    expect(hashRefreshToken(token)).toHaveLength(64);
  });

  it('issues unique refresh tokens with a future expiry', () => {
    const first = issueRefreshToken();
    const second = issueRefreshToken();
    expect(first.token).not.toBe(second.token);
    expect(first.tokenHash).toBe(hashRefreshToken(first.token));
    expect(first.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});

describe('references', () => {
  it('uses the unambiguous alphabet and requested length', () => {
    const reference = makeReference('UBP-PAY', 10);
    expect(reference).toMatch(/^UBP-PAY-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/);
    expect(reference).not.toMatch(/[IO01]/);
  });

  it('marks simulation tokens clearly', () => {
    expect(makeSimulationToken()).toMatch(/^sim_[A-Za-z0-9_-]{20,}$/);
  });
});

describe('durationSeconds', () => {
  it('parses jwt-style durations', () => {
    expect(durationSeconds('15m')).toBe(900);
    expect(durationSeconds('30d')).toBe(2592000);
    expect(durationSeconds('45s')).toBe(45);
    expect(durationSeconds('nonsense')).toBe(900);
  });
});
