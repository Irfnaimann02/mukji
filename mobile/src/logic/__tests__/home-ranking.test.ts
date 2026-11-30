import { describe, expect, jest, test } from '@jest/globals';

import type { Restaurant } from '@/data/types';
import { withoutDuplicates } from '@/logic/restaurant-service';

// withoutDuplicates is pure; keep the database and Kakao code (and phone storage) out of this test.
jest.mock('@/data/kakao-repository', () => ({ KAKAO_ID_PREFIX: 'kakao:' }));
jest.mock('@/data/restaurant-repository', () => ({}));

const place = (id: string, nameKo: string, phone: string, dishes = 0): Restaurant =>
  ({ id, nameKo, nameEn: nameKo, phone, lat: 37.296, lng: 126.834, dishes: Array(dishes).fill({}) } as unknown as Restaurant);

describe('Home list', () => {
  test('the same place listed twice (old + new licence) shows once, keeping the one with dishes', () => {
    const list = withoutDuplicates([
      place('old', '게스트하우스컨벤션', '031-436-8016'),
      place('new', '게스트하우스컨벤션', '031-436-8016', 3),
      place('other', '행복한짬뽕', '031-000-0000'),
    ]);
    expect(list.map((r) => r.id)).toEqual(['new', 'other']);
  });
});