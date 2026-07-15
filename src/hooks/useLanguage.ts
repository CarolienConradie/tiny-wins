import { useState, useEffect } from 'react';
import { t, changeLanguage, getCurrentLanguage, loadLanguage, subscribeToLanguageChanges } from '../i18n';

export interface Language {
  code: string;
  label: string;
  nativeLabel: string;
}

export const LANGUAGES: Language[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語' },
];

export const useLanguage = () => {
  const [lang, setLang] = useState(getCurrentLanguage());

  useEffect(() => {
    loadLanguage().then(() => setLang(getCurrentLanguage()));
    return subscribeToLanguageChanges(() => setLang(getCurrentLanguage()));
  }, []);

  const setLanguage = async (code: string) => {
    await changeLanguage(code);
  };

  return { t, lang, setLanguage, languages: LANGUAGES };
};
