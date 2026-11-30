import { describe, expect, test } from '@jest/globals';

import { accountSwitchTarget } from '@/logic/account-mode';

describe('Switch to Business Mode from the user app', () => {
  test('a signed-in member goes straight to the Owner Portal', () => {
    expect(accountSwitchTarget(false)).toBe('/owner');
  });

  test('a guest signs in as a partner first', () => {
    expect(accountSwitchTarget(true)).toBe('/owner-login');
  });
});
