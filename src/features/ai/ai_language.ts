export type AiLanguage = 'en' | 'fr';

export interface AiLanguageOption {
  id: AiLanguage;
  label: string;
}

export const AI_LANGUAGES: AiLanguageOption[] = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
];
