import { describe, expect, it } from 'vitest';
import { describeUsernameProblem, isValidUsername, normalizeUsername } from '../src/features/auth/username_rules';

describe('username rules', () => {
  it('normalizes case and spaces', () => {
    expect(normalizeUsername('  Marie_Cuisine ')).toBe('marie_cuisine');
  });

  it.each(['abc', 'marie.cuisine', 'a_b_c_1', 'x'.repeat(20)])('accepts %s', (value) => {
    expect(isValidUsername(value)).toBe(true);
    expect(describeUsernameProblem(value)).toBeNull();
  });

  it.each([
    ['ab', 'at least 3'],
    ['x'.repeat(21), 'at most 20'],
    ['with space', 'lowercase letters'],
    ['Upper', 'lowercase letters'],
    ['dash-name', 'lowercase letters'],
  ])('explains why %s is refused', (value, message) => {
    expect(isValidUsername(value)).toBe(false);
    expect(describeUsernameProblem(value)).toContain(message);
  });
});
