import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";

import { AddCardSheet } from "@/components/payments/add-card-sheet";
import { initialSavedCards, type SavedCard } from "@/data/payments";

const BRAND_ICONS: Record<string, string> = {
  visa: "💳",
  mastercard: "💳",
  verve: "💳",
};

const BRAND_LABELS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  verve: "Verve",
};

export default function ManagePaymentScreen() {
  const [cards, setCards] = useState<SavedCard[]>(initialSavedCards);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleDeletePress = useCallback(
    (cardId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (cards.length === 1) {
        // Last card — show warning modal
        setConfirmDeleteId(cardId);
      } else {
        // More than one card — delete directly
        setCards((prev) => prev.filter((c) => c.id !== cardId));
      }
    },
    [cards.length],
  );

  const confirmDelete = useCallback(() => {
    if (confirmDeleteId) {
      setCards((prev) => prev.filter((c) => c.id !== confirmDeleteId));
      setConfirmDeleteId(null);
    }
  }, [confirmDeleteId]);

  const handleAddCard = useCallback((card: Omit<SavedCard, "id">) => {
    const newCard: SavedCard = {
      ...card,
      id: `card-${Date.now()}`,
    };
    setCards((prev) => [...prev, newCard]);
    setAddSheetOpen(false);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Manage your cards" onBack={() => router.back()} />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {cards.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={48} color={Colors.mutedText} />
            <Text style={styles.emptyTitle}>No cards saved</Text>
            <Text style={styles.emptySubtitle}>
              Add a card to keep your subscription active.
            </Text>
          </View>
        ) : (
          cards.map((card) => (
            <View key={card.id} style={styles.card}>
              <View style={styles.cardBrandBadge}>
                <Text style={styles.cardBrandIcon}>
                  {BRAND_ICONS[card.brand] ?? "💳"}
                </Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.cardLabel}>
                  {BRAND_LABELS[card.brand] ?? card.brand} •••• {card.last4}
                </Text>
                <Text style={styles.cardMeta}>
                  Exp: {card.expiry} · {card.nameOnCard}
                </Text>
              </View>
              <Pressable
                onPress={() => handleDeletePress(card.id)}
                hitSlop={8}
                style={styles.deleteBtn}>
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color={Colors.danger}
                />
              </Pressable>
            </View>
          ))
        )}

        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            setAddSheetOpen(true);
          }}
          style={styles.addLink}>
          <Ionicons
            name="add-circle-outline"
            size={20}
            color={Colors.primary}
          />
          <Text style={styles.addLinkText}>Replace or add card</Text>
        </Pressable>
      </ScrollView>

      {/* Add Card Sheet */}
      <AddCardSheet
        visible={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        onAdd={handleAddCard}
      />

      {/* Warning modal for last card removal */}
      <Modal
        visible={confirmDeleteId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDeleteId(null)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setConfirmDeleteId(null)}>
          <Pressable style={styles.modalContent} onPress={() => {}}>
            <View style={styles.warningIconCircle}>
              <Ionicons
                name="warning-outline"
                size={32}
                color={Colors.danger}
              />
            </View>
            <Text style={styles.modalTitle}>Remove this card?</Text>
            <Text style={styles.modalBody}>
              If this card is removed, your next subscription will fail.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setConfirmDeleteId(null)}>
                <Text style={styles.modalCancelText}>Keep card</Text>
              </Pressable>
              <Pressable style={styles.modalDeleteBtn} onPress={confirmDelete}>
                <Text style={styles.modalDeleteText}>Remove anyway</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },

  /* Card row */
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  cardBrandBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.pillBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBrandIcon: {
    fontSize: 22,
  },
  cardBody: {
    flex: 1,
    gap: 2,
  },
  cardLabel: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.black,
  },
  cardMeta: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.mutedText,
  },
  deleteBtn: {
    padding: Spacing.sm,
  },

  /* Empty */
  emptyState: {
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.xxxl,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.black,
  },
  emptySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.mutedText,
    textAlign: "center",
    maxWidth: 240,
  },

  /* Add link */
  addLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  addLinkText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.primary,
  },

  /* Warning modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    gap: Spacing.md,
  },
  warningIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  modalTitle: {
    fontFamily: Fonts.extraBold,
    fontSize: 18,
    color: Colors.black,
    textAlign: "center",
  },
  modalBody: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
    textAlign: "center",
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.sm,
    width: "100%",
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: Colors.lightGray,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  modalCancelText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.black,
  },
  modalDeleteBtn: {
    flex: 1,
    backgroundColor: Colors.danger,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  modalDeleteText: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.white,
  },
});
