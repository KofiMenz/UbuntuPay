import { describe, expect, it } from 'vitest';
import { isValidGhanaPhone, networkFromPhone, normalizeGhanaPhone, phoneLookupVariants } from '../src/lib/phone';

describe('normalizeGhanaPhone', () => {
  it('normalises local Ghana numbers to +233', () => {
    expect(normalizeGhanaPhone('0244123456')).toBe('+233244123456');
    expect(normalizeGhanaPhone('0244 123 456')).toBe('+233244123456');
    expect(normalizeGhanaPhone('024-412-3456')).toBe('+233244123456');
  });

  it('accepts international and nine-digit input', () => {
    expect(normalizeGhanaPhone('233244123456')).toBe('+233244123456');
    expect(normalizeGhanaPhone('+233244123456')).toBe('+233244123456');
    expect(normalizeGhanaPhone('244123456')).toBe('+233244123456');
  });

  it('rejects unsupported or malformed numbers', () => {
    expect(normalizeGhanaPhone('')).toBe('');
    expect(normalizeGhanaPhone('12345')).toBe('');
    expect(normalizeGhanaPhone('0301234567')).toBe('');
    expect(isValidGhanaPhone('0244123456')).toBe(true);
    expect(isValidGhanaPhone('0000000000')).toBe(false);
  });
});

describe('networkFromPhone', () => {
  it('detects MTN, Telecel and AT prefixes', () => {
    expect(networkFromPhone('0244123456')).toBe('MTN');
    expect(networkFromPhone('0254123456')).toBe('MTN');
    expect(networkFromPhone('0534123456')).toBe('MTN');
    expect(networkFromPhone('0544123456')).toBe('MTN');
    expect(networkFromPhone('0204123456')).toBe('TELECEL');
    expect(networkFromPhone('0504123456')).toBe('TELECEL');
    expect(networkFromPhone('0274123456')).toBe('AT');
    expect(networkFromPhone('0564123456')).toBe('AT');
  });

  it('falls back to MTN for unknown prefixes', () => {
    expect(networkFromPhone('0304123456')).toBe('MTN');
  });
});

describe('phoneLookupVariants', () => {
  it('returns international, local and subscriber variants', () => {
    expect(phoneLookupVariants('0244123456')).toEqual(['+233244123456', '0244123456', '244123456']);
  });

  it('returns the original value when the number cannot be normalised', () => {
    expect(phoneLookupVariants('n/a')).toEqual(['n/a']);
  });
});
