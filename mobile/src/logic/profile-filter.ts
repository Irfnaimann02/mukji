import type { Diet, Dish, DishStatus, FoodProfile, Ingredient, Restaurant } from '@/data/types';

export const BLOCKED_BY_DIET: Record<Diet, Ingredient[]> = {
  halal: ['pork', 'alcohol'],
  no_pork: ['pork'],
  vegan: ['pork', 'beef', 'chicken', 'lamb', 'seafood', 'egg', 'dairy'],
  vegetarian: ['pork', 'beef', 'chicken', 'lamb', 'seafood'], // egg and dairy are fine
  pescatarian: ['pork', 'beef', 'chicken', 'lamb'], // seafood is fine
  no_beef: ['beef'], // e.g. Hindu
};

export const HALAL_MEAT: Ingredient[] = ['beef', 'chicken', 'lamb'];

export function blockedIngredients(profile: FoodProfile): Set<Ingredient> {
  const blocked = new Set<Ingredient>(profile.allergens);
  for (const diet of profile.diets) BLOCKED_BY_DIET[diet].forEach((i) => blocked.add(i));
  return blocked;
}

export function dishStatus(dish: Dish, restaurant: Restaurant, profile: FoodProfile): DishStatus {
  const blocked = blockedIngredients(profile);

  // Known blocked ingredients must remain Avoid, even while other information is unverified.
  if (dish.contains.some((i) => blocked.has(i))) return 'avoid';

  // Other owner-submitted ingredient claims remain Ask first until team review.
  if (dish.ingredientsVerified === false) return 'ask_first';
  if (dish.mayContain.some((i) => blocked.has(i))) return 'ask_first';
  // Meat that is fine for halal only when slaughtered the halal way.
  const hasMeat = [...dish.contains, ...dish.mayContain].some((i) => HALAL_MEAT.includes(i));
  if (profile.diets.includes('halal') && hasMeat && !restaurant.halalCertified) return 'ask_first';
  // #103: a typical menu is generated, not this restaurant's menu, so for anyone with a
  // diet or allergy it is never Safe. (With none, there is nothing to avoid.)
  if (dish.typical && (blocked.size > 0 || profile.diets.length > 0)) return 'ask_first';
  return 'safe';
}

// #103: true when everything shown comes from a generated typical menu.
export function isTypicalMenu(restaurant: Restaurant): boolean {
  return restaurant.dishes.length > 0 && restaurant.dishes.every((dish) => dish.typical === true);
}

export function restaurantFits(restaurant: Restaurant, profile: FoodProfile): boolean {
  // A generated typical menu is not evidence of what this restaurant actually serves.
  // Only an available, real menu item marked Safe can make a restaurant suitable.
  return restaurant.dishes.some(
    (dish) =>
      dish.isAvailable !== false &&
      dish.typical !== true &&
      dishStatus(dish, restaurant, profile) === 'safe',
  );
}

// What we can honestly say about a place for this person (#151):
// 'fits'       a real menu item, available, marked Safe for them
// 'doesNotFit' a real menu, but every available real dish is Avoid for them
// 'unknown'    no menu, a Kakao place, only a generated typical menu, or only "Ask first"
// Unknown places stay visible but are never shown as suitable; "doesn't fit" is only said
// when we actually know the menu.
export type Suitability = 'fits' | 'unknown' | 'doesNotFit';

export function restaurantSuitability(restaurant: Restaurant, profile: FoodProfile): Suitability {
  if (restaurantFits(restaurant, profile)) return 'fits';
  const realDishes = restaurant.dishes.filter((dish) => dish.isAvailable !== false && dish.typical !== true);
  if (restaurant.source === 'kakao' || realDishes.length === 0) return 'unknown';
  return realDishes.every((dish) => dishStatus(dish, restaurant, profile) === 'avoid') ? 'doesNotFit' : 'unknown';
}

// True once the user has said what they avoid. Without that, every dish is "safe",
// which says nothing, so the safe-dish count is not shown.
export function hasFoodProfile(profile: FoodProfile): boolean {
  return profile.diets.length > 0 || profile.allergens.length > 0;
}

// "Fits you": how many dishes here are Safe / Ask first for THIS person.
// Works for any diet or allergy, not only halal.
// null = no real menu yet (none, or only a typical one), so we can't say.
export type FitsYou = { safe: number; askFirst: number };

// A dish someone orders as food: not alcohol and not a small add-on or side under ₩3,000
// (rice, 사리, sauces). Before, a vegetarian saw "15 safe for you" at a dakgalbi place and
// it was add-ons, rice and makgeolli. Price 0 = no price on the source (some chain sites),
// so it still counts.
export function countsAsDish(dish: Dish): boolean {
  return !dish.contains.includes('alcohol') && (dish.priceWon === 0 || dish.priceWon >= 3000);
}

export function fitsYou(restaurant: Restaurant, profile: FoodProfile): FitsYou | null {
  if (restaurant.dishes.length === 0 || isTypicalMenu(restaurant)) return null;
  const statuses = restaurant.dishes
    .filter((d) => d.isAvailable !== false && d.typical !== true && countsAsDish(d))
    .map((d) => dishStatus(d, restaurant, profile));
  if (statuses.length === 0) return null;
  return {
    safe: statuses.filter((s) => s === 'safe').length,
    askFirst: statuses.filter((s) => s === 'ask_first').length,
  };
}

// ---------- #14 Allergy filter ----------

// The user's allergens that are tagged on this dish, in `contains` or `mayContain`.
// Example: allergens [peanut, egg], 팟타이꿍 contains [seafood, egg], may contain [peanut, soy]
//   -> [egg, peanut]
export function allergensIn(dish: Dish, profile: FoodProfile): Ingredient[] {
  const allergens = profile.allergens as Ingredient[];
  const tagged = [...dish.contains, ...dish.mayContain];
  return allergens.filter((a) => tagged.includes(a));
}

export type MenuSplit = {
  shown: Dish[];
  hidden: Dish[];
  hiddenBecause: Ingredient[]; // which allergens caused the hiding, e.g. ['peanut']
};

// Every dish tagged with one of the user's allergens is hidden, even "may contain".
// The page has a "Show" link to bring them back (marked Avoid / Ask first).
export function splitMenu(restaurant: Restaurant, profile: FoodProfile): MenuSplit {
  const shown: Dish[] = [];
  const hidden: Dish[] = [];
  const because = new Set<Ingredient>();
  for (const dish of restaurant.dishes) {
    const found = allergensIn(dish, profile);
    if (found.length > 0) {
      hidden.push(dish);
      found.forEach((i) => because.add(i));
    } else {
      shown.push(dish);
    }
  }
  return { shown, hidden, hiddenBecause: [...because] };
}

// Fade the restaurant when the user has allergies and every dish gets hidden.
// No menu yet: we can't tell, so it is not faded (the page says "ask staff").
export function fadedForAllergies(restaurant: Restaurant, profile: FoodProfile): boolean {
  if (profile.allergens.length === 0) return false;
  const availableDishes = restaurant.dishes.filter((dish) => dish.isAvailable !== false);
  if (availableDishes.length === 0) return false;
  return splitMenu({ ...restaurant, dishes: availableDishes }, profile).shown.length === 0;
}

// ---------- #4 Map fade for diets ----------

export type FadeReason = 'allergy' | 'diet' | 'typical';

// Why a restaurant is faded on the map, or null when it is not.
// 'allergy': every dish is tagged with one of the user's allergens (#14, fadedForAllergies).
// 'diet': no dish here is Safe for the profile, e.g. halal at a place where every dish has
//   pork or meat that may not be halal. Same rule as Home ("Near you") and Search (restaurantFits),
//   so the map no longer shows a place as normal that the rest of the app says doesn't fit.
// 'typical' (#103): only a generated typical menu, which is never Safe for anyone with a diet or
//   allergy, so it is faded for allergy-only profiles too (Home already hides these places).
// No menu yet: we can't tell, so it is not faded (the page says "ask staff").
export function fadeReason(restaurant: Restaurant, profile: FoodProfile): FadeReason | null {
  const availableDishes = restaurant.dishes.filter(
    (dish) => dish.isAvailable !== false
  );

  if (availableDishes.length === 0) return null;

  const activeRestaurant = { ...restaurant, dishes: availableDishes };

  if (fadedForAllergies(activeRestaurant, profile)) return 'allergy';

  const restricted = profile.diets.length > 0 || profile.allergens.length > 0;

  if (restricted && isTypicalMenu(activeRestaurant)) return 'typical';

  if (
    profile.diets.length > 0 &&
    !restaurantFits(activeRestaurant, profile)
  ) {
    return 'diet';
  }
  return null;
}
