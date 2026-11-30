import { describe, expect, test } from '@jest/globals';

import { translations, type TranslationKey } from '@/i18n/translations';
import { ingredientList } from '@/logic/ingredient-labels';

const tKo = (key: TranslationKey) => translations.ko[key];
const tEn = (key: TranslationKey) => translations.en[key];

describe('ingredientList', () => {
  test('shows ingredient tags in Korean when the app is in Korean', () => {
    expect(ingredientList(['lamb', 'wheat', 'dairy'], tKo)).toBe('양고기, 밀, 유제품');
  });

  test('shows them capitalised in English', () => {
    expect(ingredientList(['pork', 'soy'], tEn)).toBe('Pork, Soy');
  });

  test('keeps an unknown tag as it is and returns an empty string for no tags', () => {
    expect(ingredientList(['mystery'], tKo)).toBe('mystery');
    expect(ingredientList([], tKo)).toBe('');
  });
});
