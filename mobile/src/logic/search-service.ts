import {
  clearRecentSearches,
  loadRecentSearches,
  saveRecentSearch,
} from '@/data/search-history-store';
import type { Diet, FoodProfile, Restaurant } from '@/data/types';
import { restaurantSuitability, type Suitability } from '@/logic/profile-filter';
import { findRestaurantsMatching } from '@/logic/restaurant-service';

// Picked by the team for around ERICA until we have real search counts.
const POPULAR_FOR_EVERYONE = ['Kimbap', 'Chicken', 'Ramyeon', 'Cafe'];
const POPULAR_FOR_DIET: Record<Diet, string[]> = {
  halal: ['Halal', 'Kebab'],
  vegan: ['Vegetable', 'Salad'],
  no_pork: ['Chicken', 'Beef'],
  vegetarian: ['Vegetable', 'Bibimbap'],
  pescatarian: ['Fish', 'Seafood'],
  no_beef: ['Chicken', 'Kebab'],
};
const MAX_POPULAR = 6;

export type SearchResult = {
  restaurant: Restaurant;
  fits: boolean;
  suitability: Suitability; // #151: 'unknown' = menu not checked yet, never "doesn't fit"
};

const SUITABILITY_ORDER: Record<Suitability, number> = { fits: 0, unknown: 1, doesNotFit: 2 };

// Searches for the user's diets come first.
export function popularSearches(profile: FoodProfile): string[] {
  const forDiets = profile.diets.flatMap((diet) => POPULAR_FOR_DIET[diet]);
  return [...new Set([...forDiets, ...POPULAR_FOR_EVERYONE])].slice(0, MAX_POPULAR);
}

function matches(restaurant: Restaurant, query: string): boolean {
  const text = [
    restaurant.nameKo,
    restaurant.nameEn,
    restaurant.foodType,
    ...restaurant.dishes.flatMap((dish) => [dish.nameKo, dish.nameEn]),
  ]
    .join(' ')
    .toLowerCase();
  return text.includes(query);
}

// Matches restaurant names, dish names and food type, in Korean or English.
// Places that fit the profile come first; the rest are still shown, marked.
export async function searchRestaurants(
  query: string,
  profile: FoodProfile,
): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  // The database finds candidates; matches() keeps the exact same rule as before.
  const found = await findRestaurantsMatching(q);
  return found
    .filter((restaurant) => matches(restaurant, q))
    .map((restaurant) => {
      const suitability = restaurantSuitability(restaurant, profile);
      return { restaurant, fits: suitability === 'fits', suitability };
    })
    // fits first, then menu not checked yet, then doesn't fit
    .sort((a, b) => SUITABILITY_ORDER[a.suitability] - SUITABILITY_ORDER[b.suitability]);
}

export const recentSearches = loadRecentSearches;
export const rememberSearch = saveRecentSearch;
export const forgetSearches = clearRecentSearches;