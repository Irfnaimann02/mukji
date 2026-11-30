// Where "Switch to Business Mode" goes from the user app's account screens.
// A guest must sign in as a partner first; nobody is marked as being in Business Mode
// before that. The account screens are only in the user app, so they never offer
// "Switch to User Mode" (the Owner Portal has its own button for that).
export function accountSwitchTarget(guest: boolean): '/owner-login' | '/owner' {
  return guest ? '/owner-login' : '/owner';
}
