import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";

import {
  getMySubscription,
  initializeSubscription,
  verifySubscription,
  type DriverSubscription,
  type PaymentMethod,
} from "@shedrives/api";
import { useToast } from "@shedrives/ui/components/shared/toast";

import type { SubscriptionPlan } from "@/data/subscriptions";

/**
 * The Paystack subscribe/switch/renew flow, shared by the Subscription tab and
 * the Manage subscription page: pick a plan, pick how to pay, open checkout,
 * then confirm.
 *
 * The payment method is asked for between the plan tap and checkout — callers
 * render a modal off `pendingPlan` and answer with `confirmPending`.
 *
 * The checkout sheet may not auto-close (Paystack can't redirect to our custom
 * scheme), so after it we verify the reference and then poll the backend — the
 * webhook activates the sub as a backstop if verify raced ahead of it.
 *
 * `onSubscribed` receives the fresh subscription so the caller can update its
 * own copy without an extra fetch.
 */
export function useSubscribeFlow(onSubscribed?: (sub: DriverSubscription) => void) {
  const { show } = useToast();
  const [subscribingId, setSubscribingId] = useState<SubscriptionPlan["id"] | null>(null);
  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null);

  const subscribe = useCallback(
    async (plan: SubscriptionPlan, payMethod: PaymentMethod = "card") => {
      Haptics.selectionAsync();
      setSubscribingId(plan.id);
      try {
        const callbackUrl = Linking.createURL("paystack-callback");
        const { authorizationUrl, reference } = await initializeSubscription(
          plan.id,
          callbackUrl,
          payMethod,
        );

        await WebBrowser.openAuthSessionAsync(authorizationUrl, callbackUrl);

        let sub = await verifySubscription(reference).catch(() => null);
        for (
          let i = 0;
          (!sub || (sub.status !== "active" && sub.status !== "pending")) && i < 3;
          i++
        ) {
          await new Promise((r) => setTimeout(r, 1500));
          sub = await getMySubscription().catch(() => null);
        }

        if (sub && sub.status === "active") {
          onSubscribed?.(sub);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          show({ message: `${plan.name} plan is now active.`, tone: "success" });
        } else if (sub && sub.status === "pending") {
          onSubscribed?.(sub);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          show({
            message:
              "Direct Debit set up. Your plan activates once the first payment clears (this can take a few hours).",
            tone: "success",
          });
        } else {
          show({ message: "Payment wasn't completed. You haven't been charged.", tone: "error" });
        }
      } catch (e) {
        const detail =
          e instanceof Error && e.message
            ? e.message
            : "Could not complete your subscription. Try again.";
        show({ message: detail, tone: "error" });
      } finally {
        setSubscribingId(null);
      }
    },
    [show, onSubscribed],
  );

  /** Plan tapped — hold it until the driver says how they want to pay. */
  const requestSubscribe = useCallback((plan: SubscriptionPlan) => {
    Haptics.selectionAsync();
    setPendingPlan(plan);
  }, []);

  const cancelPending = useCallback(() => setPendingPlan(null), []);

  const confirmPending = useCallback(
    (payMethod: PaymentMethod) => {
      const plan = pendingPlan;
      setPendingPlan(null);
      if (plan) void subscribe(plan, payMethod);
    },
    [pendingPlan, subscribe],
  );

  return { subscribingId, pendingPlan, requestSubscribe, cancelPending, confirmPending };
}
