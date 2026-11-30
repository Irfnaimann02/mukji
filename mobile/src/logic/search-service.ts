import {
  clearRecentSearches,
  loadRecentSearches,
  saveRecentSearch,
} from '@/data/search-history-store';
import type { Diet, FoodProfile, Restaurant } from '@/data/types';
import { restaurantFits } from '@/logic/profile-filter';
import { findRestaurantsMatchingAny } from '@/logic/restaurant-service';
import { databaseTerms, matchScore, searchTermGroups } from '@/logic/search-terms';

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
};

// Searches for the user's diets come first.
export function popularSearches(profile: FoodProfile): string[] {
  const forDiets = profile.diets.flatMap((diet) => POPULAR_FOR_DIET[diet]);
  return [...new Set([...forDiets, ...POPULAR_FOR_EVERYONE])].slice(0, MAX_POPULAR);
}

function searchableText(restaurant: Restaurant): string {
  return [
    restaurant.nameKo,
    restaurant.nameEn,
    restaurant.foodType,
    ...restaurant.dishes.flatMap((dish) => [dish.nameKo, dish.nameEn]),
  ].join(' ');
}

// Matches restaurant names, dish names and food type, in Korean or English. English words
// also find Korean names ("pizza" -> 피자), near-miss spellings are fixed ("chiken"), and
// each word of a longer query counts on its own ("halal kebab"). Places matching more of
// the words come first, then places that fit the profile; the rest are still shown, marked.
export async function searchRestaurants(
  query: string,
  profile: FoodProfile,
): Promise<SearchResult[]> {
  const groups = searchTermGroups(query);
  if (groups.length === 0) return [];

  const found = await findRestaurantsMatchingAny(databaseTerms(groups));
  return found
    .map((restaurant) => ({
      restaurant,
      fits: restaurantFits(restaurant, profile),
      score: matchScore(searchableText(restaurant), groups),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || Number(b.fits) - Number(a.fits))
    .map(({ restaurant, fits }) => ({ restaurant, fits }));
}

export const recentSearches = loadRecentSearches;
export const rememberSearch = saveRecentSearch;
export const forgetSearches = clearRecentSearches;