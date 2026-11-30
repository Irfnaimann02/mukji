import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  accountHasPassword,
  isValidEmail,
  sendEmailCode,
  signInWithEmailPassword,
  verifyEmailCode,
} from '@/data/auth';
import { setAppMode } from '@/data/app-mode';
import { useTranslation } from '@/hooks/use-translation';
import { SetPasswordPrompt } from '@/components/set-password-prompt';
import { showAlert } from '@/components/show-alert';
import { userMessage } from '@/logic/user-error';

export default function UserLoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  // Item 9: log in with a password instead of a code, and offer to set one after a code login.
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [offerPassword, setOfferPassword] = useState(false);

  async function finish() {
    await setAppMode('user');
    router.replace('/(tabs)/home');
  }

  async function logInWithPassword() {
    if (!isValidEmail(email)) {
      showAlert(t('checkYourEmail'), t('validEmailAddress'));
      return;
    }
    if (!password) {
      showAlert(t('couldNotSignIn'), t('errorWrongPassword'));
      return;
    }
    setBusy(true);
    try {
      await signInWithEmailPassword(email, password);
      setPassword('');
      await finish();
    } catch (error) {
      showAlert(t('couldNotSignIn'), userMessage(error, t('pleaseTryAgain'), t));
    } finally {
      setBusy(false);
    }
  }

  async function sendCode() {
    if (!isValidEmail(email)) {
      showAlert(t('checkYourEmail'), t('validEmailAddress'));
      return;
    }
    setBusy(true);
    try {
      await sendEmailCode(email);
      setCodeSent(true);
    } catch (error) {
      showAlert(t('couldNotSendCode'), userMessage(error, t('pleaseTryAgain'), t));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    if (!/^\d{6,10}$/.test(code.trim())) {
      showAlert(t('checkYourCode'), t('enterEmailCode'));
      return;
    }
    setBusy(true);
    try {
      const user = await verifyEmailCode(email, code);
      if (accountHasPassword(user)) await finish();
      else setOfferPassword(true);
    } catch (error) {
      showAlert(t('couldNotSignIn'), userMessage(error, t('pleaseTryAgain'), t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: t('userAccountTitle'), headerShown: true }} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.icon}><Ionicons name="person-outline" size={30} color="#F15A3B" /></View>
        <Text style={styles.title}>{t('userSignUpLoginTitle')}</Text>
        <Text style={styles.description}>{t('userSignUpLoginDescription')}</Text>
        {offerPassword ? (
          <SetPasswordPrompt email={email} onDone={() => void finish()} />
        ) : !codeSent ? (
          <>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" editable={!busy} />
            {usePassword ? (
              <>
                <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder={t('passwordPlaceholder')} secureTextEntry autoCapitalize="none" autoCorrect={false} textContentType="password" autoComplete="current-password" editable={!busy} onSubmitEditing={() => void logInWithPassword()} />
                <Pressable style={styles.button} onPress={() => void logInWithPassword()} disabled={busy}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('logInButton')}</Text>}
                </Pressable>
              </>
            ) : (
              <Pressable style={styles.button} onPress={() => void sendCode()} disabled={busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('sendVerificationCode')}</Text>}
              </Pressable>
            )}
            <Pressable onPress={() => setUsePassword((v) => !v)} disabled={busy} style={styles.textButton}>
              <Text style={styles.link}>{usePassword ? t('useCodeInstead') : t('usePasswordInstead')}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.description}>{t('emailCodeSent', { email })}</Text>
            <TextInput style={styles.input} value={code} onChangeText={setCode} placeholder={t('verificationCodePlaceholder')} keyboardType="number-pad" editable={!busy} />
            <Pressable style={styles.button} onPress={() => void verifyCode()} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('verifyAndContinue')}</Text>}
            </Pressable>
            <Pressable onPress={() => setCodeSent(false)} disabled={busy} style={styles.textButton}><Text style={styles.link}>{t('useDifferentEmail')}</Text></Pressable>
          </>
        )}
        {!offerPassword && <Pressable onPress={() => router.replace('/')} style={styles.textButton}><Text style={styles.link}>{t('backToAccountTypeSelection')}</Text></Pressable>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9F5' },
  page: { flexGrow: 1, padding: 22, justifyContent: 'center', gap: 14 },
  icon: { alignSelf: 'center', width: 62, height: 62, borderRadius: 19, backgroundColor: '#FCEDE6', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#1E1E1E', fontSize: 23, fontWeight: '800', textAlign: 'center' },
  description: { color: '#6B6460', lineHeight: 21, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#D9CFC7', borderRadius: 11, padding: 14, backgroundColor: '#fff', fontSize: 16 },
  button: { minHeight: 49, borderRadius: 11, backgroundColor: '#F15A3B', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '800' },
  textButton: { alignItems: 'center', padding: 8 },
  link: { color: '#F15A3B', fontWeight: '700' },
  error: { color: '#b3261e' },
});
