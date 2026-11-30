import {
  closeRestaurantAsOwner,
  fetchMyTeamOwnerAccess,
  fetchOwnerDocumentUrl,
  fetchPendingOwnerApplications,
  openRestaurantAsOwner,
  approveNewRestaurant,
  reviewOwnerApplication,
  TeamOwnerError,
  type PendingOwnerApplication,
  type TeamOwnerAccess,
  type TeamOwnerErrorCode,
} from '@/data/team-owner-repository';
import type { TranslationKey } from '@/i18n/translations';

// #118: the team's owner tools screen. Checks what the team typed before it goes to
// the database (043 checks again), and turns error codes into messages.

export type ReviewProblem = 'reason_required' | 'restaurant_required' | 'message_too_long';
export type NewRestaurantProblem = 'location_invalid' | 'food_type_invalid' | 'message_too_long';

export const NEW_RESTAURANT_FOOD_TYPES = ['korean', 'chicken', 'noodles', 'cafe', 'halal', 'other'] as const;
export type NewRestaurantFoodType = (typeof NEW_RESTAURANT_FOOD_TYPES)[number];

// 051: the map position the team typed for a brand-new restaurant. Accepts "37.2967" or
// "37,2967" and a pasted "37.2967, 126.836" pair in the latitude box. South Korea only,
// which also catches latitude and longitude typed the wrong way round.
export function parseMapPosition(latText: string, lngText: string): { lat: number; lng: number } | null {
  let latPart = latText.trim();
  let lngPart = lngText.trim();
  const pair = /^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/.exec(latPart);
  if (pair && !lngPart) {
    latPart = pair[1];
    lngPart = pair[2];
  }
  const lat = Number(latPart.replace(',', '.'));
  const lng = Number(lngPart.replace(',', '.'));
  if (!latPart || !lngPart || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 33 || lat > 39 || lng < 124 || lng > 132) return null;
  return { lat, lng };
}

export function newRestaurantProblem(
  latText: string,
  lngText: string,
  foodType: string | null,
  message: string,
): NewRestaurantProblem | null {
  if (message.trim().length > MAX_MESSAGE_LENGTH) return 'message_too_long';
  if (!parseMapPosition(latText, lngText)) return 'location_invalid';
  if (!foodType || !(NEW_RESTAURANT_FOOD_TYPES as readonly string[]).includes(foodType)) return 'food_type_invalid';
  return null;
}

export const MIN_REASON_LENGTH = 5;
export const MAX_MESSAGE_LENGTH = 500;

// What is wrong with this decision, if anything.
// Reject: a reason the owner will read. Approve a new restaurant: a listing to link to.
export function reviewProblem(
  application: Pick<PendingOwnerApplication, 'applicationType'>,
  approve: boolean,
  message: string,
  restaurantId: string | null,
): ReviewProblem | null {
  const text = message.trim();
  if (text.length > MAX_MESSAGE_LENGTH) return 'message_too_long';
  if (!approve) return text.length < MIN_REASON_LENGTH ? 'reason_required' : null;
  if (application.applicationType === 'new' && !restaurantId) return 'restaurant_required';
  return null;
}

// The restaurant a decision would link the owner to (null = not chosen yet).
export function approvalTarget(
  application: Pick<PendingOwnerApplication, 'applicationType' | 'existingRestaurantId'>,
  pickedRestaurantId: string | null,
): string | null {
  return application.applicationType === 'claim' ? application.existingRestaurantId : pickedRestaurantId;
}

// The name to show for an application in the list.
export function applicationTitle(application: PendingOwnerApplication): string {
  if (application.applicationType === 'claim') {
    return application.existingRestaurantNameKo ?? application.existingRestaurantId ?? '';
  }
  return application.restaurantNameKo || application.restaurantNameEn || '';
}

const ERROR_TEXT: Record<TeamOwnerErrorCode | ReviewProblem | NewRestaurantProblem, TranslationKey> = {
  team_only: 'teamOwnerErrorTeamOnly',
  application_not_pending: 'teamOwnerErrorNotPending',
  reason_required: 'teamOwnerErrorReason',
  restaurant_required: 'teamOwnerErrorRestaurant',
  restaurant_not_found: 'teamOwnerErrorRestaurantNotFound',
  claim_restaurant_mismatch: 'teamOwnerErrorUnknown',
  message_too_long: 'teamOwnerErrorTooLong',
  not_new_application: 'teamOwnerErrorUnknown',
  location_invalid: 'teamOwnerErrorLocation',
  food_type_invalid: 'teamOwnerErrorFoodType',
  restaurant_exists: 'teamOwnerErrorRestaurantExists',
  unknown: 'teamOwnerErrorUnknown',
};

export function teamOwnerErrorKey(error: unknown): TranslationKey {
  if (error instanceof TeamOwnerError) return ERROR_TEXT[error.code];
  if (typeof error === 'string' && error in ERROR_TEXT) return ERROR_TEXT[error as ReviewProblem | NewRestaurantProblem];
  return 'teamOwnerErrorUnknown';
}

export function loadPendingOwnerApplications(): Promise<PendingOwnerApplication[]> {
  return fetchPendingOwnerApplications();
}

export async function decideOwnerApplication(
  application: PendingOwnerApplication,
  approve: boolean,
  message: string,
  pickedRestaurantId: string | null,
): Promise<void> {
  const target = approvalTarget(application, pickedRestaurantId);
  const problem = reviewProblem(application, approve, message, target);
  if (problem) throw new TeamOwnerError(problem);
  // a claim always goes to the restaurant they picked, so don't send another id
  await reviewOwnerApplication(
    application.id,
    approve,
    message,
    approve && application.applicationType === 'new' ? target : null,
  );
}

export function ownerDocumentUrl(storagePath: string): Promise<string> {
  return fetchOwnerDocumentUrl(storagePath);
}

export function loadMyTeamOwnerAccess(): Promise<TeamOwnerAccess[]> {
  return fetchMyTeamOwnerAccess();
}

export function openAsOwner(restaurantId: string): Promise<void> {
  return openRestaurantAsOwner(restaurantId);
}

export function closeAsOwner(restaurantId: string): Promise<void> {
  return closeRestaurantAsOwner(restaurantId);
}

// 051: create the restaurant from the application and approve it in one step.
export async function createAndApproveNewRestaurant(
  application: Pick<PendingOwnerApplication, 'id' | 'applicationType'>,
  latText: string,
  lngText: string,
  foodType: string | null,
  message: string,
): Promise<string> {
  if (application.applicationType !== 'new') throw new TeamOwnerError('not_new_application');
  const problem = newRestaurantProblem(latText, lngText, foodType, message);
  if (problem) throw new TeamOwnerError(problem);
  const position = parseMapPosition(latText, lngText)!;
  return approveNewRestaurant({ applicationId: application.id, ...position, foodType: foodType!, message });
}
