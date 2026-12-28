import type { Language } from '../../../schemas/archive';
import { base } from './i18n';

const key = 'material:' + base + ':language:1';

export function matchLanguage(languages?: readonly string[], fallback?: string): Language {
  for (const tag of languages?.length ? languages : [fallback]) {
    if (!tag) continue;
    try {
      const { language } = new Intl.Locale(tag);
      if (language === 'zh' || language === 'en') return language;
    } catch {
      // A malformed tag should not hide a later supported language.
    }
  }
  return 'en';
}

export function entryLanguage(): Language {
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // Browsers may block even reading localStorage.
  }
  return matchLanguage(navigator.languages, navigator.language);
}

export function rememberLanguage(language: string) {
  if (language !== 'zh' && language !== 'en') return;
  try {
    localStorage.setItem(key, language);
  } catch {
    // Navigation still works without persistent storage.
  }
}
