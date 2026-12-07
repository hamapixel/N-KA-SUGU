import { describe, expect, it } from 'vitest';
import { resolveTheme } from './theme';

describe('theme', () => {
  it('honors a saved preference', () => expect(resolveTheme('dark', false)).toBe('dark'));
  it('falls back to system preference', () => expect(resolveTheme(null, true)).toBe('dark'));
  it('ignores invalid values', () => expect(resolveTheme('invalid', false)).toBe('light'));
});
