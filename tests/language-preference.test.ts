import { describe, expect, it } from 'vitest';
import { matchLanguage } from '../site/src/lib/language-preference';

describe('entry language', () => {
  it('uses the first supported browser language in preference order', () => {
    expect(matchLanguage(['ja', 'zh-TW', 'en'])).toBe('ja');
    expect(matchLanguage(['fr', 'JA-jp', 'en'])).toBe('ja');
    expect(matchLanguage(['en', 'ja'])).toBe('en');
    expect(matchLanguage(['ja_', 'zh-TW', 'ja'])).toBe('zh-tw');
    expect(matchLanguage(['fr', 'en-GB', 'zh-CN'])).toBe('en');
    for (const tag of ['zh', 'ZH-hans', 'zh-CN', 'zh-SG', 'zh-MY', 'zh-Hans-HK', 'zh-Hans-TW']) {
      expect(matchLanguage([tag])).toBe('zh');
    }
  });

  it('respects the script before the region, including mixed casing', () => {
    for (const tag of ['zh-Hant', 'ZH-Hant-HK', 'zh-Hant-CN', 'zh-Hant-SG', 'zh-TW', 'zh-hk', 'ZH-MO']) {
      expect(matchLanguage([tag, 'zh', 'en']), tag).toBe('zh-tw');
    }
    expect(matchLanguage(['zh-Hans-MO', 'zh-Hant'])).toBe('zh');
    expect(matchLanguage(['zh_', 'fr', 'en-US', 'zh-TW'])).toBe('en');
  });

  it('ignores malformed or unrelated tags and defaults to English', () => {
    expect(matchLanguage(['english', 'en-', 'zh-Hans'])).toBe('zh');
    expect(matchLanguage(['zhang', 'zh_', 'fr', 'de'])).toBe('en');
    expect(matchLanguage(['fr', 'de'], 'zh')).toBe('en');
    expect(matchLanguage([])).toBe('en');
  });

  it('uses the single language only if the list is unavailable or empty', () => {
    expect(matchLanguage(undefined, 'zh-Hant')).toBe('zh-tw');
    expect(matchLanguage([], 'zh-CN')).toBe('zh');
    expect(matchLanguage(['en'], 'zh-TW')).toBe('en');
  });
});
