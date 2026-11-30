
import { DirectionsButton } from '@/components/directions-button';
import { showAlert } from '@/components/show-alert';
import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from '@/data/favourites-store';
import type { FoodType } from '@/data/types';
import { useTranslation } from '@/hooks/use-translation';
import type { TranslationKey } from '@/i18n/translations';
import type { MapPin } from '@/logic/map-pins';
import { distanceInMeters, walkMinutes, type Point } from '@/logic/nearby-service';
import type { FadeReason } from '@/logic/profile-filter';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

// Why a pin is faded (#14, #4, #103), as shown in the preview.
const FADE_MESSAGE: Record<FadeReason, TranslationKey> = {
  allergy: 'noAllergenFreeDish',
  diet: 'noDishFitsDiet',
  typical: 'onlyTypicalMenu',
};

const FOOD_TYPE_KEYS: Record<
  FoodType,
  'koreanFood' | 'chicken' | 'noodles' | 'cafe' | 'halal' | 'other'
> = {
  korean: 'koreanFood',
  chicken: 'chicken',
  noodles: 'noodles',
  cafe: 'cafe',
  halal: 'halal',
  other: 'other',
};

type Props = {
  pin: MapPin;
  from: Point | null; // #46: the user's live location, if we have it
  onClose: () => void;
};

export function RestaurantPreview({ pin, from, onClose }: Props) {
  const { t } = useTranslation();
  const [isFavourite, setIsFavourite] = useState<boolean | null>(null);
  const [favouriteBusy, setFavouriteBusy] = useState(false);

  const to = { name: pin.name, lat: pin.latitude, lng: pin.longitude };
  const meters = from ? distanceInMeters(from, to) : null;

  // Refresh the saved status whenever the map preview becomes active.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      getFavourites()
        .then((records) => {
          if (active) {
            setIsFavourite(
              records.some((record) => record.restaurantId === pin.id)
            );
          }
        })
        .catch((error) => {
          console.error('Failed to load favourite status:', error);

          if (active) {
            setIsFavourite(false);
          }
        });

      return () => {
        active = false;
      };
    }, [pin.id])
  );

  const handleToggleFavourite = async () => {
    if (isFavourite === null || favouriteBusy) return;

    setFavouriteBusy(true);

    try {
      if (isFavourite) {
        await removeFavourite(pin.id);
        setIsFavourite(false);
      } else {
        await addFavourite(pin.id);
        setIsFavourite(true);
      }
    } catch (error) {
      console.error('Failed to update favourite:', error);
      showAlert(t('updateFailed'), t('pleaseTryAgain'));
    } finally {
      setFavouriteBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Pressable
        style={styles.info}
        onPress={() =>
          router.push({
            pathname: '/restaurant/[id]',
            params: { id: pin.id },
          })
        }>
        <Text style={styles.name}>{pin.name}</Text>

        <Text style={styles.detail}>
          {t(FOOD_TYPE_KEYS[pin.foodType])}
          {/* no food profile: "safe" would mean nothing, so no count */}
          {!pin.profileSet
            ? null
            : pin.safeCount === null
              ? ` · ${t('fitsYouUnknown')}`
              : ` · ${t('fitsYouCount', { count: pin.safeCount })}`}
        </Text>

        {pin.fadedFor && (
          <Text style={styles.warning}>
            {t(FADE_MESSAGE[pin.fadedFor])}
          </Text>
        )}

        {meters !== null && (
          <Text style={styles.detail}>
            {formatDistance(meters)} ·{' '}
            {t('walkTime', { minutes: walkMinutes(meters) })}
          </Text>
        )}

        <DirectionsButton to={to} />

        <Text style={styles.more}>{t('tapForDetails')}</Text>
      </Pressable>

      {!pin.fromKakao && (
        <Pressable
          style={styles.starButton}
          disabled={isFavourite === null || favouriteBusy}
          onPress={() => void handleToggleFavourite()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            isFavourite ? t('savedToFavourites') : t('addToFavourites')
          }>
          <Ionicons
            name={isFavourite ? 'star' : 'star-outline'}
            size={22}
            color={isFavourite ? '#e0a000' : '#6B6460'}
          />
        </Pressable>
      )}

      <Pressable
        onPress={onClose}
        hitSlop={8}
        style={styles.closeButton}
        accessibilityRole="button"
        accessibilityLabel={t('closePreview')}>
        <Ionicons name="close" size={20} color="#6B6460" />
      </Pressable>
    </View>
  );
}

function formatDistance(meters: number): string {
  return meters < 1000
    ? `${Math.round(meters)} m`
    : `${(meters / 1000).toFixed(1)} km`;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  info: { flex: 1 },
  name: { fontSize: 17, fontWeight: 'bold', color: '#222' },
  detail: { fontSize: 14, color: '#6B6460', marginTop: 4 },
  warning: {
    fontSize: 13,
    color: '#c62828',
    fontWeight: '600',
    marginTop: 4,
  },
  starButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3EEEA',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3EEEA',
  },
  more: { fontSize: 13, color: '#F15A3B', marginTop: 6 },
});
