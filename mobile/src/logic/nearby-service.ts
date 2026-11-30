import type { FoodProfile, FoodType, Restaurant } from '@/data/types';
import { distanceInMeters, type Point } from '@/logic/geo';
import { restaurantSuitability } from '@/logic/profile-filter';
import { listRestaurantsNear } from '@/logic/restaurant-service';
import { rankSuggestions } from '@/logic/suggestion-ranker';

// Kept here too so screens can keep importing them from nearby-service.
export { distanceInMeters, type Point };

// Middle of campus. Used when we don't have the user's location.
export const ERICA_CENTRE: Point = { lat: 37.2967, lng: 126.836 };

const WALK_METERS_PER_MINUTE = 80;

export type NearbyRestaurant = {
  restaurant: Restaurant;
  meters: number;
};

export function walkMinutes(meters: number): number {
  return Math.max(1, Math.round(meters / WALK_METERS_PER_MINUTE));
}

// Restaurants within the profile's distance that fit the profile,
// optionally only one food type, best suggestion first.
export async function nearbyRestaurants(
  profile: FoodProfile,
  foodType: FoodType | null,
  from: Point = ERICA_CENTRE,
): Promise<NearbyRestaurant[]> {
  const all = await listRestaurantsNear(from.lat, from.lng, profile.maxDistanceM);
  // #151: places that fit come first; places whose menu we can't vouch for (Kakao,
  // no menu, only a typical menu) come after them, never mixed in as suitable.
  // Places whose real menu has nothing for this person are left out.
  const inReach = all
    .map((restaurant) => ({ restaurant, meters: distanceInMeters(from, restaurant), suitability: restaurantSuitability(restaurant, profile) }))
    .filter(
      ({ restaurant, meters, suitability }) =>
        meters <= profile.maxDistanceM &&
        suitability !== 'doesNotFit' &&
        (foodType === null || restaurant.foodType === foodType),
    );
  const likes = profile.likes ?? [];
  const strip = ({ restaurant, meters }: (typeof inReach)[number]): NearbyRestaurant => ({ restaurant, meters });
  return [
    ...rankSuggestions(inReach.filter((item) => item.suitability === 'fits'), profile.maxDistanceM, likes).map(strip),
    ...rankSuggestions(inReach.filter((item) => item.suitability === 'unknown'), profile.maxDistanceM, likes).map(strip),
  ];
}