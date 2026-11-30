import type { Dish } from '@/data/types';

// The dish shown as "Featured" on Home: the priciest real dish. #103 typical dishes are
// guesses for the kind of place, so they are never featured (a pasta house would show
// "Black bean noodles", and a vegan user "pork belly").
export function pickFeaturedDish(dishes: Dish[]): Dish | undefined {
  return dishes
    .filter((dish) => !dish.typical)
    .reduce<Dish | undefined>(
      (highest, dish) => (!highest || dish.priceWon > highest.priceWon ? dish : highest),
      undefined,
    );
}
