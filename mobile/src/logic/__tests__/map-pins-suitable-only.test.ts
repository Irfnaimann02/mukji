import { describe, expect, jest, test } from '@jest/globals';
import { listRestaurantsNear } from '@/logic/restaurant-service';
import type { FoodProfile, Restaurant } from '@/data/types';
import { getMapPins, onlyFitsByDefault, pinsForMapFilter } from '@/logic/map-pins';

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

describe('map pins: fits, unknown, doesn\'t fit (#151)', () => {
  const places = () => [
    base({ id: 'fits', dishes: [{ id: 'rice', nameKo: '밥', nameEn: 'Rice', priceWon: 1000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
    base({ id: 'avoid', dishes: [{ id: 'pork', nameKo: '돼지고기', nameEn: 'Pork', priceWon: 9000, contains: ['pork'], mayContain: [], verifiedCount: 0, lastChecked: null }] }),
    base({ id: 'unknown', source: 'kakao', dishes: [] }),
    base({ id: 'typical', dishes: [{ id: 'coffee', nameKo: '커피', nameEn: 'Coffee', priceWon: 4000, contains: [], mayContain: [], verifiedCount: 0, lastChecked: null, typical: true }] }),
  ];

  test('every place comes back with what we know about it; only real Safe menus count as fitting', async () => {
    mockedList.mockResolvedValue(places());
    const pins = await getMapPins(profile, { lat: 37.3, lng: 126.83 });
    expect(Object.fromEntries(pins.map((pin) => [pin.id, pin.suitability]))).toEqual({
      fits: 'fits',
      avoid: 'doesNotFit',
      unknown: 'unknown',
      typical: 'unknown',
    });
    // places we can't vouch for never look like a suggestion
    expect(pins.filter((pin) => !pin.faded).map((pin) => pin.id)).toEqual(['fits']);
  });

  test('"Only places that fit me" on: only the fitting place (Aqil\'s option B); off: all of them', async () => {
    mockedList.mockResolvedValue(places());
    const pins = await getMapPins(profile, { lat: 37.3, lng: 126.83 });
    expect(pinsForMapFilter(pins, true).map((pin) => pin.id)).toEqual(['fits']);
    expect(pinsForMapFilter(pins, false)).toHaveLength(4);
  });

  test('the switch starts on with a diet or allergy, off for a guest', () => {
    expect(onlyFitsByDefault(profile)).toBe(true);
    expect(onlyFitsByDefault({ ...profile, diets: [] })).toBe(false);
  });
});
