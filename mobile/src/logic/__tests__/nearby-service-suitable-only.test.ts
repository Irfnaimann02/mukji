import { describe, expect, jest, test } from '@jest/globals';
import { listRestaurantsNear } from '@/logic/restaurant-service';
import type { FoodProfile, Restaurant } from '@/data/types';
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

describe('Home nearby suitability (#151)', () => {
  test('places that fit come first, then the ones whose menu we can\'t vouch for; known misfits are left out', async () => {
    const halal: FoodProfile = { ...noRestrictions, diets: ['halal'] };
    mockedList.mockResolvedValue([
      base({ id: 'kakao', source: 'kakao', dishes: [] }),
      base({ id: 'typical', dishes: [{ id: 'tea', nameKo: '차', nameEn: 'Tea', priceWon: 3000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null, typical: true }] }),
      base({ id: 'pork', dishes: [{ id: 'pork', nameKo: '삼겹살', nameEn: 'Pork belly', priceWon: 15000, contains: ['pork'], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
      base({ id: 'real', dishes: [{ id: 'coffee', nameKo: '커피', nameEn: 'Coffee', priceWon: 4000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
    ]);

    const nearby = await nearbyRestaurants(halal, 'cafe', { lat: 37.3, lng: 126.83 });
    const ids = nearby.map((item) => item.restaurant.id);
    expect(ids[0]).toBe('real');
    expect(ids.slice(1).sort()).toEqual(['kakao', 'typical']);
    expect(ids).not.toContain('pork');
  });

  test('a guest still sees places with no menu or a typical menu, after the real ones', async () => {
    mockedList.mockResolvedValue([
      base({ id: 'kakao', source: 'kakao', dishes: [] }),
      base({ id: 'real', dishes: [{ id: 'coffee', nameKo: '커피', nameEn: 'Coffee', priceWon: 4000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
    ]);
    const nearby = await nearbyRestaurants(noRestrictions, 'cafe', { lat: 37.3, lng: 126.83 });
    expect(nearby.map((item) => item.restaurant.id)).toEqual(['real', 'kakao']);
  });
});
