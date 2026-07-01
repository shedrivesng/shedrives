import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { listBanks, resolveAccountName, type Bank } from "@shedrives/api";
import { TextField } from "@shedrives/ui/components/auth/text-field";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

type Props = {
  visible: boolean;
  onClose: () => void;
  initialBankName?: string;
  initialAccountNumber?: string;
  initialAccountName?: string;
  onSave?: (data: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  }) => void;
};

export function PayoutAccountSheet({
  visible,
  onClose,
  initialBankName = "",
  initialAccountNumber = "",
  initialAccountName = "",
  onSave,
}: Props) {
  const [banks, setBanks] = useState<Bank[]>([]);
  const [banksError, setBanksError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [bankName, setBankName] = useState(initialBankName);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState(initialAccountNumber);
  // Account name is never typed - it's the verified name Paystack returns.
  const [accountName, setAccountName] = useState(initialAccountName);
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  // Reset to the saved values each time the sheet opens, and lazily load the
  // bank list the first time it's shown.
  useEffect(() => {
    if (!visible) return;
    setBankName(initialBankName);
    setBankCode("");
    setAccountNumber(initialAccountNumber);
    setAccountName(initialAccountName);
    setResolveError(null);
    if (banks.length === 0) {
      setBanksError(null);
      listBanks()
        .then(setBanks)
        .catch((e) =>
          setBanksError(e instanceof Error ? e.message : "Could not load banks."),
        );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Once a bank is picked AND the account number is complete, ask Paystack for
  // the real account holder name and drop it into the locked box.
  useEffect(() => {
    if (!bankCode || accountNumber.length !== 10) return;
    let active = true;
    setResolving(true);
    setResolveError(null);
    setAccountName("");
    resolveAccountName(accountNumber, bankCode)
      .then((name) => {
        if (active) setAccountName(name);
      })
      .catch((e) => {
        if (active) {
          setResolveError(e instanceof Error ? e.message : "Could not verify that account.");
        }
      })
      .finally(() => {
        if (active) setResolving(false);
      });
    return () => {
      active = false;
    };
  }, [bankCode, accountNumber]);

  const onChangeNumber = (t: string) => {
    setAccountNumber(t.replace(/\D/g, "").slice(0, 10));
    setResolveError(null);
    // Force a fresh lookup for the new number. (On an untouched existing account
    // there's no bank code yet, so keep the seeded name until they pick a bank.)
    if (bankCode) setAccountName("");
  };

  const pickBank = (b: Bank) => {
    Haptics.selectionAsync();
    setBankName(b.name);
    setBankCode(b.code);
    setAccountName("");
    setResolveError(null);
    setPickerOpen(false);
  };

  const canSave =
    bankName.trim().length >= 2 &&
    accountNumber.length === 10 &&
    accountName.trim().length >= 2 &&
    !resolving;

  const handleSave = useCallback(() => {
    if (!canSave) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave?.({
      bankName: bankName.trim(),
      accountNumber,
      accountName: accountName.trim(),
    });
    onClose();
  }, [canSave, bankName, accountNumber, accountName, onSave, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoid}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />

            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={styles.title}>Update Payout Account</Text>

              {/* Bank - searchable picker */}
              <View style={styles.field}>
                <Text style={styles.label}>Bank</Text>
                <Pressable style={styles.selectTrigger} onPress={() => setPickerOpen(true)}>
                  <Text
                    style={[styles.selectText, !bankName && styles.selectPlaceholder]}
                    numberOfLines={1}>
                    {bankName || "Select your bank"}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={Colors.mutedText} />
                </Pressable>
                {banksError ? <Text style={styles.errorText}>{banksError}</Text> : null}
              </View>

              <TextField
                label="Account Number"
                value={accountNumber}
                onChangeText={onChangeNumber}
                placeholder="10-digit account number"
                keyboardType="number-pad"
                maxLength={10}
              />

              {/* Account name - auto-filled from the lookup, not editable */}
              <View style={styles.field}>
                <Text style={styles.label}>Account Name</Text>
                <View style={styles.lockedBox}>
                  {resolving ? (
                    <View style={styles.lockedRow}>
                      <ActivityIndicator size="small" color={Colors.primary} />
                      <Text style={styles.lockedHint}>Checking account…</Text>
                    </View>
                  ) : accountName ? (
                    <Text style={styles.lockedName}>{accountName}</Text>
                  ) : (
                    <Text style={styles.lockedHint}>
                      {bankName
                        ? "Enter your account number to verify"
                        : "Pick your bank, then enter your account number"}
                    </Text>
                  )}
                </View>
                {resolveError ? <Text style={styles.errorText}>{resolveError}</Text> : null}
              </View>

              <View style={styles.footer}>
                <PrimaryButton
                  label="Update Account"
                  onPress={handleSave}
                  disabled={!canSave}
                />
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>

      <BankPicker
        visible={pickerOpen}
        banks={banks}
        onClose={() => setPickerOpen(false)}
        onSelect={pickBank}
      />
    </Modal>
  );
}

function BankPicker({
  visible,
  banks,
  onClose,
  onSelect,
}: {
  visible: boolean;
  banks: Bank[];
  onClose: () => void;
  onSelect: (b: Bank) => void;
}) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (visible) setQuery("");
  }, [visible]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter((b) => b.name.toLowerCase().includes(q));
  }, [banks, query]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.pickerSheet}>
          <View style={styles.handle} />
          <View style={styles.pickerHeader}>
            <Text style={styles.title}>Select your bank</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.mutedText} />
            </Pressable>
          </View>

          <View style={styles.searchField}>
            <Ionicons name="search" size={18} color={Colors.mutedText} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search banks"
              placeholderTextColor={Colors.mutedText}
              style={styles.searchInput}
              autoCorrect={false}
            />
          </View>

          {banks.length === 0 ? (
            <View style={styles.pickerLoading}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(b) => b.code}
              keyboardShouldPersistTaps="handled"
              style={styles.pickerList}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <Pressable style={styles.bankRow} onPress={() => onSelect(item)}>
                  <Text style={styles.bankRowText}>{item.name}</Text>
                </Pressable>
              )}
              ListEmptyComponent={<Text style={styles.noBanks}>No banks match your search.</Text>}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  keyboardAvoid: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: "90%",
    paddingTop: Spacing.md,
  },
  handle: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.pillBackground,
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.black,
    marginBottom: Spacing.md,
  },
  field: {
    gap: Spacing.sm,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.black,
  },
  selectTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
  },
  selectText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
  },
  selectPlaceholder: {
    color: Colors.mutedText,
  },
  lockedBox: {
    backgroundColor: Colors.lightGray,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    minHeight: 52,
    justifyContent: "center",
  },
  lockedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  lockedName: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
    textTransform: "uppercase",
  },
  lockedHint: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.danger,
  },
  footer: {
    marginTop: Spacing.lg,
  },
  // Bank picker
  pickerSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: "85%",
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  searchField: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.black,
    padding: 0,
  },
  pickerLoading: {
    paddingVertical: Spacing.xxxl,
    alignItems: "center",
  },
  pickerList: {
    flexGrow: 0,
  },
  bankRow: {
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.lightGray,
  },
  bankRowText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.black,
  },
  noBanks: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.mutedText,
    textAlign: "center",
    paddingVertical: Spacing.xl,
  },
});
