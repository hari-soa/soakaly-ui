export const formatDuration = (minutes: number | null): string | null => {
  if (minutes === null) {
    return null;
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
};

export const formatServings = (servings: number | null): string | null => {
  if (servings === null) {
    return null;
  }
  return servings === 1 ? '1 serving' : `${servings} servings`;
};

export const formatHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};
