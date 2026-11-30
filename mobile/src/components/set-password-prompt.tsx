import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { showAlert } from '@/components/show-alert';
import { MIN_PASSWORD_LENGTH, setAccountPassword } from '@/data/auth';
import { useTranslation } from '@/hooks/use-translation';
import { userMessage } from '@/logic/user-error';

// Item 9: shown once right after an email-code login, for accounts with no password yet.
// Saving lets the next login use email + password instead of a new code.
export function SetPasswordPrompt({
  email,
  onDone,
  accent = '#F15A3B',
}: {
  email: string;
  onDone: () => void;
  accent?: string; // the owner portal uses its own orange
}) {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (password.length < MIN_PASSWORD_LENGTH) {
      showAlert(t('couldNotSavePassword'), t('passwordTooShort'));
      return;
    }
    setBusy(true);
    try {
      await setAccountPassword(password);
      onDone();
    } catch (error) {
      showAlert(t('couldNotSavePassword'), userMessage(error, t('pleaseTryAgain'), t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.box}>
      <View style={styles.icon}>
        <Ionicons name="key-outline" size={26} color={accent} />
      </View>
      <Text style={styles.title}>{t('setPasswordTitle')}</Text>
      <Text style={styles.description}>{t('setPasswordDescription', { email: email.trim().toLowerCase() })}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder={t('newPasswordPlaceholder')}
          placeholderTextColor="#A39A94"
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          autoComplete="new-password"
          editable={!busy}
          accessibilityLabel={t('newPasswordPlaceholder')}
        />
        <Pressable onPress={() => setVisible((v) => !v)} hitSlop={8} style={styles.eye} accessibilityRole="button">
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color="#6B6460" />
        </Pressable>
      </View>
      <Pressable style={[styles.button, { backgroundColor: accent }, busy && styles.disabled]} onPress={() => void save()} disabled={busy} accessibilityRole="button">
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{t('savePassword')}</Text>}
      </Pressable>
      <Pressable onPress={onDone} disabled={busy} style={styles.textButton} accessibilityRole="button">
        <Text style={[styles.link, { color: accent }]}>{t('notNow')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 14 },
  icon: { alignSelf: 'center', width: 58, height: 58, borderRadius: 18, backgroundColor: '#FCEDE6', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#1E1E1E', fontSize: 21, fontWeight: '800', textAlign: 'center' },
  description: { color: '#6B6460', lineHeight: 21, textAlign: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#D9CFC7', borderRadius: 11, backgroundColor: '#fff' },
  input: { flex: 1, padding: 14, fontSize: 16 },
  eye: { paddingHorizontal: 14 },
  button: { minHeight: 49, borderRadius: 11, backgroundColor: '#F15A3B', alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '800' },
  textButton: { alignItems: 'center', padding: 8 },
  link: { color: '#F15A3B', fontWeight: '700' },
});
