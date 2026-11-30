import { describe, expect, test } from '@jest/globals';

import { currentStep, onboardingSteps } from '@/logic/owner-onboarding-steps';

const states = (input: Parameters<typeof onboardingSteps>[0]) => onboardingSteps(input).map((step) => step.state);

describe('owner sign-up steps', () => {
  test('a new owner starts at step 1; step 2 is locked until business details are saved', () => {
    const input = { business: null, documentCount: 0, restaurant: null };
    expect(states(input)).toEqual(['todo', 'locked', 'locked']);
    expect(currentStep(onboardingSteps(input))).toBe('business');
  });

  test('business saved but no document yet: step 1 is not finished, step 2 can start', () => {
    const input = { business: { status: 'draft' as const }, documentCount: 0, restaurant: null };
    expect(states(input)).toEqual(['inProgress', 'todo', 'locked']);
    expect(currentStep(onboardingSteps(input))).toBe('business');
  });

  test('document uploaded: step 2 is next', () => {
    const input = { business: { status: 'draft' as const }, documentCount: 1, restaurant: null };
    expect(states(input)).toEqual(['done', 'todo', 'locked']);
    expect(currentStep(onboardingSteps(input))).toBe('restaurant');
  });

  test('restaurant application saved as a draft is in progress', () => {
    const input = { business: { status: 'draft' as const }, documentCount: 1, restaurant: { status: 'draft' as const } };
    expect(states(input)).toEqual(['done', 'inProgress', 'locked']);
  });

  test('submitted: the team is checking, nothing for the owner to do', () => {
    const input = { business: { status: 'submitted' as const }, documentCount: 1, restaurant: { status: 'submitted' as const } };
    expect(states(input)).toEqual(['done', 'done', 'waiting']);
    expect(currentStep(onboardingSteps(input))).toBeNull();
  });

  test('rejected shows the team message and becomes the step to act on', () => {
    const steps = onboardingSteps({
      business: { status: 'submitted' },
      documentCount: 1,
      restaurant: { status: 'rejected', reviewMessage: ' The document is not readable ' },
    });
    expect(steps[2]).toEqual({ key: 'review', state: 'rejected', message: 'The document is not readable' });
    expect(currentStep(steps)).toBe('review');
  });

  test('approved: all done', () => {
    expect(states({ business: { status: 'approved' }, documentCount: 1, restaurant: { status: 'approved' } })).toEqual([
      'done',
      'done',
      'done',
    ]);
  });
});
