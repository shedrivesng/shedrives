import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
import { Colors, Fonts, Radius, Spacing } from '@shedrives/ui/constants/theme';

import { CalendarPicker } from './calendar-picker';

export type SchedulePayload = {
  dayGroup: string;
  timeLabel: string;
  windowLabel: string;
  // The exact chosen pickup moment (ISO). This is what actually gets persisted
  // and fired on — the labels above are just for display.
  scheduledFor: string;
};

type Props = {
  visible: boolean;
  destAddress?: string;
  onClose: () => void;
  onContinue: (payload: SchedulePayload) => void;
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// "Tue, 8 Jul 2026" — always includes the year.
const formatLongDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const formatTime = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

function dayGroupFor(date: Date): string {
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (sameDay(date, today)) return 'Today';
  if (sameDay(date, tomorrow)) return 'Tomorrow';
  return formatLongDate(date);
}

function defaultDate(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1); // tomorrow
  d.setHours(8, 0, 0, 0);
  return d;
}

export function ScheduleTimeSheet({ visible, destAddress, onClose, onContinue }: Props) {
  const insets = useSafeAreaInsets();
  const [date, setDate] = useState<Date>(defaultDate);
  const [picker, setPicker] = useState<'date' | 'time'>('date');
  // Android shows the time picker as a dialog; iOS renders it inline.
  const [showAndroidTime, setShowAndroidTime] = useState(false);

  // Calendar gives a day; keep the chosen time of day.
  const handleDay = (day: Date) => {
    const next = new Date(day);
    next.setHours(date.getHours(), date.getMinutes(), 0, 0);
    setDate(next);
  };

  const handleTime = (hour: number, minute: number) => {
    const next = new Date(date);
    next.setHours(hour, minute, 0, 0);
    setDate(next);
  };

  const onTimeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowAndroidTime(false);
    if (event.type === 'set' && selected) handleTime(selected.getHours(), selected.getMinutes());
  };

  const selectTimeField = () => {
    setPicker('time');
    if (Platform.OS === 'android') setShowAndroidTime(true);
  };

  const handleContinue = () => {
    const timeLabel = formatTime(date);
    onContinue({
      dayGroup: dayGroupFor(date),
      timeLabel,
      windowLabel: `${formatLongDate(date)} · ${timeLabel}`,
      scheduledFor: date.toISOString(),
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          <View style={styles.titleBlock}>
            <Text style={styles.title}>Schedule pickup</Text>
            {destAddress ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                To {destAddress}
              </Text>
            ) : null}
          </View>

          {/* Date / Time field selectors */}
          <View style={styles.fieldRow}>
            <Pressable
              style={[styles.field, picker === 'date' && styles.fieldActive]}
              onPress={() => setPicker('date')}>
              <Ionicons
                name="calendar-outline"
                size={18}
                color={picker === 'date' ? Colors.primary : Colors.mutedText}
              />
              <View>
                <Text style={styles.fieldLabel}>Date</Text>
                <Text style={styles.fieldValue}>{formatLongDate(date)}</Text>
              </View>
            </Pressable>
            <Pressable
              style={[styles.field, picker === 'time' && styles.fieldActive]}
              onPress={selectTimeField}>
              <Ionicons
                name="time-outline"
                size={18}
                color={picker === 'time' ? Colors.primary : Colors.mutedText}
              />
              <View>
                <Text style={styles.fieldLabel}>Time</Text>
                <Text style={styles.fieldValue}>{formatTime(date)}</Text>
              </View>
            </Pressable>
          </View>

          {/* Inline picker */}
          <View style={styles.pickerArea}>
            {picker === 'date' ? (
              <CalendarPicker selected={date} onSelect={handleDay} />
            ) : Platform.OS === 'ios' ? (
              <DateTimePicker
                value={date}
                mode="time"
                display="spinner"
                onChange={onTimeChange}
                style={styles.iosTimePicker}
              />
            ) : (
              <Pressable style={styles.androidTime} onPress={() => setShowAndroidTime(true)}>
                <Ionicons name="time-outline" size={22} color={Colors.primary} />
                <Text style={styles.androidTimeValue}>{formatTime(date)}</Text>
                <Text style={styles.androidTimeHint}>Tap to change</Text>
              </Pressable>
            )}
          </View>

          {showAndroidTime && Platform.OS === 'android' ? (
            <DateTimePicker value={date} mode="time" display="default" onChange={onTimeChange} />
          ) : null}

          <View style={styles.summary}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
            <Text style={styles.summaryText}>
              {formatLongDate(date)} · {formatTime(date)}
            </Text>
          </View>

          <PrimaryButton label="Continue" onPress={handleContinue} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: 'center',
  },
  titleBlock: {
    gap: 2,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 22,
    color: Colors.black,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    backgroundColor: Colors.white,
  },
  fieldActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.pillBackground,
  },
  fieldLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.mutedText,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  fieldValue: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  pickerArea: {
    minHeight: 220,
    justifyContent: 'center',
  },
  iosTimePicker: {
    alignSelf: 'center',
  },
  androidTime: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    backgroundColor: Colors.white,
  },
  androidTimeValue: {
    fontFamily: Fonts.extraBold,
    fontSize: 34,
    color: Colors.primary,
  },
  androidTimeHint: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.mutedText,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  summaryText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
});
