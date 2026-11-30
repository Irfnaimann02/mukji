import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import { getAppMode, setAppMode, type AppMode } from '@/data/app-mode';
import { useAuth } from '@/hooks/use-auth';
import { useTranslation } from '@/hooks/use-translation';
import { signOutAndReturnToWelcome } from '@/logic/session-service';
import { showAlert } from '@/components/show-alert';
import { userMessage } from '@/logic/user-error';

// Account state and actions, shared by the compact account card on the Profile tab
// and the Account settings screen. The logic is the same as the old account-card.tsx.
export function useAccount() {
  const auth = useAuth();
  const router = useRouter();
  const { t } = useTranslation();
  // Bug list 7: these screens (Profile tab, Account) only exist in User Mode, but the
  // label used to come from the saved preference, read late and sometimes stale (left the
  // owner portal without switching, or switched on another device). Then the button said
  // "Switch to user mode" and tapping it went nowhere. Here we are always in User Mode.
  const mode: AppMode = 'user';
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    let alive = true;
    getAppMode()
      .then(async (saved) => {
        // Being here means User Mode: fix a stale saved "business" so the next app
        // start does not jump into the owner portal unexpectedly.
        if (alive && auth.ready && saved === 'business') await setAppMode('user');
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [auth.ready, auth.user?.id]);

  async function switchMode() {
    if (switching) return; // a double tap must not push two screens
    if (auth.user === null || auth.isAnonymous) {
      // Do not mark a guest as being in Business Mode. Let them authenticate,
      // with an explicit route back to the regular app if they cancel.
      router.push('/owner-login');
      return;
    }
    setSwitching(true);
    try {
      await setAppMode('business');
      router.replace('/owner');
    } catch (error) {
      showAlert(t('couldNotContinue'), userMessage(error, t('pleaseTryAgain'), t));
    } finally {
      setSwitching(false);
    }
  }

  async function leaveAccount() {
    try {
      await signOutAndReturnToWelcome();
      router.replace('/');
    } catch (error) {
      showAlert(
        t('couldNotLogOut'),
        userMessage(error, t('pleaseTryAgain'), t),
      );
    }
  }

  const guest = auth.isAnonymous || auth.user === null;

  function confirmSignOut() {
    showAlert(
      t('signOutQuestion'),
      guest ? t('endGuestAndReturnWelcome') : t('signOutAndReturnWelcome'),
      [
        { text: t('cancel'), style: 'cancel' },
        // #119: ending a guest session removes the guest's food profile, favourites and
        // searches from the phone. Logging in by email instead copies them to the account.
        ...(guest ? [{ text: t('logInButton'), onPress: () => router.push('/user-login') }] : []),
        {
          text: t('signOut'),
          style: 'destructive',
          onPress: () => void leaveAccount(),
        },
      ],
    );
  }

  return {
    guest,
    initial: guest ? 'G' : (auth.email?.[0]?.toUpperCase() ?? 'M'),
    displayName: guest ? t('guestAccount') : (auth.email ?? t('mukjiMember')),
    mode,
    modeLabel: t('userMode'),
    statusLabel: guest ? t('guestStatus') : t('memberStatus'),
    switchMode,
    switchLabel: t('switchToBusinessMode'),
    switchDescription: t('manageRestaurantWithMukji'),
    switching,
    confirmSignOut,
    signOutDescription: guest ? t('endGuestSessionReturnWelcome') : t('signOutOfMukjiAccount'),
  };
}
