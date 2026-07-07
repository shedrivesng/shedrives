import { Ionicons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';

// A single pickable row: one phone number belonging to a device contact. A
// contact with several numbers shows up as several rows so the user picks the
// exact line they want alerted.
export type PickableContact = {
  // Stable per-row id (contactId + number) so the same person's two numbers
  // never collide in the selection set.
  key: string;
  name: string;
  phone: string;
  label?: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  // Returns the chosen contacts. May be async (the screen persists them);
  // the sheet shows a spinner on the confirm button until it resolves.
  onImport: (selected: { name: string; phone: string }[]) => void | Promise<void>;
  // How many more contacts the user is allowed to add (e.g. 5 minus existing).
  remaining?: number;
};

// Normalize a phone number to digits-plus-leading-+ so duplicates and stored
// values compare cleanly.
function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^\d]/g, '');
  return hasPlus ? `+${digits}` : digits;
}

export function ImportContactsSheet({ visible, onClose, onImport, remaining = Infinity }: Props) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'denied' | 'ready'>('idle');
  const [rows, setRows] = useState<PickableContact[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [importing, setImporting] = useState(false);

  // Pull the phonebook once the sheet opens. Reset everything when it closes so
  // a re-open starts clean (and re-checks permission, which the user may have
  // changed in Settings).
  const fetchContacts = useCallback(async () => {
    setStatus('loading');
    const { status: perm } = await Contacts.requestPermissionsAsync();
    if (perm !== 'granted') {
      setStatus('denied');
      return;
    }
    const { data } = await Contacts.getContactsAsync({
      fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
    });
    const flattened: PickableContact[] = [];
    const seen = new Set<string>();
    for (const contact of data) {
      const name = contact.name?.trim();
      if (!name || !contact.phoneNumbers?.length) continue;
      for (const pn of contact.phoneNumbers) {
        const number = pn.number ? normalizePhone(pn.number) : '';
        if (number.length < 7) continue;
        // Skip the same name+number appearing twice across the phonebook.
        const dedupe = `${name}|${number}`;
        if (seen.has(dedupe)) continue;
        seen.add(dedupe);
        flattened.push({
          key: `${contact.id ?? name}-${number}`,
          name,
          phone: number,
          label: pn.label,
        });
      }
    }
    flattened.sort((a, b) => a.name.localeCompare(b.name));
    setRows(flattened);
    setStatus('ready');
  }, []);

  useEffect(() => {
    if (visible) {
      setSelected(new Set());
      setQuery('');
      fetchContacts();
    } else {
      setStatus('idle');
      setRows([]);
    }
  }, [visible, fetchContacts]);

  const atLimit = selected.size >= remaining;

  const toggle = (row: PickableContact) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(row.key)) {
        next.delete(row.key);
      } else if (next.size < remaining) {
        next.add(row.key);
      }
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    // Only match on phone when the query actually contains digits — otherwise
    // `''.includes('')` is always true and every row "matches", so a name search
    // would never narrow the list (the bug that made search feel broken).
    const digits = q.replace(/[^\d]/g, '');
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (digits.length > 0 && r.phone.includes(digits)),
    );
  }, [rows, query]);

  const confirmImport = async () => {
    if (selected.size === 0 || importing) return;
    const chosen = rows
      .filter((r) => selected.has(r.key))
      .map((r) => ({ name: r.name, phone: r.phone }));
    setImporting(true);
    try {
      await onImport(chosen);
      onClose();
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <SafeAreaView edges={['bottom']} style={styles.sheetInner}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.title}>Import from contacts</Text>
              <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={Colors.mutedText} />
              </Pressable>
            </View>

            {status === 'loading' || status === 'idle' ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={Colors.primary} />
              </View>
            ) : status === 'denied' ? (
              <View style={styles.centerBox}>
                <View style={styles.deniedIcon}>
                  <Ionicons name="lock-closed-outline" size={28} color={Colors.primary} />
                </View>
                <Text style={styles.deniedTitle}>Contacts access is off</Text>
                <Text style={styles.deniedBody}>
                  Allow contacts access in your phone settings to pick people from your phonebook,
                  or add them by hand instead.
                </Text>
              </View>
            ) : rows.length === 0 ? (
              <View style={styles.centerBox}>
                <Text style={styles.deniedTitle}>No contacts with phone numbers</Text>
                <Text style={styles.deniedBody}>
                  We couldn&apos;t find any saved contacts with a phone number on this device.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.searchField}>
                  <Ionicons name="search" size={18} color={Colors.mutedText} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search contacts"
                    placeholderTextColor={Colors.mutedText}
                    style={styles.searchInput}
                    autoCorrect={false}
                  />
                </View>

                {remaining !== Infinity ? (
                  <Text style={styles.limitHint}>
                    {atLimit
                      ? `You can add ${remaining} more - deselect one to swap.`
                      : `Select up to ${remaining}. ${selected.size} selected.`}
                  </Text>
                ) : null}

                <FlatList
                  data={filtered}
                  keyExtractor={(item) => item.key}
                  keyboardShouldPersistTaps="handled"
                  style={styles.listScroll}
                  contentContainerStyle={styles.list}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => {
                    const checked = selected.has(item.key);
                    const disabled = !checked && atLimit;
                    return (
                      <Pressable
                        onPress={() => toggle(item)}
                        disabled={disabled}
                        style={[styles.row, disabled && styles.rowDisabled]}>
                        <View style={styles.avatar}>
                          <Text style={styles.avatarInitial}>
                            {item.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.rowText}>
                          <Text style={styles.rowName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          <Text style={styles.rowPhone} numberOfLines={1}>
                            {item.label ? `${item.label} · ${item.phone}` : item.phone}
                          </Text>
                        </View>
                        <View style={[styles.checkbox, checked && styles.checkboxOn]}>
                          {checked ? (
                            <Ionicons name="checkmark" size={15} color={Colors.white} />
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  }}
                />

                <Pressable
                  onPress={confirmImport}
                  disabled={selected.size === 0 || importing}
                  style={[
                    styles.confirmBtn,
                    (selected.size === 0 || importing) && styles.confirmBtnDisabled,
                  ]}>
                  {importing ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Text style={styles.confirmText}>
                      {selected.size > 0 ? `Add ${selected.size} contact${selected.size > 1 ? 's' : ''}` : 'Select contacts'}
                    </Text>
                  )}
                </Pressable>
              </>
            )}
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    height: '85%',
  },
  sheetInner: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    // Allow the inner column to shrink to the sheet's maxHeight so the list
    // (below) scrolls internally and the confirm button stays pinned/visible —
    // without this the long list pushed the button off the bottom.
    flexShrink: 1,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inactiveDot,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  title: {
    fontFamily: Fonts.extraBold,
    fontSize: 20,
    color: Colors.black,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xxxl,
  },
  deniedIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  deniedTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
    textAlign: 'center',
  },
  deniedBody: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.mutedText,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    padding: 0,
  },
  limitHint: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.mutedText,
    marginTop: Spacing.sm,
  },
  // flexShrink + minHeight:0 lets the list give up space (and scroll internally)
  // so the confirm button below it is never pushed out of the sheet.
  listScroll: {
    flexShrink: 1,
    minHeight: 0,
  },
  list: {
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  rowDisabled: {
    opacity: 0.4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.pillBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primary,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.black,
  },
  rowPhone: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.white,
  },
});
