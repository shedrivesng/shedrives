import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

type Props = {
  // Currently selected day (time component ignored here).
  selected: Date;
  onSelect: (date: Date) => void;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function CalendarPicker({ selected, onSelect }: Props) {
  const today = startOfDay(new Date());
  const [view, setView] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Don't allow paging to a month entirely before the current one.
  const canGoBack = year > today.getFullYear() || (year === today.getFullYear() && month > today.getMonth());

  const changeMonth = (delta: number) => setView(new Date(year, month + delta, 1));

  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.monthLabel}>
          {MONTHS[month]} {year}
        </Text>
        <View style={styles.navRow}>
          <Pressable
            onPress={() => canGoBack && changeMonth(-1)}
            hitSlop={6}
            style={[styles.navBtn, !canGoBack && styles.navBtnDisabled]}
            disabled={!canGoBack}>
            <Ionicons name="chevron-back" size={18} color={canGoBack ? Colors.black : Colors.inactiveDot} />
          </Pressable>
          <Pressable onPress={() => changeMonth(1)} hitSlop={6} style={styles.navBtn}>
            <Ionicons name="chevron-forward" size={18} color={Colors.black} />
          </Pressable>
        </View>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((w, i) => (
          <Text key={i} style={styles.weekday}>
            {w}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((date, i) => {
          if (!date) return <View key={`b${i}`} style={styles.cell} />;
          const isPast = date < today;
          const isSelected = sameDay(date, selected);
          const isToday = sameDay(date, today);
          return (
            <Pressable
              key={date.toISOString()}
              style={styles.cell}
              disabled={isPast}
              onPress={() => onSelect(date)}>
              <View style={[styles.dayCircle, isSelected && styles.daySelected]}>
                <Text
                  style={[
                    styles.dayText,
                    isPast && styles.dayPast,
                    isSelected && styles.dayTextSelected,
                    isToday && !isSelected && styles.dayToday,
                  ]}>
                  {date.getDate()}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthLabel: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  navRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.5,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.mutedText,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daySelected: {
    backgroundColor: Colors.primary,
  },
  dayText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.black,
  },
  dayTextSelected: {
    color: Colors.white,
    fontFamily: Fonts.bold,
  },
  dayPast: {
    color: Colors.inactiveDot,
  },
  dayToday: {
    color: Colors.primary,
    fontFamily: Fonts.bold,
  },
});
