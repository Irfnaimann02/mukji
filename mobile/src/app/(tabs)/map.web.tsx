import { FOOD_TYPE_ICON } from '@/components/restaurant-pin';
import { WebMap } from '@/components/web-map';
import { useCurrentLocation } from '@/hooks/use-current-location';
import { useProfile } from '@/hooks/use-profile';
import { useTranslation } from '@/hooks/use-translation';
import { distanceInMeters } from '@/logic/geo';
import { getMapPins, onlyFitsByDefault, pinsForMapFilter, type MapPin } from '@/logic/map-pins';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, FlatList, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

// #63: web-only version of the Search map tab (react-native-maps has no web support).
// The map fills the screen and the restaurant list sits in a sheet at the bottom: slide it
// up (or tap the handle) to read the names without using the map, slide it down for the map.
// User testing (12/1): "I'd rather see the shop names than pick from the map".
// Same data as the phone map: the "Fits you" count, fading for diet (#4) and allergies (#14),
// "Only places that fit me" (#151), and places found with Kakao (#47).

const SHEET_PEEK = 140; // collapsed: handle, count and about one row

// Places that fit come first (faded ones last), then the nearest.
function byFit(a: MapPin, b: MapPin): number {
  return Number(a.faded) - Number(b.faded);
}

function metresAway(pin: MapPin, from: { lat: number; lng: number }): number {
  return distanceInMeters(from, { lat: pin.latitude, lng: pin.longitude });
}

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
  const listed =
    shown === null
      ? []
      : [...shown].sort((a, b) => byFit(a, b) || metresAway(a, location.point) - metresAway(b, location.point));

  // Bottom sheet: collapsed (map visible) or expanded (list covers most of the map).
  const { height: windowHeight } = useWindowDimensions();
  const expandedHeight = Math.round(windowHeight * 0.72);
  const [expanded, setExpanded] = useState(false);
  const [sheetHeight] = useState(() => new Animated.Value(SHEET_PEEK));
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dy < -30) setExpanded(true); // slid up
        else if (gesture.dy > 30) setExpanded(false); // slid down
        else setExpanded((open) => !open); // a tap
      },
    }),
  );
  useEffect(() => {
    Animated.timing(sheetHeight, {
      toValue: expanded ? expandedHeight : SHEET_PEEK,
      duration: 220,
      useNativeDriver: false,
    }).start();
  }, [expanded, expandedHeight, sheetHeight]);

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

  const openRestaurant = (id: string) => router.push({ pathname: '/restaurant/[id]', params: { id } });

  return (
    <View style={styles.screen}>
      <View style={styles.mapFill}>
        {shown === null ? (
          <Text style={styles.message}>{t('loading')}</Text>
        ) : (
          <WebMap
            pins={shown}
            centre={location.point}
            safeLabel={(count) => t('fitsYouCount', { count })}
            openLabel={t('openRestaurant')}
            zoomInLabel={t('zoomInToSeeRestaurants')}
            onOpen={openRestaurant}
          />
        )}
      </View>

      <View style={styles.topBar} pointerEvents="box-none">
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
      </View>

      <Animated.View style={[styles.sheet, { height: sheetHeight }]}>
        <View
          {...pan.panHandlers}
          style={styles.handleArea}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={expanded ? t('showMap') : t('showList')}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>{t('placesInList', { count: listed.length })}</Text>
          <Text style={styles.sheetHint}>{expanded ? t('showMap') : t('showList')}</Text>
        </View>

        <FlatList
          data={listed}
          keyExtractor={(pin) => pin.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.message}>{t('noRestaurants')}</Text>}
          renderItem={({ item: pin }) => (
            <Pressable
              style={[styles.row, pin.faded && styles.faded]}
              onPress={() => openRestaurant(pin.id)}
              accessibilityRole="button"
              accessibilityLabel={pin.name}>
              <View style={[styles.icon, pin.faded && styles.iconFaded]}>
                <Text style={styles.iconText}>{FOOD_TYPE_ICON[pin.foodType]}</Text>
              </View>

              <View style={styles.body}>
                <Text style={styles.name}>{pin.name}</Text>
                {/* Same "Fits you" count as the phone map (#137). No food profile: no count. */}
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
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9F5' },
  // Leaflet's own layers use z-index up to about 700, so everything above the map needs more.
  // The map stops just under the collapsed sheet, so the zoom buttons (bottom right) stay visible.
  mapFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: SHEET_PEEK - 20 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000 },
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
  searchText: { color: '#857C76', fontSize: 15 },
  fitToggle: {
    alignSelf: 'flex-start',
    marginHorizontal: 16,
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
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    backgroundColor: '#FFF9F5',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    boxShadow: '0 -4px 16px rgba(31,26,23,0.15)',
  },
  handleArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 8, cursor: 'pointer' },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: '#D9CFC7' },
  sheetTitle: { marginTop: 8, fontSize: 15, fontWeight: '700', color: '#1E1E1E' },
  sheetHint: { marginTop: 2, fontSize: 12, color: '#857C76' },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  message: { padding: 24, color: '#6B6460' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, backgroundColor: '#fff' },
  // #4 / #14: no dish here fits the user's diet, or every dish has one of their allergens
  faded: { opacity: 0.4 },
  icon: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#2e7d32', alignItems: 'center', justifyContent: 'center' },
  iconFaded: { borderColor: '#A39A94' },
  iconText: { fontSize: 20 },
  body: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: '600', color: '#1E1E1E' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { fontSize: 12, color: '#2e7d32', borderWidth: 1, borderColor: '#2e7d32', borderRadius: 8, paddingHorizontal: 6, alignSelf: 'flex-start' },
  badgeMuted: { color: '#6B6460', borderColor: '#D9CFC7' },
});
