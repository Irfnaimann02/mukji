import type { FoodTag, Restaurant } from '@/data/types';
import { likeMatches } from '@/logic/food-tags';
import { isTypicalMenu } from '@/logic/profile-filter';

// How much each part counts (adds up to 1). Recommendations and reviews
// matter most (issue #7), then how close it is, then price.
const RECOMMEND_WEIGHT = 0.35;
const RATING_WEIGHT = 0.30;
const DISTANCE_WEIGHT = 0.20;
const PRICE_WEIGHT = 0.15;

const RECOMMEND_CAP = 50;

export type Ranked = {
  restaurant: Restaurant;
  meters: number;
};

// A number from 0 to 1. Higher means it shows first.
export function suggestionScore(item: Ranked, maxDistanceM: number): number {
  const cheapness = (3 - item.restaurant.priceLevel) / 2; // 1 = cheapest, 0 = priciest
  const nearness = 1 - Math.min(item.meters / maxDistanceM, 1);
  const recommends = Math.min(item.restaurant.recommendCount, RECOMMEND_CAP) / RECOMMEND_CAP;
  const rating = item.restaurant.rating / 5;
  return (
    cheapness * PRICE_WEIGHT +
    nearness * DISTANCE_WEIGHT +
    recommends * RECOMMEND_WEIGHT +
    rating * RATING_WEIGHT
  );
}

// 0 = a real menu (from the owner, a chain or the team), 1 = only a typical (guessed) menu,
// 2 = no menu yet. Places we know the menu of come first, so Home doesn't open on a row of
// cafés that all say "Menu not checked yet".
export function menuTier(restaurant: Restaurant): number {
  if (restaurant.dishes.length === 0) return 2;
  return isTypicalMenu(restaurant) ? 1 : 0;
}

// Best first: places with a known menu first (menuTier).
// #48: places matching more of the user's food-personality picks come first.
// Within the same number of matches, the #7 score decides; if that ties too, the nearer one wins.
export function rankSuggestions<T extends Ranked>(
  items: T[],
  maxDistanceM: number,
  likes: FoodTag[] = [],
): T[] {
  return [...items].sort(
    (a, b) =>
      menuTier(a.restaurant) - menuTier(b.restaurant) ||
      likeMatches(b.restaurant, likes) - likeMatches(a.restaurant, likes) ||
      suggestionScore(b, maxDistanceM) - suggestionScore(a, maxDistanceM) ||
      a.meters - b.meters,
  );
}