import type { Language } from '../../../schemas/archive';
import { base } from './i18n';

const key = 'material:' + base + ':language:1';

export function matchLanguage(languages?: readonly string[], fallback?: string): Language {
  for (const tag of languages?.length ? languages : [fallback]) {
    if (!tag) continue;
    try {
      const { language, script, region } = new Intl.Locale(tag);
      if (language === 'ja') return 'ja';
      if (language === 'en') return 'en';
      if (language !== 'zh') continue;
      if (script === 'Hans') return 'zh';
      if (script === 'Hant') return 'zh-tw';
      return region === 'TW' || region === 'HK' || region === 'MO' ? 'zh-tw' : 'zh';
    } catch {
      // A malformed tag should not hide a later supported language.
    }
  }
  return 'en';
}

export function entryLanguage(): Language {
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'zh' || saved === 'zh-tw' || saved === 'en' || saved === 'ja') return saved;
  } catch {
    // Browsers may block even reading localStorage.
  }
  return matchLanguage(navigator.languages, navigator.language);
}

export function rememberLanguage(language: string) {
  if (language !== 'zh' && language !== 'zh-tw' && language !== 'en' && language !== 'ja') return;
  try {
    localStorage.setItem(key, language);
  } catch {
    // Navigation still works without persistent storage.
  }
}

export const languageNames = { zh: '简体中文', 'zh-tw': '繁體中文', en: 'English', ja: '日本語' } as const;

// Only propagate context. Leave the path of each server-rendered link intact.
export function updateLanguageLinks(search: string, hash: string) {
  // A correction belongs to this event alone. Keep even repeated design
  // parameters invalid across all entry paths without changing breadcrumbs.
  if (document.querySelector('#correction[data-group="events"],#correction[data-group="news"]')) {
    const params=new URLSearchParams(search);
    for(const key of ['design','reportEvent']){
      params.delete(key);
      for(const value of new URLSearchParams(location.search).getAll(key))params.append(key,value);
    }
    search=params.toString();
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('a.language')) {
    const url = new URL(link.href);
    url.search = search;
    url.hash = hash;
    link.href = url.href;
  }
}
