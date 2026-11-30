import { useRouter } from 'expo-router';

import { setAppMode, type AppMode } from '@/data/app-mode';
import { accountSwitchTarget } from '@/logic/account-mode';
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
  // The account card and Account screen only exist in the user app (the Owner Portal has
  // its own More tab), so here you are always in User Mode. Before, this was read from the
  // saved mode, which is shared with your other devices and reloaded while the Owner Portal
  // was open, so the user app could say "Business Mode · Switch to User Mode".
  const mode: AppMode = 'user';

  async function switchMode() {
    if (accountSwitchTarget(auth.user === null || auth.isAnonymous) === '/owner-login') {
      // Do not mark a guest as being in Business Mode. Let them authenticate,
      // with an explicit route back to the regular app if they cancel.
      router.push('/owner-login');
      return;
    }
    await setAppMode('business');
    router.replace('/owner');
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
    confirmSignOut,
    signOutDescription: guest ? t('endGuestSessionReturnWelcome') : t('signOutOfMukjiAccount'),
  };
}
