import { FOOD_TYPE_ICON } from '@/components/restaurant-pin';
import { WebMap } from '@/components/web-map';
import { useCurrentLocation } from '@/hooks/use-current-location';
import { useProfile } from '@/hooks/use-profile';
import { useTranslation } from '@/hooks/use-translation';
import { getMapPins, onlyFitsByDefault, pinsForMapFilter, type MapPin } from '@/logic/map-pins';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

// #63: web-only version of the Search map tab, for laptop demos.
// react-native-maps has no web support, so in the browser this tab shows the same
// restaurants as a list. Phones still use index.tsx with the real map.
// Same data as the map pins: the "Fits you" count, fading for the user's diet (#4) and allergies (#14), and
// restaurants around the user's location, including places found with Kakao (#47).

export default function MapScreenWeb() {
  const [pins, setPins] = useState<MapPin[] | null>(null);
  const router = useRouter();
  const { profile } = useProfile();
  const { t } = useTranslation();
  const location = useCurrentLocation(); // browser location, or campus if not allowed
  // #151 "Only places that fit me", same rule as the phone map
  const [onlyFitsChoice, setOnlyFitsChoice] = useState<boolean | null>(null);
  const onlyFits = onlyFitsChoice ?? onlyFitsByDefault(profile);
  const shown = pins === null ? null : pinsForMapFilter(pins, onlyFits);

  // #4: only the latest request may set the list (same as the phone map).
  useEffect(() => {
    if (!location.ready) return;
    let active = true;
    getMapPins(profile, location.point)
      .then((next) => {
        if (active) setPins(next);
      })
      .catch((error) => {
        if (!active) return;
        console.error('Failed to load restaurants:', error);
        setPins([]);
      });
    return () => {
      active = false;
    };
  }, [profile, location.ready, location.point]);

  return (
    <View style={styles.screen}>
      <Pressable
        style={styles.searchBar}
        onPress={() => router.push('/search')}
        accessibilityRole="button"
        accessibilityLabel={t('searchRestaurantsOrFood')}>
        <Ionicons name="search" size={20} color="#857C76" />
        <Text style={styles.searchText}>{t('searchRestaurantsOrFood')}</Text>
      </Pressable>

      <Pressable
        style={[styles.fitToggle, onlyFits && styles.fitToggleOn]}
        onPress={() => setOnlyFitsChoice(!onlyFits)}
        accessibilityRole="switch"
        accessibilityState={{ checked: onlyFits }}
        accessibilityLabel={t('onlyPlacesThatFit')}>
        <Ionicons name={onlyFits ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={onlyFits ? '#fff' : '#F15A3B'} />
        <Text style={[styles.fitToggleText, onlyFits && styles.fitToggleTextOn]}>{t('onlyPlacesThatFit')}</Text>
      </Pressable>

      {shown === null ? (
        <Text style={styles.message}>{t('loading')}</Text>
      ) : (
        <>
          <View style={styles.map}>
            <WebMap
              pins={shown}
              centre={location.point}
              safeLabel={(count) => t('fitsYouCount', { count })}
              openLabel={t('openRestaurant')}
              onOpen={(id) => router.push({ pathname: '/restaurant/[id]', params: { id } })}
            />
          </View>
          <FlatList
          data={shown}
          keyExtractor={(pin) => pin.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.message}>{t('noRestaurants')}</Text>
          }
          renderItem={({ item: pin }) => (
            <Pressable
              style={[styles.row, pin.faded && styles.faded]}
              onPress={() =>
                router.push({ pathname: '/restaurant/[id]', params: { id: pin.id } })
              }
              accessibilityRole="button"
              accessibilityLabel={pin.name}>
              <View style={[styles.icon, pin.faded && styles.iconFaded]}>
                <Text style={styles.iconText}>{FOOD_TYPE_ICON[pin.foodType]}</Text>
              </View>

              <View style={styles.body}>
                <Text style={styles.name}>{pin.name}</Text>
                {/* Same "Fits you" count as the phone map's pins and preview card (#137).
                    No food profile: no count, since "safe" would mean nothing. */}
                {pin.profileSet ? (
                  <View style={styles.badges}>
                    <Text style={[styles.badge, !(pin.safeCount && pin.safeCount > 0) && styles.badgeMuted]}>
                      {pin.safeCount === null ? t('fitsYouUnknown') : t('fitsYouCount', { count: pin.safeCount })}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Ionicons name="chevron-forward" size={18} color="#A39A94" />
            </Pressable>
          )}
        />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fitToggle: {
    alignSelf: 'flex-start',
    marginHorizontal: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#F15A3B',
  },
  fitToggleOn: { backgroundColor: '#F15A3B' },
  fitToggleText: { color: '#F15A3B', fontWeight: '700', fontSize: 13 },
  fitToggleTextOn: { color: '#fff' },
  screen: {
    flex: 1,
    backgroundColor: '#FFF9F5',
  },
  map: {
    height: 360,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 16,
    overflow: 'hidden',
  },
  searchBar: {
    margin: 16,
    marginBottom: 8,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EFE7E1',
  },
  searchText: {
    color: '#857C76',
    fontSize: 15,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 8,
  },
  message: {
    padding: 24,
    color: '#6B6460',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  // #4 / #14: no dish here fits the user's diet, or every dish has one of their allergens
  faded: {
    opacity: 0.4,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#2e7d32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconFaded: {
    borderColor: '#A39A94',
  },
  iconText: {
    fontSize: 20,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E1E1E',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    fontSize: 12,
    color: '#2e7d32',
    borderWidth: 1,
    borderColor: '#2e7d32',
    borderRadius: 8,
    paddingHorizontal: 6,
    alignSelf: 'flex-start',
  },
  badgeMuted: {
    color: '#6B6460',
    borderColor: '#D9CFC7',
  },
});
