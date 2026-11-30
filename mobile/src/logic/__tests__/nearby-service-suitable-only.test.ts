import { describe, expect, jest, test } from '@jest/globals';
import type { FoodProfile, Restaurant } from '@/data/types';
import { listRestaurantsNear } from '@/logic/restaurant-service';
import { nearbyRestaurants } from '@/logic/nearby-service';

jest.mock('@/logic/restaurant-service', () => ({ listRestaurantsNear: jest.fn() }));

const mockedList = jest.mocked(listRestaurantsNear);

const base = (overrides: Partial<Restaurant>): Restaurant => ({
  id: 'restaurant', nameKo: '식당', nameEn: 'Restaurant', foodType: 'cafe',
  lat: 37.3, lng: 126.83, address: '', phone: '', priceLevel: 1,
  halalCertified: false, origin: [], recommendCount: 0, rating: 0, sources: [], dishes: [],
  ...overrides,
});

const noRestrictions: FoodProfile = { diets: [], allergens: [], maxDistanceM: 1500, language: 'en' };

describe('Home nearby suitability', () => {
  test('includes restaurants with and without menus when no safety filters are active', async () => {
    mockedList.mockResolvedValue([
      base({ id: 'real', dishes: [{ id: 'coffee', nameKo: '커피', nameEn: 'Coffee', priceWon: 4000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
      base({ id: 'kakao', source: 'kakao', dishes: [] }),
      base({ id: 'typical', dishes: [{ id: 'tea', nameKo: '차', nameEn: 'Tea', priceWon: 3000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null, typical: true }] }),
    ]);

    const nearby = await nearbyRestaurants(noRestrictions, 'cafe', { lat: 37.3, lng: 126.83 });
    expect(nearby.map((item) => item.restaurant.id)).toEqual(['real', 'kakao', 'typical']);
  });
});
