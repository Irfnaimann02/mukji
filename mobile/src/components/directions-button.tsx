import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useTranslation } from '@/hooks/use-translation';
import { directionsOpenInBrowser, openDirections, type Destination } from '@/logic/directions';
import { showAlert } from '@/components/show-alert';

// #46: asks which map app to use, then opens the walking route.
export function DirectionsButton({ to }: { to: Destination }) {
  const { t } = useTranslation();

  const choose = () => {
    // Web: no map app to pick, so go straight to the route page.
    if (directionsOpenInBrowser) {
      void openDirections('kakao', to);
      return;
    }
    showAlert(t('directions'), t('directionsMessage'), [
      { text: t('naverMap'), onPress: () => void openDirections('naver', to) },
      { text: t('kakaoMap'), onPress: () => void openDirections('kakao', to) },
      { text: t('cancel'), style: 'cancel' },
    ]);
  };

  return (
    <Pressable
      style={styles.button}
      onPress={choose}
      accessibilityRole="button"
      accessibilityLabel={t('directions')}>
      <Ionicons name="navigate" size={16} color="#fff" />
      <Text style={styles.text}>{t('directions')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F15A3B',
  },
  text: { color: '#fff', fontSize: 14, fontWeight: '600' },
});