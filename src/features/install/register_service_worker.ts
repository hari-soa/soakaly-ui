export const SERVICE_WORKER_URL = '/service_worker.js';

interface ServiceWorkerHost {
  serviceWorker?: { register: (url: string) => Promise<unknown> };
}

export const registerServiceWorker = (host: ServiceWorkerHost = navigator, enabled: boolean = import.meta.env.PROD): boolean => {
  if (!enabled || !host.serviceWorker) return false;
  const serviceWorker = host.serviceWorker;
  const register = () => {
    serviceWorker.register(SERVICE_WORKER_URL).catch(() => undefined);
  };
  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
  return true;
};
