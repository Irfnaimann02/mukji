// What the owner sees about the Mukji team's check of a dish's ingredients.
// Ingredients an owner sends stay Ask first for customers until the team checks them
// (SQL 041). Before, the owner menu only knew "reviewed or not", so a rejected change
// looked the same as one still waiting, and the team's reason was never shown.

export type IngredientReviewRow = {
  dishId: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string | null;
  createdAt: string;
};

export type IngredientReviewState =
  | { kind: 'checked' } // the team has checked the current ingredients
  | { kind: 'waiting' } // sent, the team has not looked yet
  | { kind: 'notAccepted'; reason: string | null }; // the team said no: fix and send again

// The newest request per dish. Rows can come in any order.
export function latestReviewByDish(rows: IngredientReviewRow[]): Map<string, IngredientReviewRow> {
  const latest = new Map<string, IngredientReviewRow>();
  for (const row of rows) {
    const current = latest.get(row.dishId);
    if (!current || row.createdAt > current.createdAt) latest.set(row.dishId, row);
  }
  return latest;
}

// `verified` is the dish's ingredients_verified. The newest request decides when there is one:
// a rejection stays visible until the owner sends a new change (which is then "waiting").
export function ingredientReviewState(
  verified: boolean,
  latest: IngredientReviewRow | undefined,
): IngredientReviewState {
  if (latest?.status === 'pending') return { kind: 'waiting' };
  if (latest?.status === 'rejected') {
    const reason = latest.reviewNote?.trim();
    return { kind: 'notAccepted', reason: reason ? reason : null };
  }
  return verified ? { kind: 'checked' } : { kind: 'waiting' };
}

// For the owner's Home: how many dishes need the owner to do something.
export function dishesNeedingAttention(rows: IngredientReviewRow[]): number {
  let count = 0;
  for (const row of latestReviewByDish(rows).values()) {
    if (row.status === 'rejected') count += 1;
  }
  return count;
}
