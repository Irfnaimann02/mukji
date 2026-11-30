// Owner sign-up as three numbered steps, so a new owner always knows what to do next.
// Before, the portal showed "Business information & documents" and "Restaurant application"
// as two equal buttons with no order, and nothing said what happened after submitting.

export type OnboardingStepKey = 'business' | 'restaurant' | 'review';

export type OnboardingStepState =
  | 'todo' // can start now
  | 'inProgress' // started, something is missing
  | 'done'
  | 'locked' // an earlier step comes first
  | 'waiting' // the Mukji team is checking
  | 'needsInfo' // the team asked for more
  | 'rejected';

export type OnboardingStep = { key: OnboardingStepKey; state: OnboardingStepState; message?: string };

type ApplicationStatus = 'draft' | 'submitted' | 'under_review' | 'needs_information' | 'approved' | 'rejected';

export type OnboardingInput = {
  business: { status: ApplicationStatus } | null; // saved business details, if any
  documentCount: number; // uploaded supporting documents
  restaurant: { status: ApplicationStatus; reviewMessage?: string } | null;
};

export function onboardingSteps(input: OnboardingInput): OnboardingStep[] {
  const { business, documentCount, restaurant } = input;

  // 1. Business details + at least one document (saving comes first, then the upload).
  const businessState: OnboardingStepState = !business ? 'todo' : documentCount > 0 ? 'done' : 'inProgress';

  // 2. Restaurant application: needs saved business details (the app enforces the same).
  let restaurantState: OnboardingStepState;
  if (!business) restaurantState = 'locked';
  else if (!restaurant) restaurantState = 'todo';
  else if (restaurant.status === 'draft') restaurantState = 'inProgress';
  else restaurantState = 'done';

  // 3. The Mukji team's review (Team tools, SQL 043).
  const message = restaurant?.reviewMessage?.trim() || undefined;
  let review: OnboardingStep;
  if (!restaurant || restaurant.status === 'draft') review = { key: 'review', state: 'locked' };
  else if (restaurant.status === 'approved') review = { key: 'review', state: 'done' };
  else if (restaurant.status === 'rejected') review = { key: 'review', state: 'rejected', message };
  else if (restaurant.status === 'needs_information') review = { key: 'review', state: 'needsInfo', message };
  else review = { key: 'review', state: 'waiting' };

  return [
    { key: 'business', state: businessState },
    { key: 'restaurant', state: restaurantState },
    review,
  ];
}

// The step to highlight: the first one the owner can act on.
export function currentStep(steps: OnboardingStep[]): OnboardingStepKey | null {
  const actionable = steps.find((step) => ['todo', 'inProgress', 'needsInfo', 'rejected'].includes(step.state));
  return actionable?.key ?? null;
}
