import { describe, expect, jest, test } from '@jest/globals';
import type { FoodProfile, Restaurant } from '@/data/types';
import { listRestaurantsNear } from '@/logic/restaurant-service';
import { getMapPins } from '@/logic/map-pins';

jest.mock('@/logic/restaurant-service', () => ({ listRestaurantsNear: jest.fn() }));

const mockedList = jest.mocked(listRestaurantsNear);

const base = (overrides: Partial<Restaurant>): Restaurant => ({
  id: 'restaurant',
  nameKo: '식당',
  nameEn: 'Restaurant',
  foodType: 'cafe',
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
  dishes: [],
  ...overrides,
});

const profile: FoodProfile = {
  diets: ['halal'],
  allergens: [],
  maxDistanceM: 1500,
  language: 'en',
};

describe('map pins show only suitable restaurants', () => {
  test('keeps a real menu with a Safe dish and hides unsuitable, unknown, and typical-only places', async () => {
    mockedList.mockResolvedValue([
      base({ id: 'fits', dishes: [{ id: 'rice', nameKo: '밥', nameEn: 'Rice', priceWon: 1000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
      base({ id: 'avoid', dishes: [{ id: 'pork', nameKo: '돼지고기', nameEn: 'Pork', priceWon: 9000, contains: ['pork'], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
      base({ id: 'unknown', source: 'kakao', dishes: [] }),
      base({ id: 'typical', dishes: [{ id: 'coffee', nameKo: '커피', nameEn: 'Coffee', priceWon: 4000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null, typical: true }] }),
    ]);

    const pins = await getMapPins(profile, { lat: 37.3, lng: 126.83 });
    expect(pins.map((pin) => pin.id)).toEqual(['fits']);
  });
});


describe('map pins with no active safety filters', () => {
  test('shows all nearby restaurants when no diet or allergy is selected', async () => {
    mockedList.mockResolvedValue([
      base({ id: 'real-menu', dishes: [{ id: 'coffee', nameKo: '커피', nameEn: 'Coffee', priceWon: 4000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
      base({ id: 'no-menu', dishes: [] }),
      base({ id: 'kakao', source: 'kakao', dishes: [] }),
    ]);

    const noRestrictions: FoodProfile = { diets: [], allergens: [], maxDistanceM: 1500, language: 'en' };
    const pins = await getMapPins(noRestrictions, { lat: 37.3, lng: 126.83 });
    expect(pins.map((pin) => pin.id)).toEqual(['real-menu', 'no-menu', 'kakao']);
  });
});
