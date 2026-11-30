import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { OwnerPortalColors, OwnerPortalRadii } from '@/constants/owner-portal-theme';
import { listOwnerBusinessDocuments, loadLatestOwnerBusinessApplication } from '@/data/owner-business-repository';
import { loadOwnerRestaurantApplication } from '@/data/owner-restaurant-application-repository';
import { useTranslation } from '@/hooks/use-translation';
import type { OwnerPortalTranslationKey } from '@/i18n/translations';
import {
  currentStep,
  onboardingSteps,
  type OnboardingInput,
  type OnboardingStep,
  type OnboardingStepKey,
} from '@/logic/owner-onboarding-steps';

const STEP_TEXT: Record<OnboardingStepKey, { title: OwnerPortalTranslationKey; hint: OwnerPortalTranslationKey }> = {
  business: { title: 'ownerStepBusinessTitle', hint: 'ownerStepBusinessHint' },
  restaurant: { title: 'ownerStepRestaurantTitle', hint: 'ownerStepRestaurantHint' },
  review: { title: 'ownerStepReviewTitle', hint: 'ownerStepReviewHint' },
};

const ROUTE: Partial<Record<OnboardingStepKey, '/owner-business' | '/owner-restaurant-application'>> = {
  business: '/owner-business',
  restaurant: '/owner-restaurant-application',
  review: '/owner-restaurant-application', // shows the team's message and the status
};

// Owner Portal before approval: the sign-up as three numbered steps with their status,
// instead of two unordered buttons. Reloads when the owner comes back from a step.
export function OwnerOnboardingSteps() {
  const router = useRouter();
  const { owner } = useTranslation();
  const [input, setInput] = useState<OnboardingInput | null>(null);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        try {
          const { application } = await loadLatestOwnerBusinessApplication();
          const [documents, restaurant] = application
            ? await Promise.all([listOwnerBusinessDocuments(application.id), loadOwnerRestaurantApplication(application.id)])
            : [[], null];
          if (!active) return;
          setInput({
            business: application ? { status: application.status } : null,
            documentCount: documents.length,
            restaurant: restaurant ? { status: restaurant.status, reviewMessage: restaurant.reviewMessage } : null,
          });
          setFailed(false);
        } catch {
          if (active) setFailed(true);
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  if (!input) {
    return failed ? (
      <Text style={styles.muted}>{owner('ownerStepLoadFailed')}</Text>
    ) : (
      <ActivityIndicator color={OwnerPortalColors.orange} />
    );
  }

  const steps = onboardingSteps(input);
  const highlight = currentStep(steps);

  return (
    <View style={styles.root}>
      <Text style={styles.title}>{owner('ownerStepsTitle')}</Text>
      <Text style={styles.muted}>{owner('ownerStepsIntro')}</Text>
      {steps.map((step, index) => (
        <StepCard
          key={step.key}
          step={step}
          number={index + 1}
          highlighted={step.key === highlight}
          onOpen={ROUTE[step.key] ? () => router.push(ROUTE[step.key]!) : undefined}
        />
      ))}
    </View>
  );
}

function StepCard({
  step,
  number,
  highlighted,
  onOpen,
}: {
  step: OnboardingStep;
  number: number;
  highlighted: boolean;
  onOpen?: () => void;
}) {
  const { owner } = useTranslation();
  const text = STEP_TEXT[step.key];
  const done = step.state === 'done';
  const locked = step.state === 'locked';
  const bad = step.state === 'rejected' || step.state === 'needsInfo';

  const status =
    step.state === 'done'
      ? owner('ownerStepDone')
      : step.state === 'locked'
        ? owner('ownerStepLocked', { number: number - 1 })
        : step.state === 'waiting'
          ? owner('ownerStepWaiting')
          : step.state === 'needsInfo'
            ? owner('ownerStepNeedsInfo')
            : step.state === 'rejected'
              ? owner('ownerStepRejected')
              : step.key === 'business' && step.state === 'inProgress'
                ? owner('ownerStepBusinessNeedsDocument')
                : step.state === 'inProgress'
                  ? owner('ownerStepInProgress')
                  : owner('ownerStepTodo');

  // The review step is not something to open unless the team answered.
  const canOpen = Boolean(onOpen) && !locked && !(step.key === 'review' && (step.state === 'waiting' || done));
  const action = done ? owner('ownerStepView') : bad ? owner('ownerStepSeeMessage') : step.state === 'inProgress' ? owner('ownerStepContinue') : owner('ownerStepStart');

  return (
    <View style={[styles.card, highlighted && styles.cardHighlighted, locked && styles.cardLocked]}>
      <View style={styles.cardTop}>
        <View style={[styles.number, done && styles.numberDone, highlighted && styles.numberHighlighted]}>
          {done ? (
            <Ionicons name="checkmark" size={16} color="#fff" />
          ) : (
            <Text style={[styles.numberText, highlighted && styles.numberTextOn]}>{number}</Text>
          )}
        </View>
        <View style={styles.flex}>
          <Text style={styles.cardTitle}>{owner(text.title)}</Text>
          <Text style={styles.muted}>{owner(text.hint)}</Text>
        </View>
      </View>
      <Text style={[styles.status, done && styles.statusDone, bad && styles.statusBad, step.state === 'waiting' && styles.statusWaiting]}>
        {status}
      </Text>
      {step.message ? <Text style={styles.message}>{owner('ownerStepTeamMessage', { message: step.message })}</Text> : null}
      {canOpen ? (
        <Pressable
          style={[styles.button, !highlighted && styles.buttonSecondary]}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`${owner(text.title)}: ${action}`}>
          <Text style={[styles.buttonText, !highlighted && styles.buttonTextSecondary]}>{action}</Text>
          <Ionicons name="chevron-forward" size={16} color={highlighted ? '#fff' : OwnerPortalColors.orange} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  flex: { flex: 1, gap: 2 },
  title: { color: OwnerPortalColors.ink, fontSize: 17, fontWeight: '800' },
  muted: { color: OwnerPortalColors.muted, fontSize: 12, lineHeight: 17 },
  card: {
    backgroundColor: '#fff',
    borderRadius: OwnerPortalRadii.lg,
    borderWidth: 1,
    borderColor: OwnerPortalColors.border,
    padding: 14,
    gap: 9,
  },
  cardHighlighted: { borderColor: OwnerPortalColors.orange, borderWidth: 2 },
  cardLocked: { opacity: 0.55 },
  cardTop: { flexDirection: 'row', gap: 11, alignItems: 'flex-start' },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: OwnerPortalColors.orangeTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberHighlighted: { backgroundColor: OwnerPortalColors.orange },
  numberDone: { backgroundColor: OwnerPortalColors.success },
  numberText: { color: OwnerPortalColors.orange, fontWeight: '800' },
  numberTextOn: { color: '#fff' },
  cardTitle: { color: OwnerPortalColors.ink, fontSize: 14, fontWeight: '800' },
  status: { color: OwnerPortalColors.inkSoft, fontSize: 12, fontWeight: '700' },
  statusDone: { color: OwnerPortalColors.success },
  statusBad: { color: OwnerPortalColors.danger },
  statusWaiting: { color: '#8a5a00' },
  message: { color: OwnerPortalColors.danger, fontSize: 12, backgroundColor: '#fdecea', borderRadius: 8, padding: 8 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: OwnerPortalColors.orange,
    borderRadius: OwnerPortalRadii.md,
    paddingVertical: 10,
  },
  buttonSecondary: { backgroundColor: OwnerPortalColors.orangeTint },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  buttonTextSecondary: { color: OwnerPortalColors.orange },
});
