import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ProfilePictureControl } from '@/components/profile-picture-control';
import { useAccount } from '@/hooks/use-account';
import { useTranslation } from '@/hooks/use-translation';

// Compact account card on the Profile tab. The avatar is independently tappable
// for signed-in members; guests keep the existing guest avatar behaviour.
export function AccountCard() {
  const router = useRouter();
  const { t } = useTranslation();
  const account = useAccount();

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <ProfilePictureControl size={56} showLabel fallbackText={account.initial} />
        <Pressable
          onPress={() => router.push('/account')}
          accessibilityRole="button"
          accessibilityLabel={t('accountSettings')}
          style={({ pressed }) => [styles.info, pressed && styles.pressed]}>
          <Text style={styles.eyebrow}>{t('myMukjiAccount')}</Text>
          <Text style={styles.name} numberOfLines={1}>{account.displayName}</Text>
          <View style={styles.modePill}>
            <View style={styles.modeDot} />
            <Text style={styles.modeText}>{account.modeLabel}</Text>
          </View>
        </Pressable>
        <Text style={styles.status}>{account.statusLabel}</Text>
      </View>

      <View style={styles.divider} />

      <Pressable onPress={() => router.push('/account')} accessibilityRole="button" style={styles.settingsRow}>
        <View style={styles.settingsIcon}>
          <Ionicons name="person-outline" size={18} color="#4A4440" />
        </View>
        <View style={styles.info}>
          <Text style={styles.settingsTitle}>{t('accountSettings')}</Text>
          <Text style={styles.settingsSub}>{t('accountSettingsSub')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#857C76" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7E1',
    shadowColor: '#3C281E',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  pressed: { opacity: 0.85 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  info: { flex: 1, gap: 3 },
  eyebrow: { color: '#857C76', fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  name: { color: '#1E1E1E', fontSize: 18, fontWeight: '700' },
  modePill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, backgroundColor: '#EAF4EC', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  modeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#3E8E55' },
  modeText: { color: '#2F6B3F', fontSize: 12, fontWeight: '600' },
  status: { alignSelf: 'flex-start', color: '#A9432A', backgroundColor: '#FCEDE6', fontSize: 11, fontWeight: '700', letterSpacing: 0.8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, overflow: 'hidden' },
  divider: { height: 1, backgroundColor: '#F0E9E3' },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  settingsIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F3EEEA', alignItems: 'center', justifyContent: 'center' },
  settingsTitle: { color: '#1E1E1E', fontSize: 15, fontWeight: '600' },
  settingsSub: { color: '#6B6460', fontSize: 12 },
});
