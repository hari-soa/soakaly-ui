export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

export const normalizeUsername = (value: string): string => value.trim().toLowerCase();

export const isValidUsername = (value: string): boolean => USERNAME_PATTERN.test(value);

export const describeUsernameProblem = (value: string): string | null => {
  if (value.length < 3) {
    return 'Use at least 3 characters';
  }
  if (value.length > 20) {
    return 'Use at most 20 characters';
  }
  if (!USERNAME_PATTERN.test(value)) {
    return 'Use lowercase letters, digits, underscore or dot';
  }
  return null;
};
