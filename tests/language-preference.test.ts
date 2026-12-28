import { describe, expect, it } from 'vitest';
import { matchLanguage } from '../site/src/lib/language-preference';

describe('entry language', () => {
  it('uses the first supported browser language in preference order', () => {
    expect(matchLanguage(['ja', 'zh-TW', 'en'])).toBe('zh');
    expect(matchLanguage(['fr', 'en-GB', 'zh-CN'])).toBe('en');
    for (const tag of ['zh', 'ZH-hans', 'zh-Hant-HK', 'zh-CN', 'zh-SG']) {
      expect(matchLanguage([tag])).toBe('zh');
    }
  });

  it('ignores malformed or unrelated tags and defaults to English', () => {
    expect(matchLanguage(['english', 'en-', 'zh-Hans'])).toBe('zh');
    expect(matchLanguage(['zhang', 'zh_', 'fr', 'de'])).toBe('en');
    expect(matchLanguage(['fr', 'de'], 'zh')).toBe('en');
    expect(matchLanguage([])).toBe('en');
  });

  it('uses the single language only if the list is unavailable or empty', () => {
    expect(matchLanguage(undefined, 'zh-Hant')).toBe('zh');
    expect(matchLanguage([], 'zh-CN')).toBe('zh');
    expect(matchLanguage(['en'], 'zh-TW')).toBe('en');
  });
});
