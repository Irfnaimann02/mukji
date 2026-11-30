// Item 10: English search. Most imported restaurants only have a Korean name (their
// "English" name is the same Korean text), so "pizza" never found 도미노피자. This turns
// a query into word groups: each word, its spelling fixed if it was a near miss
// ("chiken" -> chicken, "ramyun" -> ramen), plus the Korean words that mean the same.
// A place matches a group if any of its words appears in its names, dishes or food type,
// with or without spaces ("kim bap" finds 김밥천국, "김밥 천국" finds 김밥천국).

// English and romanized Korean -> Korean words used in restaurant and dish names.
// Spelling variants are listed as their own keys so they never need guessing.
// No one-syllable words like 국 or 회: they sit inside too many unrelated names (한국, 회관).
const KOREAN_FOR: Record<string, string[]> = {
  // general food words
  chicken: ['치킨', '닭'],
  fried: ['튀김', '후라이드', '프라이드'],
  pizza: ['피자'],
  burger: ['버거'],
  hamburger: ['햄버거', '버거'],
  coffee: ['커피', '카페'],
  cafe: ['카페', '커피'],
  bakery: ['베이커리', '빵', '제과'],
  bread: ['빵', '베이커리'],
  cake: ['케이크', '케익'],
  dessert: ['디저트'],
  donut: ['도넛', '도너츠'],
  doughnut: ['도넛', '도너츠'],
  toast: ['토스트'],
  sandwich: ['샌드위치'],
  salad: ['샐러드'],
  pasta: ['파스타'],
  spaghetti: ['스파게티', '파스타'],
  steak: ['스테이크'],
  noodle: ['면', '국수'],
  udon: ['우동'],
  soba: ['소바', '메밀'],
  pho: ['쌀국수'],
  rice: ['밥', '덮밥'],
  soup: ['국밥', '탕', '찌개'],
  stew: ['찌개', '탕'],
  pork: ['돼지', '돈까스', '삼겹살'],
  beef: ['소고기', '한우', '쇠고기'],
  lamb: ['양고기', '양꼬치'],
  meat: ['고기', '정육'],
  fish: ['생선', '횟집', '회센터'],
  seafood: ['해물', '해산물', '수산'],
  shrimp: ['새우'],
  octopus: ['문어', '낙지', '쭈꾸미'],
  squid: ['오징어'],
  crab: ['대게', '꽃게', '킹크랩'],
  sushi: ['초밥', '스시'],
  sashimi: ['횟집', '사시미', '회센터'],
  tofu: ['두부'],
  egg: ['계란', '달걀'],
  vegetable: ['야채', '채소'],
  vegan: ['비건', '채식'],
  vegetarian: ['채식', '비건'],
  halal: ['할랄'],
  kebab: ['케밥'],
  curry: ['카레', '커리'],
  taco: ['타코'],
  dumpling: ['만두'],
  bbq: ['고기', '구이', '바베큐'],
  barbecue: ['바베큐', '고기', '구이'],
  grill: ['구이'],
  buffet: ['뷔페'],
  tea: ['찻집', '밀크티'],
  juice: ['주스', '쥬스'],
  icecream: ['아이스크림'],
  beer: ['맥주', '호프'],
  pub: ['호프', '주점', '포차'],
  bar: ['주점', '와인바', '칵테일'],
  snack: ['분식'],
  lunchbox: ['도시락'],
  // cuisines
  korean: ['한식'],
  chinese: ['중식', '중화', '중국'],
  japanese: ['일식', '일본'],
  western: ['양식'],
  thai: ['태국'],
  vietnamese: ['베트남'],
  indian: ['인도'],
  mexican: ['멕시칸', '멕시코'],
  italian: ['이탈리안', '이태리'],
  turkish: ['터키', '튀르키예'],
  // Korean dishes, romanized (with common spellings)
  kimbap: ['김밥'],
  gimbap: ['김밥'],
  ramen: ['라면', '라멘'],
  ramyeon: ['라면'],
  ramyun: ['라면'],
  ramyon: ['라면'],
  tteokbokki: ['떡볶이'],
  ddeokbokki: ['떡볶이'],
  topokki: ['떡볶이'],
  bibimbap: ['비빔밥'],
  bulgogi: ['불고기'],
  galbi: ['갈비'],
  kalbi: ['갈비'],
  samgyeopsal: ['삼겹살'],
  samgyupsal: ['삼겹살'],
  dakgalbi: ['닭갈비'],
  jjimdak: ['찜닭'],
  jjajangmyeon: ['짜장', '자장'],
  jajangmyeon: ['짜장', '자장'],
  jjajang: ['짜장', '자장'],
  jjamppong: ['짬뽕'],
  champon: ['짬뽕'],
  tangsuyuk: ['탕수육'],
  naengmyeon: ['냉면'],
  naengmyun: ['냉면'],
  kalguksu: ['칼국수'],
  gukbap: ['국밥'],
  kimchi: ['김치'],
  jjigae: ['찌개'],
  sundubu: ['순두부'],
  budae: ['부대'],
  samgyetang: ['삼계탕'],
  bossam: ['보쌈'],
  jokbal: ['족발'],
  mandu: ['만두'],
  sundae: ['순대'],
  donkatsu: ['돈까스', '돈가스'],
  tonkatsu: ['돈까스', '돈가스'],
  katsu: ['까스', '카츠'],
  hotpot: ['훠궈', '샤브'],
  shabu: ['샤브'],
  malatang: ['마라탕'],
  mala: ['마라'],
  pajeon: ['파전', '전집'],
  dosirak: ['도시락'],
};

// Words that say nothing about the food.
const IGNORED = new Set([
  'a', 'an', 'the', 'and', 'or', 'with', 'near', 'me', 'food', 'foods', 'restaurant',
  'restaurants', 'place', 'places', 'shop', 'store', 'house', 'best', 'good', 'cheap', 'nearby',
]);

const KEYS = Object.keys(KOREAN_FOR);

// Edit distance (insert, delete, replace, swap two letters), stopping early past `max`.
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = new Array(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      cur.push(d);
      rowMin = Math.min(rowMin, d);
    }
    if (rowMin > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
  }
  return prev[b.length];
}

/** The dictionary word a query word means: exact, singular, or a near-miss spelling. */
export function dictionaryWord(word: string): string | null {
  if (!/^[a-z]+$/.test(word)) return null;
  if (KOREAN_FOR[word]) return word;
  for (const singular of [word.replace(/es$/, ''), word.replace(/s$/, '')]) {
    if (singular !== word && KOREAN_FOR[singular]) return singular;
  }
  // Short words are too easy to confuse ("tea" vs "sea"), so only fix 4+ letters.
  if (word.length < 4) return null;
  const max = word.length >= 7 ? 2 : 1;
  let best: string | null = null;
  let bestDistance = max + 1;
  for (const key of KEYS) {
    if (key.length < 4) continue;
    const d = editDistance(word, key, max);
    if (d < bestDistance) {
      best = key;
      bestDistance = d;
    }
  }
  return best;
}

function cleanQuery(query: string): string {
  // Letters, numbers and spaces only: nothing else can reach the database filter.
  return query.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * One group per meaningful word of the query. A group lists the ways that word can
 * appear in a place's text: the word itself, its corrected spelling, and Korean words.
 */
export function searchTermGroups(query: string): string[][] {
  const cleaned = cleanQuery(query);
  if (!cleaned) return [];

  // "kim bap" / "fried chicken": try the whole query joined first (kimbap is one word).
  const joined = cleaned.replace(/ /g, '');
  const joinedWord = cleaned.includes(' ') ? dictionaryWord(joined) : null;
  const words = joinedWord ? [joined] : cleaned.split(' ').filter((w) => !IGNORED.has(w));
  // A query of only filler words ("food") still searches for what was typed.
  const used = words.length > 0 ? words : cleaned.split(' ');

  return used.map((word) => {
    const key = dictionaryWord(word);
    const korean = key ? KOREAN_FOR[key] : [];
    return [...new Set([word, ...(key ? [key] : []), ...korean])];
  });
}

/** Every word the database should look for (each group's words, at most `max`). */
export function databaseTerms(groups: string[][], max = 16): string[] {
  return [...new Set(groups.flat())].slice(0, max);
}

/** How many of the query's words a place's text matches (0 = not a match). */
export function matchScore(text: string, groups: string[][]): number {
  const lower = text.toLowerCase();
  const noSpaces = lower.replace(/\s+/g, '');
  return groups.filter((group) =>
    group.some((term) => lower.includes(term) || noSpaces.includes(term.replace(/\s+/g, ''))),
  ).length;
}
