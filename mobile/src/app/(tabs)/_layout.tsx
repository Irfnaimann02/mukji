
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { BottomTabBarButtonProps } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type ColorValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '@/hooks/use-translation';

const ACCENT = '#F15A3B';
const GREY = '#857C76';

type IconName = ComponentProps<typeof Ionicons>['name'];

// Filled icon when the tab is active, outline when it is not.
const icon = (on: IconName, off: IconName) =>
  Object.assign(
    ({ color, focused }: { color: ColorValue; focused: boolean }) => (
      <Ionicons
        name={focused ? on : off}
        size={26}
        color={color as string}
      />
    ),
    {
      displayName: `TabIcon(${on}, ${off})`,
    }
  );

// Centre button from our sketch: a raised circle with a magnifier.
function SearchButton({
  onPress,
  accessibilityState,
  label,
}: BottomTabBarButtonProps & { label: string }) {
  const focused = !!accessibilityState?.selected;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={accessibilityState}
      style={styles.cell}>
      <View style={[styles.circle, !focused && styles.circleIdle]}>
        <Ionicons name="search" size={28} color="#fff" />
      </View>
    </Pressable>
  );
}

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false, // icons only, like the sketch
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: GREY,
        tabBarStyle: {
          height: 60 + bottom,
          paddingBottom: bottom,
          backgroundColor: '#fff',
          borderTopColor: '#E2DAD3',
        },
      }}>
      {/* The order here is the order on screen. "index" is the Search map, so the app opens on it. */}
      <Tabs.Screen
        name="home"
        options={{
          title: t('home'),
          tabBarAccessibilityLabel: t('home'),
          tabBarIcon: icon('home', 'home-outline'),
        }}
      />

      <Tabs.Screen
        name="reserve"
        options={{
          title: t('reserve'),
          tabBarAccessibilityLabel: t('reserve'),
          tabBarIcon: icon('restaurant', 'restaurant-outline'),
        }}
      />

      <Tabs.Screen
        name="map"
        options={{
          title: t('searchMap'),
          tabBarAccessibilityLabel: t('searchMap'),
          tabBarButton: (props) => (
            <SearchButton {...props} label={t('searchMap')} />
          ),
        }}
      />

      <Tabs.Screen
        name="favourites"
        options={{
          title: t('favourites'),
          tabBarAccessibilityLabel: t('favourites'),
          tabBarIcon: icon('heart', 'heart-outline'),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: t('profile'),
          tabBarAccessibilityLabel: t('profile'),
          tabBarIcon: icon('person', 'person-outline'),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    marginTop: -40, // lifts the circle above the bar
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
    borderWidth: 4,
    borderColor: '#FFF9F5',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  circleIdle: { backgroundColor: '#F59C86' },
});
