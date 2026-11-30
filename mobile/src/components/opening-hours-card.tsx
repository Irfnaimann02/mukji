import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '@/hooks/use-translation';
import {
  dayKeyOf,
  dayShortLabel,
  dayStatus,
  hasOpeningInfo,
  weekSchedule,
  type OpeningInfo,
} from '@/logic/opening-hours';

// Restaurant page: "Open today · 11:00–21:00" or "Closed today", tap for the week.
// Places without owner-set hours say so plainly instead of guessing.
export function OpeningHoursCard({ info, now = new Date() }: { info: OpeningInfo; now?: Date }) {
  const { t, language } = useTranslation();
  const [open, setOpen] = useState(false);

  if (!hasOpeningInfo(info)) {
    return (
      <View style={styles.row}>
        <Ionicons name="time-outline" size={16} color="#857C76" />
        <Text style={styles.muted}>{t('hoursNotListed')}</Text>
      </View>
    );
  }

  const today = dayStatus(info, now);
  const todayKey = dayKeyOf(now);
  const todayText =
    today.kind === 'closed'
      ? t('closedToday')
      : today.kind === 'open'
        ? t('openTodayHours', { open: today.open, close: today.close })
        : t('hoursTodayNotListed');

  return (
    <View style={styles.card}>
      <Pressable
        style={styles.row}
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${todayText}. ${t('openingHours')}`}>
        <Ionicons name="time-outline" size={16} color={today.kind === 'closed' ? '#B3261E' : '#2E7D32'} />
        <Text style={[styles.today, today.kind === 'closed' ? styles.closed : today.kind === 'open' ? styles.openText : styles.muted]}>
          {todayText}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#857C76" />
      </Pressable>
      {open ? (
        <View style={styles.week}>
          {weekSchedule(info).map(({ day, status }) => (
            <View key={day} style={styles.weekRow}>
              <Text style={[styles.weekDay, day === todayKey && styles.bold]}>{dayShortLabel(day, language)}</Text>
              <Text style={[styles.weekHours, status.kind === 'closed' && styles.closed, day === todayKey && styles.bold]}>
                {status.kind === 'closed'
                  ? t('closedDay')
                  : status.kind === 'open'
                    ? `${status.open}–${status.close}`
                    : t('hoursNotSet')}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  today: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
  openText: { color: '#2E7D32' },
  closed: { color: '#B3261E', fontWeight: '700' },
  muted: { color: '#857C76', fontSize: 13 },
  week: { backgroundColor: '#FAF7F4', borderRadius: 10, padding: 10, gap: 4 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: { color: '#4A4440', fontSize: 13, width: 48 },
  weekHours: { color: '#4A4440', fontSize: 13 },
  bold: { fontWeight: '700', color: '#1E1E1E' },
});
