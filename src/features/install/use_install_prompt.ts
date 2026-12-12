import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const isRunningInstalled = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)')?.matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const isAppleMobile = (): boolean => /iphone|ipad|ipod/i.test(navigator.userAgent);

export interface InstallPrompt {
  canInstall: boolean;
  needsManualSteps: boolean;
  install: () => Promise<void>;
}

export const useInstallPrompt = (): InstallPrompt => {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(isRunningInstalled);

  useEffect(() => {
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return;
    setPromptEvent(null);
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') setInstalled(true);
  }, [promptEvent]);

  return {
    canInstall: !installed && promptEvent !== null,
    needsManualSteps: !installed && promptEvent === null && isAppleMobile(),
    install,
  };
};
