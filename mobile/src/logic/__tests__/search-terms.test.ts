import { describe, expect, test } from '@jest/globals';

import { databaseTerms, dictionaryWord, matchScore, searchTermGroups } from '@/logic/search-terms';

// Item 10: English search should find places that only have Korean names.

describe('English words find Korean names', () => {
  test('pizza finds 도미노피자, chicken finds 교촌치킨', () => {
    expect(matchScore('도미노피자 피자 western', searchTermGroups('pizza'))).toBe(1);
    expect(matchScore('교촌치킨', searchTermGroups('Chicken'))).toBe(1);
  });

  test('romanized dishes find the Korean dish', () => {
    expect(matchScore('김밥천국', searchTermGroups('kimbap'))).toBe(1);
    expect(matchScore('신전떡볶이', searchTermGroups('tteokbokki'))).toBe(1);
  });

  test('plurals work', () => {
    expect(dictionaryWord('noodles')).toBe('noodle');
    expect(dictionaryWord('burgers')).toBe('burger');
  });

  test('a word we do not know is still searched as typed', () => {
    expect(searchTermGroups('TriBoTea')).toEqual([['tribotea']]);
    expect(matchScore('TriBoTea 트라이보티', searchTermGroups('tribotea'))).toBe(1);
  });
});

describe('typos and spelling variants', () => {
  test('near misses are fixed', () => {
    expect(dictionaryWord('chiken')).toBe('chicken');
    expect(dictionaryWord('piza')).toBe('pizza');
    expect(dictionaryWord('bibimbab')).toBe('bibimbap');
    expect(dictionaryWord('tteokboki')).toBe('tteokbokki');
  });

  test('every common ramen spelling finds 라면', () => {
    for (const word of ['ramen', 'ramyeon', 'ramyun', 'ramyon', 'raman']) {
      expect(matchScore('김가네 라면', searchTermGroups(word))).toBe(1);
    }
  });

  test('short words are not guessed (tea is not sea)', () => {
    expect(dictionaryWord('sea')).toBeNull();
  });

  test('unrelated words are not forced onto a dictionary word', () => {
    expect(dictionaryWord('tribotea')).toBeNull();
    expect(dictionaryWord('university')).toBeNull();
  });
});

describe('spacing and multi-word queries', () => {
  test('"kim bap" is read as kimbap', () => {
    expect(matchScore('김밥천국', searchTermGroups('kim bap'))).toBe(1);
  });

  test('Korean with or without spaces matches either way', () => {
    expect(matchScore('김밥천국', searchTermGroups('김밥 천국'))).toBe(2);
    expect(matchScore('김밥 천국', searchTermGroups('김밥천국'))).toBe(1);
  });

  test('each word counts, so places matching more words rank higher', () => {
    const groups = searchTermGroups('halal kebab');
    expect(groups).toHaveLength(2);
    expect(matchScore('할랄 케밥 하우스', groups)).toBe(2);
    expect(matchScore('케밥 전문점', groups)).toBe(1);
    expect(matchScore('김밥천국', groups)).toBe(0);
  });

  test('filler words are dropped, but a query of only filler still searches', () => {
    expect(searchTermGroups('chicken restaurant near me')).toHaveLength(1);
    expect(searchTermGroups('food')).toEqual([['food']]);
  });

  test('symbols never reach the database filter', () => {
    const terms = databaseTerms(searchTermGroups('pizza,(name_ko.eq.x)'));
    expect(terms.every((t) => /^[\p{L}\p{N} ]+$/u.test(t))).toBe(true);
  });

  test('the database gets at most 16 words', () => {
    const many = searchTermGroups('chicken pizza burger coffee bakery pork beef fish seafood');
    expect(databaseTerms(many).length).toBeLessThanOrEqual(16);
  });
});
