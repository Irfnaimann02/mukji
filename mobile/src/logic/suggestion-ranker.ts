import type { FoodTag, Restaurant } from '@/data/types';
import { likeMatches } from '@/logic/food-tags';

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

// A real (not typical) menu: these come first, so Home never opens on a wall of "Menu not checked yet".
function hasRealMenu(restaurant: Restaurant): number {
  return restaurant.dishes.some((dish) => !dish.typical) ? 1 : 0;
}

// Best first.
// #48: places matching more of the user's food-personality picks come first.
// Within the same number of matches, the #7 score decides; if that ties too, the nearer one wins.
export function rankSuggestions<T extends Ranked>(
  items: T[],
  maxDistanceM: number,
  likes: FoodTag[] = [],
): T[] {
  return [...items].sort(
    (a, b) =>
      likeMatches(b.restaurant, likes) - likeMatches(a.restaurant, likes) ||
      hasRealMenu(b.restaurant) - hasRealMenu(a.restaurant) ||
      suggestionScore(b, maxDistanceM) - suggestionScore(a, maxDistanceM) ||
      a.meters - b.meters,
  );
}