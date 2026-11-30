import {
  fetchKakaoRestaurants,
  findKakaoRestaurant,
  KAKAO_ID_PREFIX,
} from '@/data/kakao-repository';
import {
  fetchListedRestaurants,
  fetchRestaurantsByIds,
  fetchRestaurantsNear,
  searchRestaurantRows,
} from '@/data/restaurant-repository';
import type { Restaurant } from '@/data/types';
import { withinRadius } from '@/logic/geo';

// #48: the app never loads every restaurant at once (there are thousands in Ansan).

// Our own restaurants with these ids, e.g. the user's favourites or bookings.
export function listRestaurantsByIds(ids: string[]): Promise<Restaurant[]> {
  return fetchRestaurantsByIds(ids);
}

// Our own restaurants whose name, food type or a dish matches the word.
export function findRestaurantsMatching(query: string): Promise<Restaurant[]> {
  return searchRestaurantRows(query);
}

// Item 10: restaurants matching any of these words (the search screen's expanded query).
export function findRestaurantsMatchingAny(words: string[]): Promise<Restaurant[]> {
  return searchRestaurantRows(words);
}

// The short list the team added by hand (owner portal: choose your restaurant).
export function listListedRestaurants(): Promise<Restaurant[]> {
  return fetchListedRestaurants();
}

// The map and Home ask for the same area, and the map asks again whenever the
// profile changes (a diet toggle, the language), although only the distance
// changes what is near. Each answer is reused for a minute, and two screens
// asking at the same time share one request.
const NEAR_CACHE_MS = 60_000;
const NEAR_CACHE_MAX = 10;
const nearCache = new Map<string, { at: number; request: Promise<Restaurant[]> }>();

export function listRestaurantsNear(
  lat: number,
  lng: number,
  radius: number
): Promise<Restaurant[]> {
  // 4 decimals is about 10 m, so a tiny GPS wobble still hits the cache
  const key = `${lat.toFixed(4)},${lng.toFixed(4)},${Math.round(radius)}`;
  const now = Date.now();
  const cached = nearCache.get(key);
  if (cached && now - cached.at < NEAR_CACHE_MS) return cached.request;

  const request = loadRestaurantsNear(lat, lng, radius);
  nearCache.set(key, { at: now, request });
  // a failed request is never reused: the next call tries again
  request.catch(() => {
    if (nearCache.get(key)?.request === request) nearCache.delete(key);
  });
  while (nearCache.size > NEAR_CACHE_MAX) {
    nearCache.delete(nearCache.keys().next().value as string);
  }
  return request;
}

// Forget every cached area, e.g. after the team or an owner edits a restaurant.
export function clearRestaurantsNearCache(): void {
  nearCache.clear();
}

// Public data lists some places twice (an old and a new business licence), e.g. 게스트하우스컨벤션.
// Keep one per name + phone (or name + spot when there is no phone); prefer the one with dishes.
export function withoutDuplicates(list: Restaurant[]): Restaurant[] {
  const kept = new Map<string, Restaurant>();
  for (const r of list) {
    const key = `${r.nameKo}|${r.phone || `${r.lat.toFixed(3)},${r.lng.toFixed(3)}`}`;
    const seen = kept.get(key);
    if (!seen || (seen.dishes.length === 0 && r.dishes.length > 0)) kept.set(key, r);
  }
  return [...kept.values()];
}

// #47: our own restaurants plus the places Kakao finds around a point.
// If Kakao fails (no internet, quota), our own restaurants still show.
async function loadRestaurantsNear(
  lat: number,
  lng: number,
  radius: number
): Promise<Restaurant[]> {
  const [own, kakao] = await Promise.all([
    fetchRestaurantsNear(lat, lng, radius),
    fetchKakaoRestaurants(lat, lng, radius).catch((error) => {
      console.warn('Kakao search failed:', error);
      return [] as Restaurant[];
    }),
  ]);

  const extra = kakao.filter((place) => !own.some((r) => samePlace(r, place)));
  // The database already keeps to the radius (032); this keeps the map honest
  // even if a search area ever comes back as a square.
  return withinRadius([...withoutDuplicates(own), ...extra], { lat, lng }, radius);
}

export async function findRestaurant(id: string): Promise<Restaurant | undefined> {
  if (id.startsWith(KAKAO_ID_PREFIX)) return findKakaoRestaurant(id);
  const [restaurant] = await fetchRestaurantsByIds([id]);
  return restaurant;
}

// The same restaurant if Kakao's id matches, or it is within about 30 m
// and the names start the same (e.g. 한솥(한대점) and 한솥도시락 안산한양대점).
function samePlace(own: Restaurant, place: Restaurant): boolean {
  if (own.kakaoPlaceId && own.kakaoPlaceId === place.kakaoPlaceId) return true;
  const close =
    Math.abs(own.lat - place.lat) < 0.0003 && Math.abs(own.lng - place.lng) < 0.0004;
  return close && own.nameKo.slice(0, 2) === place.nameKo.slice(0, 2);
}