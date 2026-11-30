import { describe, expect, test } from '@jest/globals';

import type { Dish, FoodProfile, Restaurant } from '@/data/types';
import { pickFeaturedDish } from '@/logic/featured-dish';
import { hasFoodProfile } from '@/logic/profile-filter';
import { menuTier, rankSuggestions } from '@/logic/suggestion-ranker';

// Pre-demo fixes: things a first-time user would notice on Home and the map.

function dish(nameEn: string, priceWon: number, extra: Partial<Dish> = {}): Dish {
  return {
    id: nameEn,
    nameKo: nameEn,
    nameEn,
    priceWon,
    contains: [],
    mayContain: [],
    verifiedCount: 0,
    lastChecked: null,
    ...extra,
  };
}

function restaurant(id: string, dishes: Dish[], extra: Partial<Restaurant> = {}): Restaurant {
  return {
    id,
    nameKo: id,
    nameEn: id,
    foodType: 'korean',
    lat: 37.3,
    lng: 126.83,
    address: '',
    phone: '',
    priceLevel: 1,
    halalCertified: false,
    origin: [],
    recommendCount: 0,
    rating: 0,
    sources: [],
    dishes,
    ...extra,
  };
}

function profile(diets: FoodProfile['diets'], allergens: FoodProfile['allergens'] = []): FoodProfile {
  return { diets, allergens, maxDistanceM: 1500, language: 'en' };
}

describe('"X safe for you" needs a food profile', () => {
  test('a guest who has not said what they avoid has no profile, so no count is shown', () => {
    expect(hasFoodProfile(profile([]))).toBe(false);
  });

  test('a diet or an allergy is enough', () => {
    expect(hasFoodProfile(profile(['halal']))).toBe(true);
    expect(hasFoodProfile(profile([], ['peanut']))).toBe(true);
  });
});

describe('Featured dish', () => {
  test('a guessed (typical) dish is never featured, even if it is the priciest', () => {
    const dishes = [dish('Carbonara', 12000), dish('Black bean noodles', 15000, { typical: true })];
    expect(pickFeaturedDish(dishes)?.nameEn).toBe('Carbonara');
  });

  test('a place with only a typical menu has no featured dish', () => {
    expect(pickFeaturedDish([dish('Pork belly', 16000, { typical: true })])).toBeUndefined();
  });

  test('otherwise the priciest real dish is featured', () => {
    expect(pickFeaturedDish([dish('Rice', 2000), dish('Steak', 30000), dish('Soup', 8000)])?.nameEn).toBe('Steak');
  });
});

describe('Home shows places with a known menu first', () => {
  const real = restaurant('real', [dish('Bibimbap', 9000)]);
  const typical = restaurant('typical', [dish('Americano', 4000, { typical: true })]);
  const none = restaurant('none', []);

  test('real menu, then typical menu, then no menu', () => {
    expect([menuTier(real), menuTier(typical), menuTier(none)]).toEqual([0, 1, 2]);
  });

  test('a nearer café with no menu does not push a real menu down', () => {
    const ranked = rankSuggestions(
      [
        { restaurant: none, meters: 50 },
        { restaurant: typical, meters: 100 },
        { restaurant: real, meters: 900 },
      ],
      1500,
    );
    expect(ranked.map((item) => item.restaurant.id)).toEqual(['real', 'typical', 'none']);
  });
});
