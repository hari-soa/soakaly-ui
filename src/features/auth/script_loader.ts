const pending = new Map<string, Promise<void>>();

export const loadScript = (source: string): Promise<void> => {
  const existing = pending.get(source);
  if (existing) {
    return existing;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = source;
    element.async = true;
    element.onload = () => resolve();
    element.onerror = () => {
      pending.delete(source);
      reject(new Error(`Could not load ${source}`));
    };
    document.head.appendChild(element);
  });
  pending.set(source, promise);
  return promise;
};
