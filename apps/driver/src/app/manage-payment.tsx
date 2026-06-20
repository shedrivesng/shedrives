import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  getMySubscription,
  getPaymentInstrument,
  initializeSubscription,
  verifySubscription,
  type DriverSubscription,
  type PaymentInstrument,
} from "@shedrives/api";
import { ScreenHeader } from "@shedrives/ui/components/shared/screen-header";
import { useToast } from "@shedrives/ui/components/shared/toast";
import { EmptyState } from "@shedrives/ui/components/ui/empty-state";
import { PrimaryButton } from "@shedrives/ui/components/ui/primary-button";
import { Colors, Fonts, Radius, Spacing } from "@shedrives/ui/constants/theme";
import { usePullRefresh } from "@shedrives/ui/lib/use-pull-refresh";

const BRAND_LABELS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  verve: "Verve",
};

export default function ManagePaymentScreen() {
  const { show } = useToast();
  const [instrument, setInstrument] = useState<PaymentInstrument | null>(null);
  const [subscription, setSubscription] = useState<DriverSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [replacing, setReplacing] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [inst, sub] = await Promise.all([getPaymentInstrument(), getMySubscription()]);
      setInstrument(inst);
      setSubscription(sub);
    } catch {
      setInstrument(null);
      setSubscription(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      reload().finally(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }, [reload]),
  );

  const { refreshing, onRefresh } = usePullRefresh(reload);

  const isDD = instrument?.type === "direct_debit";

  // Paystack can't save an instrument without a charge, so "replacing" runs a
  // fresh checkout for the current plan with the same method: the driver pays,
  // the new card / mandate is saved, and the period extends (no days lost — same
  // maths as renewing early). With no active plan there's nothing to charge, so
  // we send them to subscribe.
  const handleReplace = useCallback(async () => {
    Haptics.selectionAsync();

    if (!subscription || subscription.status !== "active") {
      router.replace("/(tabs)/subscriptions");
      return;
    }

    setReplacing(true);
    try {
      const callbackUrl = Linking.createURL("paystack-callback");
      const method = instrument?.type === "direct_debit" ? "direct_debit" : "card";
      const { authorizationUrl, reference } = await initializeSubscription(
        subscription.plan,
        callbackUrl,
        method,
      );
      await WebBrowser.openAuthSessionAsync(authorizationUrl, callbackUrl);

      // The sheet may not auto-close (Paystack can't redirect to our scheme), so
      // verify the reference then poll the backend (the webhook also confirms).
      let sub = await verifySubscription(reference).catch(() => null);
      for (
        let i = 0;
        (!sub || (sub.status !== "active" && sub.status !== "pending")) && i < 3;
        i++
      ) {
        await new Promise((r) => setTimeout(r, 1500));
        sub = await getMySubscription().catch(() => null);
      }

      const fresh = await getPaymentInstrument().catch(() => null);
      if (fresh) {
        setInstrument(fresh);
        if (sub) setSubscription(sub);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        show({
          message:
            method === "direct_debit"
              ? "Bank account updated."
              : "Card updated and plan renewed.",
          tone: "success",
        });
      } else {
        show({ message: "Nothing was updated. You haven't been charged.", tone: "error" });
      }
    } catch (e) {
      const detail =
        e instanceof Error && e.message
          ? e.message
          : "Couldn't update your payment method. Try again.";
      show({ message: detail, tone: "error" });
    } finally {
      setReplacing(false);
    }
  }, [subscription, instrument, show]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={["top"]}>
        <ScreenHeader title="Payment method" onBack={() => router.back()} />
      </SafeAreaView>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }>
          <Text style={styles.intro}>
            Your subscription auto-renews from this {isDD ? "bank account" : "card"}.
            Replacing renews your current plan now and saves the new{" "}
            {isDD ? "account" : "card"} for future renewals.
          </Text>

          {instrument ? (
            <View style={styles.card}>
              <View style={styles.cardBrandBadge}>
                <Ionicons
                  name={isDD ? "business" : "card"}
                  size={22}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.cardBody}>
                {instrument.type === "direct_debit" ? (
                  <>
                    <Text style={styles.cardLabel}>
                      {instrument.bank} •••• {instrument.accountLast4}
                    </Text>
                    <Text style={styles.cardMeta}>
                      Direct Debit
                      {instrument.status === "pending" ? " · Activating…" : ""}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.cardLabel}>
                      {BRAND_LABELS[instrument.brand] ?? "Card"} •••• {instrument.last4}
                    </Text>
                    {instrument.exp ? (
                      <Text style={styles.cardMeta}>Expires {instrument.exp}</Text>
                    ) : null}
                  </>
                )}
              </View>
            </View>
          ) : (
            <EmptyState
              icon="card-outline"
              title="No payment method yet"
              body="Subscribe to a plan to add the card or bank account we'll auto-renew from."
            />
          )}

          <PrimaryButton
            label={instrument ? "Replace" : "Add a payment method"}
            onPress={handleReplace}
            loading={replacing}
          />

          {instrument ? (
            <Text style={styles.note}>
              We recommend replacing your {isDD ? "bank account" : "card"} at the end
              of your current subscription.
            </Text>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.md,
    gap: Spacing.lg,
  },
  intro: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.mutedText,
  },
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
  note: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.mutedText,
    textAlign: "center",
  },
});
