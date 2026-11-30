
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FOOD_TYPE_ICON } from '@/components/restaurant-pin';
import type { FoodType, Restaurant } from '@/data/types';
import { useProfile } from '@/hooks/use-profile';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n/translations';
import { isTypicalMenu } from '@/logic/profile-filter';
import { SEARCH_DELAY_MS, searchStatus } from '@/logic/search-status';
import {
  forgetSearches,
  popularSearches,
  recentSearches,
  rememberSearch,
  searchRestaurants,
  type SearchResult,
} from '@/logic/search-service';

const ACCENT = '#F15A3B';
const GREY = '#857C76';

// Same names as the Home craving row.
const FOOD_TYPE_KEYS: Record<FoodType, TranslationKey> = {
  korean: 'koreanFood',
  chicken: 'chicken',
  noodles: 'noodles',
  cafe: 'cafe',
  halal: 'halalKebab',
  other: 'worldFood',
};

// No real menu yet (none, or only a typical guess): we don't know, which is not "doesn't fit".
function menuUnknown(restaurant: Restaurant): boolean {
  return restaurant.dishes.length === 0 || isTypicalMenu(restaurant);
}

export default function SearchScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const { t } = useTranslation();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  // the query `results` belong to, and whether that search failed (see search-status.ts)
  const [answeredQuery, setAnsweredQuery] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    recentSearches()
      .then((items) => {
        if (active) setRecent(items);
      })
      .catch(() => {
        if (active) setRecent([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const asked = query;
    if (!asked.trim()) return;

    // wait until the user stops typing; a newer query cancels this one
    const timer = setTimeout(() => {
      searchRestaurants(asked, profile)
        .then((found) => {
          if (!active) return;
          setResults(found);
          setFailed(false);
          setAnsweredQuery(asked);
        })
        .catch(() => {
          if (!active) return;
          setResults([]);
          setFailed(true);
          setAnsweredQuery(asked);
        });
    }, SEARCH_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, profile, retry]);

  const status = searchStatus({ query, answeredQuery, failed, resultCount: results.length });
  const retrySearch = () => {
    setAnsweredQuery(null);
    setRetry((n) => n + 1);
  };

  const saveSearch = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;

    try {
      setRecent(await rememberSearch(trimmed));
    } catch {
      // Search results remain usable even if history cannot be saved.
    }
  };

  const openRestaurant = (restaurant: Restaurant) => {
    void saveSearch(restaurant.nameEn);

    router.push({
      pathname: '/restaurant/[id]',
      params: { id: restaurant.id },
    });
  };

  const clearRecent = async () => {
    try {
      await forgetSearches();
      setRecent([]);
    } catch {
      // Keep the displayed history if clearing fails.
    }
  };

  const typing = query.trim().length > 0;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('back')}>
          <Ionicons name="arrow-back" size={24} color={ACCENT} />
        </Pressable>

        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => void saveSearch(query)}
          placeholder={t('searchHint')}
          placeholderTextColor={GREY}
          autoFocus
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {typing ? (
        <FlatList
          // while searching, older results stay (faded) instead of a misleading "no results"
          data={status === 'failed' ? [] : results}
          keyExtractor={(item) => item.restaurant.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.body}
          style={status === 'searching' && results.length > 0 ? styles.stale : undefined}
          ListHeaderComponent={
            status === 'searching' ? (
              <View style={styles.searching} accessibilityRole="progressbar" accessibilityLabel={t('searching')}>
                <ActivityIndicator color={ACCENT} />
                <Text style={styles.searchingText}>{t('searching')}</Text>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            status === 'searching' ? undefined : status === 'failed' ? (
              <View style={styles.failedBox}>
                <Text style={styles.empty}>{t('searchFailed')}</Text>
                <Pressable onPress={retrySearch} accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.clear}>{t('tryAgain')}</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.empty}>
                {t('noSearchResults')}
              </Text>
            )
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.result}
              onPress={() => openRestaurant(item.restaurant)}>
              <Text style={styles.resultIcon}>
                {FOOD_TYPE_ICON[item.restaurant.foodType]}
              </Text>

              <View style={styles.resultInfo}>
                <Text style={styles.resultName}>
                  {item.restaurant.nameEn}
                </Text>
                <Text style={styles.resultSub}>
                  {item.restaurant.nameKo}
                </Text>
                <Text style={styles.resultType}>
                  {t(FOOD_TYPE_KEYS[item.restaurant.foodType])}
                </Text>
              </View>

              {menuUnknown(item.restaurant) ? (
                <Text style={styles.unknownFit}>
                  {t('fitsYouUnknown')}
                </Text>
              ) : !item.fits ? (
                <Text style={styles.noFit}>
                  {t('doesNotFit')}
                </Text>
              ) : null}
            </Pressable>
          )}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.heading}>
            {t('popularForYou')}
          </Text>

          <View style={styles.chips}>
            {popularSearches(profile).map((term) => (
              <Pressable
                key={term}
                style={styles.chip}
                onPress={() => setQuery(term)}>
                <Text style={styles.chipText}>{term}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.recentHeader}>
            <Text style={styles.heading}>
              {t('recentSearches')}
            </Text>

            {recent.length > 0 && (
              <Pressable
                onPress={() => void clearRecent()}
                hitSlop={8}>
                <Text style={styles.clear}>
                  {t('clear')}
                </Text>
              </Pressable>
            )}
          </View>

          {recent.length === 0 ? (
            <Text style={styles.empty}>
              {t('noRecentSearches')}
            </Text>
          ) : (
            recent.map((term) => (
              <Pressable
                key={term}
                style={styles.recentRow}
                onPress={() => setQuery(term)}>
                <Ionicons
                  name="time-outline"
                  size={18}
                  color={GREY}
                />
                <Text style={styles.recentText}>{term}</Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  searching: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  searchingText: { color: '#6B6460', fontSize: 14 },
  stale: { opacity: 0.5 },
  failedBox: { alignItems: 'flex-start', gap: 8 },
  screen: {
    flex: 1,
    backgroundColor: '#FFF9F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  input: {
    flex: 1,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2DAD3',
    fontSize: 15,
    color: '#1E1E1E',
  },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E1E1E',
    marginTop: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FCEDE6',
  },
  chipText: {
    fontSize: 14,
    color: ACCENT,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clear: {
    fontSize: 14,
    color: ACCENT,
    marginTop: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  recentText: {
    fontSize: 15,
    color: '#1E1E1E',
  },
  empty: {
    color: '#6B6460',
    marginTop: 8,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
  },
  resultIcon: {
    fontSize: 26,
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E1E1E',
  },
  resultSub: {
    fontSize: 13,
    color: '#6B6460',
    marginTop: 2,
  },
  resultType: {
    fontSize: 12,
    color: '#6B6460',
    marginTop: 2,
  },
  noFit: {
    fontSize: 12,
    color: '#c62828',
    fontWeight: '600',
  },
  unknownFit: {
    fontSize: 12,
    color: GREY,
    fontWeight: '600',
  },
});
