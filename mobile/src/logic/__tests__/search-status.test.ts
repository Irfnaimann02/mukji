import { describe, expect, test } from '@jest/globals';

import { searchStatus } from '@/logic/search-status';

const state = (query: string, answeredQuery: string | null, resultCount = 0, failed = false) =>
  searchStatus({ query, answeredQuery, resultCount, failed });

describe('search screen status', () => {
  test('just typed, no answer yet: searching, not "no results" (the bug)', () => {
    expect(state('bibim', null)).toBe('searching');
  });

  test('answer for an older query is still on screen: searching for the new one', () => {
    expect(state('bibimbap', 'bibim', 3)).toBe('searching');
  });

  test('answer for this query with nothing found: empty', () => {
    expect(state('zzzz', 'zzzz', 0)).toBe('empty');
  });

  test('answer for this query with matches: results', () => {
    expect(state('kebab', 'kebab', 2)).toBe('results');
  });

  test('the search failed: failed, not "no results"', () => {
    expect(state('kebab', 'kebab', 0, true)).toBe('failed');
  });

  test('empty box: idle; spaces around the query do not matter', () => {
    expect(state('   ', null)).toBe('idle');
    expect(state('kebab ', 'kebab', 1)).toBe('results');
  });
});
