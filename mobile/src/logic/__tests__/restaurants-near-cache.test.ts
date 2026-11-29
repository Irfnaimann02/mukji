import { beforeEach, describe, expect, jest, test } from '@jest/globals';

import {
  clearRestaurantsNearCache,
  listRestaurantsNear,
} from '@/logic/restaurant-service'; // the mocks below are hoisted above this

// The map refetched every nearby restaurant on each profile change (diet toggle,
// language), and Home fetched the same area again. Answers are now reused briefly.

const mockFetchNear = jest.fn(async () => [] as any[]);

jest.mock('@/data/restaurant-repository', () => ({
  fetchRestaurantsNear: (...args: unknown[]) => mockFetchNear(...(args as [])),
  fetchRestaurantsByIds: async () => [],
  fetchListedRestaurants: async () => [],
  searchRestaurantRows: async () => [],
}));
jest.mock('@/data/kakao-repository', () => ({
  KAKAO_ID_PREFIX: 'kakao-',
  fetchKakaoRestaurants: async () => [],
  findKakaoRestaurant: () => undefined,
}));

describe('nearby restaurants cache', () => {
  beforeEach(() => {
    clearRestaurantsNearCache();
    mockFetchNear.mockClear();
    mockFetchNear.mockImplementation(async () => []);
  });

  test('the same area asked twice (map + Home, or a diet toggle) loads once', async () => {
    await Promise.all([
      listRestaurantsNear(37.2967, 126.836, 1000),
      listRestaurantsNear(37.2967, 126.836, 1000),
    ]);
    await listRestaurantsNear(37.29671, 126.83601, 1000); // a few metres of GPS wobble
    expect(mockFetchNear).toHaveBeenCalledTimes(1);
  });

  test('a different area or distance loads again', async () => {
    await listRestaurantsNear(37.2967, 126.836, 1000);
    await listRestaurantsNear(37.2967, 126.836, 2000);
    await listRestaurantsNear(37.31, 126.836, 1000);
    expect(mockFetchNear).toHaveBeenCalledTimes(3);
  });

  test('a failed load is not reused', async () => {
    mockFetchNear.mockImplementationOnce(async () => {
      throw new Error('offline');
    });
    await expect(listRestaurantsNear(37.2967, 126.836, 1000)).rejects.toThrow('offline');
    await listRestaurantsNear(37.2967, 126.836, 1000);
    expect(mockFetchNear).toHaveBeenCalledTimes(2);
  });

  test('answers expire after a minute', async () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    await listRestaurantsNear(37.2967, 126.836, 1000);
    now.mockReturnValue(1_000_000 + 61_000);
    await listRestaurantsNear(37.2967, 126.836, 1000);
    expect(mockFetchNear).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });
});
