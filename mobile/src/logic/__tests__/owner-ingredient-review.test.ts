import { describe, expect, test } from '@jest/globals';

import {
  dishesNeedingAttention,
  ingredientReviewState,
  latestReviewByDish,
  type IngredientReviewRow,
} from '@/logic/owner-ingredient-review';

function row(dishId: string, status: IngredientReviewRow['status'], createdAt: string, reviewNote: string | null = null): IngredientReviewRow {
  return { dishId, status, createdAt, reviewNote };
}

describe('what the owner sees about the team check of a dish', () => {
  test('a rejected change shows as not accepted with the team reason (before: looked like "waiting" forever)', () => {
    const rejected = row('bakso', 'rejected', '2026-11-30T09:00:00Z', 'Bakso broth usually has beef, please check');
    expect(ingredientReviewState(false, rejected)).toEqual({
      kind: 'notAccepted',
      reason: 'Bakso broth usually has beef, please check',
    });
  });

  test('a rejection with no reason still shows as not accepted', () => {
    expect(ingredientReviewState(false, row('a', 'rejected', '2026-11-30T09:00:00Z', '  '))).toEqual({
      kind: 'notAccepted',
      reason: null,
    });
  });

  test('a rejected change on an already checked dish is still shown, so the owner knows', () => {
    expect(ingredientReviewState(true, row('a', 'rejected', '2026-11-30T09:00:00Z', 'no'))).toEqual({ kind: 'notAccepted', reason: 'no' });
  });

  test('sent and not looked at yet: waiting', () => {
    expect(ingredientReviewState(false, row('a', 'pending', '2026-11-30T09:00:00Z'))).toEqual({ kind: 'waiting' });
    expect(ingredientReviewState(true, row('a', 'pending', '2026-11-30T09:00:00Z'))).toEqual({ kind: 'waiting' });
  });

  test('approved, or a library dish with no request: checked', () => {
    expect(ingredientReviewState(true, row('a', 'approved', '2026-11-30T09:00:00Z'))).toEqual({ kind: 'checked' });
    expect(ingredientReviewState(true, undefined)).toEqual({ kind: 'checked' });
  });

  test('not verified and no request: waiting, never checked', () => {
    expect(ingredientReviewState(false, undefined)).toEqual({ kind: 'waiting' });
  });
});

describe('the newest request decides', () => {
  const rows = [
    row('bakso', 'rejected', '2026-11-30T09:00:00Z', 'has beef'),
    row('bakso', 'pending', '2026-11-30T10:00:00Z'), // fixed and sent again
    row('nasi', 'approved', '2026-11-29T09:00:00Z'),
    row('nasi', 'rejected', '2026-11-30T11:00:00Z', 'egg missing'),
  ];

  test('sending a fix replaces the rejection with waiting', () => {
    expect(ingredientReviewState(false, latestReviewByDish(rows).get('bakso'))).toEqual({ kind: 'waiting' });
  });

  test('order of the rows does not matter', () => {
    expect(latestReviewByDish([...rows].reverse()).get('nasi')?.status).toBe('rejected');
  });

  test('owner Home counts dishes whose newest change was not accepted', () => {
    expect(dishesNeedingAttention(rows)).toBe(1); // nasi only; bakso was fixed and sent again
    expect(dishesNeedingAttention([])).toBe(0);
  });
});
