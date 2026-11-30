import type { FoodProfile, FoodType, Restaurant } from '@/data/types';
import { distanceInMeters, type Point } from '@/logic/geo';
import { restaurantFits } from '@/logic/profile-filter';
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
  // Match the map: a place needs at least one available, real menu item marked Safe.
  // Kakao places and generated typical-only menus are unknown, not suitable.
  const fitting = all
    .map((restaurant) => ({ restaurant, meters: distanceInMeters(from, restaurant) }))
    .filter(
      ({ restaurant, meters }) =>
        meters <= profile.maxDistanceM &&
        restaurantFits(restaurant, profile) &&
        (foodType === null || restaurant.foodType === foodType),
    );
  return rankSuggestions(fitting, profile.maxDistanceM, profile.likes ?? []);
}