// What the search screen should show while the user types.
// Before, the list said "No restaurants match your search" the moment you typed,
// while the database was still looking, so people thought there was nothing.

export type SearchStatus = 'idle' | 'searching' | 'failed' | 'empty' | 'results';

export type SearchState = {
  query: string; // what is in the search box now
  answeredQuery: string | null; // the query the shown results belong to (null = none yet)
  failed: boolean; // the last search for answeredQuery failed
  resultCount: number;
};

// Wait this long after the last key before searching, so typing "bibimbap" is one
// search, not eight, and an older, slower answer can't replace a newer one.
export const SEARCH_DELAY_MS = 300;

export function searchStatus(state: SearchState): SearchStatus {
  const query = state.query.trim();
  if (!query) return 'idle';
  // Results for an older query, or none yet: still searching for this one.
  if (state.answeredQuery === null || state.answeredQuery.trim() !== query) return 'searching';
  if (state.failed) return 'failed';
  return state.resultCount > 0 ? 'results' : 'empty';
}
