import type { Ingredient } from '@/data/types';
import type { TranslationKey } from '@/i18n/translations';

// Translation key for each ingredient tag, so "lamb" shows as 양고기 in Korean.
export const INGREDIENT_LABEL: Record<Ingredient, TranslationKey> = {
  pork: 'avoidPork',
  alcohol: 'avoidAlcohol',
  beef: 'avoidBeef',
  chicken: 'avoidChicken',
  lamb: 'avoidLamb',
  seafood: 'seafood',
  egg: 'egg',
  dairy: 'dairy',
  peanut: 'peanut',
  wheat: 'wheat',
  soy: 'soy',
};

// "lamb, wheat" -> "Lamb, Wheat" / "양고기, 밀". A tag we don't know is shown as it is.
export function ingredientList(tags: readonly string[], t: (key: TranslationKey) => string): string {
  return tags
    .map((tag) => (tag in INGREDIENT_LABEL ? t(INGREDIENT_LABEL[tag as Ingredient]) : tag))
    .join(', ');
}
