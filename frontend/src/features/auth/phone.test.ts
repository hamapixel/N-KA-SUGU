import { describe, expect, it } from 'vitest';
import { localPhone, validPhone } from './phone';

describe('Malian phone', () => {
  it('accepts local numbers', () => expect(validPhone('76 12 34 56')).toBe(true));
  it('normalizes an international number', () => expect(localPhone('+223 76 12 34 56')).toBe('76123456'));
  it('accepts 00223', () => expect(validPhone('0022376123456')).toBe(true));
  it('rejects other countries and malformed numbers', () => {
    expect(validPhone('+22176123456')).toBe(false);
    expect(validPhone('7612345')).toBe(false);
    expect(validPhone('7612345a')).toBe(false);
  });
});
