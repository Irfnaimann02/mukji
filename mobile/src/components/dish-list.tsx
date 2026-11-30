import { CategoryHintCard } from '@/components/category-hint-card';
import { DishWhySheet } from '@/components/dish-why-sheet';
import { TrustBadge } from '@/components/trust-badge';
import { dishTrust } from '@/logic/trust-score';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type {
  Dish,
  DishStatus,
  FoodProfile,
  Restaurant,
} from '@/data/types';
import { useTranslation } from '@/hooks/use-translation';
import { ingredientList } from '@/logic/ingredient-labels';
import { dishStatus, hasFoodProfile, isTypicalMenu, splitMenu } from '@/logic/profile-filter';

const STATUS: Record<
  DishStatus,
  {
    label: 'safe' | 'askFirst' | 'avoid';
    color: string;
  }
> = {
  safe: {
    label: 'safe',
    color: '#2e7d32',
  },
  ask_first: {
    label: 'askFirst',
    color: '#ef6c00',
  },
  avoid: {
    label: 'avoid',
    color: '#c62828',
  },
};

type Props = {
  restaurant: Restaurant;
  profile: FoodProfile;
  onDishPress: (dish: Dish) => void;
};

export function DishList({
  restaurant,
  profile,
  onDishPress,
}: Props) {
  const [showHidden, setShowHidden] = useState(false);
  const [whyDish, setWhyDish] = useState<Dish | null>(null); // #10
  const { t, language } = useTranslation();

  const availableDishes = restaurant.dishes.filter((dish) => dish.isAvailable !== false);

  if (restaurant.dishes.length === 0) {
    // #47: no menu yet, so show what this type of restaurant usually uses (always Ask first).
    if (restaurant.categoryHint) {
      return <CategoryHintCard hint={restaurant.categoryHint} />;
    }
    return <Text style={styles.sub}>{t('menuNotAdded')}</Text>;
  }

  if (availableDishes.length === 0) {
    return <Text style={styles.sub}>{t('menuAllUnavailable')}</Text>;
  }

  const menuRestaurant = { ...restaurant, dishes: availableDishes };
  const { shown, hidden, hiddenBecause } = splitMenu(menuRestaurant, profile);

  const dishes = showHidden ? availableDishes : shown;
  // #103: say plainly when the whole menu is a generated typical menu
  const typicalType =
    language === 'ko'
      ? restaurant.category ?? ''
      : restaurant.categoryHint?.nameEn ?? restaurant.category ?? '';

  return (
    <View>
      {isTypicalMenu(restaurant) && (
        <View style={[styles.notice, styles.typicalBanner]} testID="typical-menu-banner">
          <Text style={styles.typicalText}>{t('typicalMenuBanner', { type: typicalType })}</Text>
        </View>
      )}

      {hidden.length > 0 && (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            {t('hiddenForAllergies', { count: hidden.length })}
            {hiddenBecause.length > 0
              ? ` (${hiddenBecause.join(', ')})`
              : ''}
          </Text>

          <Pressable
            onPress={() => setShowHidden((previous) => !previous)}
            hitSlop={8}>
            <Text style={styles.noticeLink}>
              {showHidden ? t('hide') : t('show')}
            </Text>
          </Pressable>
        </View>
      )}

      {shown.length === 0 && !showHidden && (
        <Text style={styles.sub}>
          {t('everyDishMayContain')}
        </Text>
      )}

      {dishes.map((dish) => (
        <DishRow
          key={dish.id}
          dish={dish}
          status={dishStatus(dish, restaurant, profile)}
          onPress={() => onDishPress(dish)}
          onWhy={() => setWhyDish(dish)}
          showStatus={hasFoodProfile(profile)}
        />
      ))}

      {/* #10 "Why?" for Ask first and Avoid dishes */}
      <DishWhySheet dish={whyDish} restaurant={restaurant} profile={profile} onClose={() => setWhyDish(null)} />
    </View>
  );
}

function DishRow({
  dish,
  status,
  showStatus,
  onPress,
  onWhy,
}: {
  dish: Dish;
  status: DishStatus;
  showStatus: boolean;
  onPress: () => void;
  onWhy: () => void;
}) {
  const { t } = useTranslation();
  const statusInfo = STATUS[status];

  return (
    <Pressable style={styles.dish} onPress={onPress} testID="dish-row">
      {dish.photoUrl ? <Image source={{ uri: dish.photoUrl }} style={styles.dishPhoto} resizeMode="cover" /> : null}
      <View style={styles.dishInfo}>
        <View style={styles.dishTop}>
          <Text style={styles.dishName}>
            {dish.nameKo}
            {/* 0 = no price on the source (e.g. a chain's official site): show none, never ₩0 */}
            {dish.priceWon > 0 ? ` · ₩${dish.priceWon.toLocaleString()}` : ''}
          </Text>
          {showStatus && (
            <Text
              testID="dish-status"
              style={[
                styles.status,
                {
                  color: statusInfo.color,
                  borderColor: statusInfo.color,
                },
              ]}>
              {t(statusInfo.label)}
            </Text>
          )}
        </View>

        {status !== 'safe' && (
          <Pressable onPress={onWhy} hitSlop={8} accessibilityRole="button" style={styles.why}>
            <Text style={styles.whyText}>{t('whyButton')}</Text>
          </Pressable>
        )}

        <Text style={styles.sub}>{dish.nameEn}</Text>
        <Text style={styles.small}>
          {t('contains')}: {ingredientList(dish.contains, t) || t('nothingListed')}
          {dish.mayContain.length > 0
            ? ` · ${t('mayContain')}: ${ingredientList(dish.mayContain, t)}`
            : ''}
        </Text>
        {dish.ingredientsVerified === false && (
          <Text style={styles.small}>{t('ingredientsAwaitingReview')}</Text>
        )}

        {status !== 'safe' && dish.leaveOutEn && (
          <Text style={styles.small}>
            {t('ask')}: {dish.leaveOutEn}
          </Text>
        )}
        <DishTrustLine dish={dish} />
      </View>
    </Pressable>
  );
}

// #8: confidence pill, how many people checked the dish, and when.
function DishTrustLine({ dish }: { dish: Dish }) {
  const { t, language } = useTranslation();
  if (dish.ingredientsVerified === false) return null;
  const trust = dishTrust(dish);

  return (
    <View style={styles.trustRow}>
      <TrustBadge confidence={trust.confidence} />
      <Text style={styles.small}>
        {trust.verifiedCount === 0
          ? t('notVerifiedYet')
          : t('verifiedBy', { count: trust.verifiedCount })}
        {dish.lastChecked
          ? ` · ${t('lastChecked')} ${formatDate(dish.lastChecked, language)}`
          : ''}
      </Text>
    </View>
  );
}

function formatDate(date: string, language: 'ko' | 'en'): string {
  return new Date(date).toLocaleDateString(
    language === 'ko' ? 'ko-KR' : 'en-GB',
    { day: 'numeric', month: 'short' }
  );
}

const styles = StyleSheet.create({
  sub: {
    color: '#6B6460',
  },
  small: {
    fontSize: 12,
    color: '#6B6460',
  },
  notice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    marginBottom: 4,
    borderRadius: 8,
    backgroundColor: '#fdecea',
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    color: '#c62828',
  },
  typicalBanner: {
    backgroundColor: '#fff8ef',
  },
  typicalText: {
    flex: 1,
    fontSize: 13,
    color: '#1E1E1E',
  },
  noticeLink: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F15A3B',
  },
  dish: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0E9E3',
  },
  dishPhoto: { width: 84, height: 84, borderRadius: 10, backgroundColor: '#F3EEEA' },
  dishInfo: { flex: 1, gap: 2 },
  dishTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dishName: {
    fontSize: 16,
    fontWeight: '600',
    flexShrink: 1,
  },
  status: {
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
  },
  why: {
    alignSelf: 'flex-end',
    paddingVertical: 2,
  },
  whyText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F15A3B',
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
});
