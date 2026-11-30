import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  accountHasPassword,
  isValidEmail,
  myOwnedRestaurantIds,
  sendEmailCode,
  signInWithEmailPassword,
  verifyEmailCode,
} from '@/data/auth';
import { setAppMode } from '@/data/app-mode';
import { useAuth } from '@/hooks/use-auth';
import { useTranslation } from '@/hooks/use-translation';
import { continueAsGuest } from '@/logic/welcome-service';
import { signOutAndReturnToWelcome } from '@/logic/session-service';
import { SetPasswordPrompt } from '@/components/set-password-prompt';
import { showAlert } from '@/components/show-alert';
import { UserFacingError, userMessage } from '@/logic/user-error';

const ACCENT = '#F26A21';
const INK = '#171717';
const MUTED = '#6B6460';

export default function OwnerLoginScreen() {
  const auth = useAuth();
  const router = useRouter();
  const { t, owner } = useTranslation();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  // Item 9: log in with a password instead of a code, and offer to set one after a code login.
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [offerPassword, setOfferPassword] = useState(false);
  const [ownedList, setOwnedList] = useState<string[]>([]);

  const signedInAsOwner = auth.user !== null && !auth.isAnonymous;

  useEffect(() => {
    let alive = true;
    if (!signedInAsOwner) {
      return () => {
        alive = false;
      };
    }

    myOwnedRestaurantIds()
      .then((ids) => {
        if (alive) setOwnedList(ids);
      })
      .catch(() => {
        if (alive) setOwnedList([]);
      });

    return () => {
      alive = false;
    };
  }, [signedInAsOwner, auth.user?.id]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      showAlert(
        t('loginAlertTitle'),
        userMessage(error, t('somethingWentWrong'), t),
      );
    } finally {
      setBusy(false);
    }
  }

  const onSendCode = () =>
    run(async () => {
      if (!isValidEmail(email)) throw new UserFacingError(t('enterValidEmail'));
      await sendEmailCode(email);
      setCodeSent(true);
    });

  const finishLogin = async () => {
    await setAppMode('business');
    setCode('');
    setCodeSent(false);
    setPassword('');
    setOfferPassword(false);
    router.replace('/owner');
  };

  const onVerify = () =>
    run(async () => {
      if (!/^\d{6,10}$/.test(code.trim())) throw new UserFacingError(t('enterEmailCode'));
      const user = await verifyEmailCode(email, code);
      if (accountHasPassword(user)) await finishLogin();
      else setOfferPassword(true);
    });

  const onPasswordLogin = () =>
    run(async () => {
      if (!isValidEmail(email)) throw new UserFacingError(t('enterValidEmail'));
      if (!password) throw new UserFacingError(t('errorWrongPassword'));
      await signInWithEmailPassword(email, password);
      await finishLogin();
    });

  const onSignOut = () =>
    showAlert(t('signOutQuestion'), t('signOutAndReturnWelcome'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('signOut'),
        style: 'destructive',
        onPress: () =>
          run(async () => {
            await signOutAndReturnToWelcome();
            router.replace('/');
          }),
      },
    ]);

  const onContinueToUserMode = () =>
    run(async () => {
      if (signedInAsOwner) {
        await setAppMode('user');
      } else {
        await continueAsGuest();
      }
      router.replace('/(tabs)/map');
    });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('ownerLoginTitle'),
          headerTintColor: INK,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: '#FFF9F5' },
        }}
      />

      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled">
        <View style={styles.brandHeader}>
          <View style={styles.brandIcon}>
            <Ionicons name="storefront" size={29} color="#FFFFFF" />
          </View>
          <Text style={styles.brandName}>MUKJI</Text>
          <Text style={styles.brandEyebrow}>RESTAURANT PARTNER</Text>
          <Text style={styles.heroTitle}>{t('restaurantOwnerQuestion')}</Text>
          <Text style={styles.heroDescription}>{t('ownerLoginDescription')}</Text>
        </View>

        {!auth.ready ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={ACCENT} />
          </View>
        ) : offerPassword ? (
          <View style={styles.card}>
            <SetPasswordPrompt email={email} accent={ACCENT} onDone={() => void run(finishLogin)} />
          </View>
        ) : signedInAsOwner ? (
          <View style={styles.card}>
            <View style={styles.statusIcon}>
              <Ionicons name="checkmark-circle" size={27} color="#16845B" />
            </View>
            <Text style={styles.cardTitle}>
              {t('signedInAs', { email: auth.email ?? '' })}
            </Text>
            {ownedList.length > 0 ? (
              <Text style={styles.description}>
                {t('ownerOf', { restaurants: ownedList.join(', ') })}
              </Text>
            ) : (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={19} color={ACCENT} />
                <Text style={styles.infoText}>{t('notLinkedToRestaurant')}</Text>
              </View>
            )}

            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              onPress={() => {
                void setAppMode('business').then(() => router.replace('/owner'));
              }}
              accessibilityRole="button">
              <Ionicons name="grid-outline" size={19} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>{t('openOwnerPortal')}</Text>
              <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              onPress={onSignOut}
              disabled={busy}
              accessibilityRole="button">
              <Text style={styles.secondaryButtonText}>
                {busy ? t('checking') : t('signOut')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.cardHeadingRow}>
              <View style={styles.cardHeadingIcon}>
                <Ionicons name="lock-closed-outline" size={20} color={ACCENT} />
              </View>
              <View style={styles.cardHeadingCopy}>
                <Text style={styles.cardTitle}>{t('ownerLoginTitle')}</Text>
                <Text style={styles.cardHint}>
                  {codeSent ? t('codePlaceholder') : t('ownerLoginDescription')}
                </Text>
              </View>
            </View>

            <View style={styles.progressRow}>
              <View style={[styles.progressSegment, styles.progressActive]} />
              <View style={[styles.progressSegment, codeSent && styles.progressActive]} />
            </View>

            <TextInput
              style={[styles.input, codeSent && styles.inputDisabled]}
              placeholder="owner@example.com"
              placeholderTextColor="#A39A94"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              value={email}
              onChangeText={setEmail}
              editable={!busy && !codeSent}
              accessibilityLabel="Email address"
            />

            {!codeSent && usePassword ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder={t('passwordPlaceholder')}
                  placeholderTextColor="#A39A94"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="password"
                  autoComplete="current-password"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={onPasswordLogin}
                  editable={!busy}
                  accessibilityLabel={t('passwordPlaceholder')}
                />
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    (busy || !email.trim() || !password) && styles.buttonDisabled,
                    pressed && !busy && styles.pressed,
                  ]}
                  onPress={onPasswordLogin}
                  disabled={busy || !email.trim() || !password}
                  accessibilityRole="button">
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryButtonText}>{t('signIn')}</Text>
                      <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
                    </>
                  )}
                </Pressable>
                <Pressable onPress={() => setUsePassword(false)} disabled={busy} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.link}>{t('useCodeInstead')}</Text>
                </Pressable>
              </>
            ) : !codeSent ? (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    (busy || !email.trim()) && styles.buttonDisabled,
                    pressed && !busy && styles.pressed,
                  ]}
                  onPress={onSendCode}
                  disabled={busy || !email.trim()}
                  accessibilityRole="button">
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryButtonText}>{t('sendCode')}</Text>
                      <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
                    </>
                  )}
                </Pressable>
                <Pressable onPress={() => setUsePassword(true)} disabled={busy} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.link}>{t('usePasswordInstead')}</Text>
                </Pressable>
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder={t('codePlaceholder')}
                  placeholderTextColor="#A39A94"
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  value={code}
                  onChangeText={setCode}
                  editable={!busy}
                  accessibilityLabel="Email verification code"
                />
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    (busy || !code.trim()) && styles.buttonDisabled,
                    pressed && !busy && styles.pressed,
                  ]}
                  onPress={onVerify}
                  disabled={busy || !code.trim()}
                  accessibilityRole="button">
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryButtonText}>{t('signIn')}</Text>
                      <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
                    </>
                  )}
                </Pressable>
                <Pressable
                  onPress={() => {
                    setCodeSent(false);
                    setCode('');
                  }}
                  disabled={busy}
                  hitSlop={8}
                  accessibilityRole="button">
                  <Text style={styles.link}>{t('useDifferentEmail')}</Text>
                </Pressable>
              </>
            )}

          </View>
        )}

        {!signedInAsOwner && (
          <Pressable
            style={({ pressed }) => [pressed && styles.pressed]}
            onPress={() => router.push('/owner-register')}
            disabled={busy}
            accessibilityRole="button">
            <Text style={styles.link}>{owner('ownerCreateAccount')}</Text>
          </Pressable>
        )}

        {auth.error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={18} color="#B42318" />
            <Text style={styles.error}>{t('somethingWentWrong')}</Text>
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.backToUser, pressed && styles.backToUserPressed]}
          onPress={onContinueToUserMode}
          disabled={busy}
          accessibilityRole="button">
          <Ionicons name="arrow-back" size={17} color={ACCENT} />
          <Text style={styles.backToUserText}>{t('backToUserModeContinueGuest')}</Text>
        </Pressable>

        <Text style={styles.footerNote}>
          MUKJI · Restaurant information made clearer
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF9F5' },
  page: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
    gap: 20,
  },
  brandHeader: { alignItems: 'center', paddingHorizontal: 10, gap: 7 },
  brandIcon: {
    width: 62,
    height: 62,
    borderRadius: 19,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  brandName: { color: INK, fontSize: 21, fontWeight: '900', letterSpacing: 2.2 },
  brandEyebrow: { color: ACCENT, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
  heroTitle: {
    color: INK,
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 13,
  },
  heroDescription: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 320,
  },
  loadingCard: {
    minHeight: 190,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: 20,
    gap: 15,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7E1',
    shadowColor: '#171717',
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 2,
  },
  cardHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardHeadingIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFF0E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeadingCopy: { flex: 1, gap: 3 },
  cardTitle: { color: INK, fontSize: 17, fontWeight: '800' },
  cardHint: { color: MUTED, fontSize: 12, lineHeight: 18 },
  description: { color: MUTED, fontSize: 13, lineHeight: 20 },
  progressRow: { flexDirection: 'row', gap: 6 },
  progressSegment: { flex: 1, height: 4, borderRadius: 4, backgroundColor: '#EFE7E1' },
  progressActive: { backgroundColor: ACCENT },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: '#E2DAD3',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 15,
    color: INK,
    backgroundColor: '#FFFFFF',
  },
  inputDisabled: { backgroundColor: '#F3EEEA', color: MUTED },
  primaryButton: {
    minHeight: 52,
    paddingHorizontal: 17,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  buttonDisabled: { opacity: 0.48 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  secondaryButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#E2DAD3',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: { color: INK, fontSize: 14, fontWeight: '700' },
  link: { color: ACCENT, textAlign: 'center', fontSize: 13, fontWeight: '700', padding: 5 },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#E9F7F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFF6F0',
  },
  infoText: { flex: 1, color: '#4A4440', fontSize: 13, lineHeight: 19 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF3F2',
  },
  error: { flex: 1, color: '#B42318', fontSize: 13, lineHeight: 19 },
  backToUser: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 10,
  },
  backToUserPressed: { opacity: 0.7 },
  backToUserText: { color: ACCENT, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  footerNote: { color: '#A39A94', fontSize: 11, textAlign: 'center', letterSpacing: 0.3 },
});
