import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/ui/button';
import { AI_LANGUAGES } from './ai_language';
import type { AiLanguage } from './ai_language';
import { ACTIONS, CHOICES, HAND, OVERLAY, PANEL, TEXT, TITLE } from './language_dialog_styles';

export interface LanguageDialogProps {
  onChoose: (language: AiLanguage) => void;
  onCancel: () => void;
}

export const LanguageDialog = ({ onChoose, onCancel }: LanguageDialogProps) => {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panel.current?.focus();
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onCancel();
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  return createPortal(
    <div className={OVERLAY} onClick={(event) => event.target === event.currentTarget && onCancel()}>
      <div ref={panel} className={PANEL} role="dialog" aria-modal="true" aria-label="Choose the language of the recipe" tabIndex={-1}>
        <div>
          <p className={HAND}>one last thing</p>
          <h2 className={TITLE}>Which language for the recipe?</h2>
          <p className={TEXT}>The AI writes the whole recipe in the language you choose, even if the source is in another one.</p>
        </div>
        <div className={CHOICES}>
          {AI_LANGUAGES.map(({ id, label }) => (
            <Button key={id} variant="secondary" onClick={() => onChoose(id)}>
              {label}
            </Button>
          ))}
        </div>
        <div className={ACTIONS}>
          <Button variant="ghost" small onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
