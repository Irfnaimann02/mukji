import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/hooks/use-translation';

// A wrong or old link (e.g. a shared URL) lands here instead of Expo's developer
// "Unmatched Route" page.
export default function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <View style={styles.screen}>
      <Ionicons name="restaurant-outline" size={40} color="#F15A3B" />
      <Text style={styles.title}>{t('notFoundTitle')}</Text>
      <Text style={styles.body}>{t('notFoundBody')}</Text>
      <Pressable style={styles.button} onPress={() => router.replace('/home')} accessibilityRole="button">
        <Text style={styles.buttonText}>{t('backToHome')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, backgroundColor: '#FFF9F5' },
  title: { fontSize: 20, fontWeight: '800', color: '#202124' },
  body: { fontSize: 14, color: '#777B83', textAlign: 'center' },
  button: { marginTop: 8, backgroundColor: '#F15A3B', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
