import { useState } from 'react';
import { DownloadIcon } from '../../components/icons/icons';
import { INSTALL_BUTTON, INSTALL_HELP, INSTALL_LABEL, INSTALL_WRAPPER } from './install_button_styles';
import { useInstallPrompt } from './use_install_prompt';

export const InstallButton = () => {
  const { canInstall, needsManualSteps, install } = useInstallPrompt();
  const [helpOpen, setHelpOpen] = useState(false);

  if (!canInstall && !needsManualSteps) return null;

  const handleClick = () => {
    if (canInstall) {
      void install();
      return;
    }
    setHelpOpen((open) => !open);
  };

  return (
    <div className={INSTALL_WRAPPER}>
      <button type="button" className={INSTALL_BUTTON} onClick={handleClick} title="Install the app" aria-expanded={needsManualSteps ? helpOpen : undefined}>
        <DownloadIcon className="size-5" />
        <span className={INSTALL_LABEL}>Install</span>
      </button>
      {needsManualSteps && helpOpen ? (
        <p role="status" className={INSTALL_HELP}>
          On iPhone and iPad, tap the Share button, then Add to Home Screen.
        </p>
      ) : null}
    </div>
  );
};
