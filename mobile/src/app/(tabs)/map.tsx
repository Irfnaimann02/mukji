import { useLiveLocation } from '@/hooks/use-live-location';
import { useProfile } from '@/hooks/use-profile';
import { useTranslation } from '@/hooks/use-translation';
import { onlyFitsByDefault } from '@/logic/map-pins';
import { OPENING_LATITUDE_DELTA, zoomedInEnough, type MapRegion } from '@/logic/map-zoom';
import { distanceInMeters, ERICA_CENTRE, type Point } from '@/logic/nearby-service';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ERICA_REGION = {
  latitude: 37.2967,
  longitude: 126.836,
  latitudeDelta: OPENING_LATITUDE_DELTA,
  longitudeDelta: OPENING_LATITUDE_DELTA,
};

const SEARCH_BAR_HEIGHT = 48;
const EDGE_GAP = 12;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile } = useProfile();
  const { t } = useTranslation();
  const mapRef = useRef<MapView>(null);
  // #46: only watch GPS while the map tab is on screen (saves battery).
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );
  const me = useLiveLocation(focused);
  // `centre` is the last area selected for Search this area; `mapCentre` is the map's current view.
  const [centre, setCentre] = useState<Point>(ERICA_CENTRE);
  const [mapCentre, setMapCentre] = useState<Point>(ERICA_CENTRE);
  const [region, setRegion] = useState<MapRegion>(ERICA_REGION);
  const zoomedIn = zoomedInEnough(region);
  // #151 "Only places that fit me": on by default once the user has a diet or allergy,
  // off for a guest. Until they touch it, it follows their profile.
  const [onlyFitsChoice, setOnlyFitsChoice] = useState<boolean | null>(null);
  const onlyFits = onlyFitsChoice ?? onlyFitsByDefault(profile);
  const movedToMe = useRef(false);

  // The first time we know where the user is, centre the map there.
  useEffect(() => {
    if (!me || movedToMe.current) return;
    movedToMe.current = true;
    setCentre(me);
    mapRef.current?.animateToRegion(
      { latitude: me.lat, longitude: me.lng, latitudeDelta: OPENING_LATITUDE_DELTA, longitudeDelta: OPENING_LATITUDE_DELTA },
      500
    );
  }, [me]);

  const goToMe = () => {
    if (!me) return;
    mapRef.current?.animateToRegion(
      {
        latitude: me.lat,
        longitude: me.lng,
        latitudeDelta: OPENING_LATITUDE_DELTA,
        longitudeDelta: OPENING_LATITUDE_DELTA,
      },
      500
    );
  };

  const showSearchHere = zoomedIn && distanceInMeters(mapCentre, centre) > 300;

  return (
    <View style={styles.screen}>
      {/* Keep native map POIs and the user's location; MUKJI restaurant markers are intentionally not rendered. */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={ERICA_REGION}
        showsUserLocation
        showsMyLocationButton={false}
        onRegionChangeComplete={(next) => {
          setRegion(next);
          setMapCentre({ lat: next.latitude, lng: next.longitude });
        }}
      />

      <Pressable
        style={[styles.searchBar, { top: insets.top + EDGE_GAP }]}
        onPress={() => router.push('/search')}
        accessibilityRole="button"
        accessibilityLabel={t('searchRestaurantsOrFood')}>
        <Ionicons name="search" size={20} color="#857C76" />
        <Text style={styles.searchText}>
          {t('searchRestaurantsOrFood')}
        </Text>
      </Pressable>

      {showSearchHere && (
        <View
          pointerEvents="box-none"
          style={[styles.searchHereWrap, { top: insets.top + EDGE_GAP + SEARCH_BAR_HEIGHT + 8 }]}>
          <Pressable
            style={styles.searchHere}
            onPress={() => setCentre(mapCentre)}
            accessibilityRole="button">
            <Ionicons name="refresh" size={16} color="#F15A3B" />
            <Text style={styles.searchHereText}>{t('searchThisArea')}</Text>
          </Pressable>
        </View>
      )}

      <Pressable
        style={[styles.fitToggle, onlyFits && styles.fitToggleOn]}
        onPress={() => setOnlyFitsChoice(!onlyFits)}
        accessibilityRole="switch"
        accessibilityState={{ checked: onlyFits }}
        accessibilityLabel={t('onlyPlacesThatFit')}>
        <Ionicons name={onlyFits ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={onlyFits ? '#fff' : '#F15A3B'} />
        <Text style={[styles.fitToggleText, onlyFits && styles.fitToggleTextOn]}>{t('onlyPlacesThatFit')}</Text>
      </Pressable>

      {me && (
        <Pressable
          style={styles.locateButton}
          onPress={goToMe}
          accessibilityRole="button"
          accessibilityLabel={t('myLocation')}>
          <Ionicons name="locate" size={22} color="#F15A3B" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  searchBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: SEARCH_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  searchText: {
    color: '#857C76',
    fontSize: 15,
  },
  // #151 "Only places that fit me", bottom left (the locate button is bottom right)
  fitToggle: {
    position: 'absolute',
    left: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#F15A3B',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  fitToggleOn: { backgroundColor: '#F15A3B' },
  fitToggleText: { color: '#F15A3B', fontWeight: '700', fontSize: 13 },
  fitToggleTextOn: { color: '#fff' },
  locateButton: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },

  searchHereWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  searchHere: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  searchHereText: { color: '#F15A3B', fontWeight: '600' },
});
