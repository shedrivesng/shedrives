import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { listTrustedContacts, sendSosAlert } from '@shedrives/api';
import { BiometricGate } from '@/components/biometric-gate';
import { TabBarIcon } from '@/components/home/tab-bar-icon';
import { useScheduledRideConfirmedWatch } from '@/lib/use-scheduled-ride-confirmed-watch';
import { Colors, Fonts } from '@shedrives/ui/constants/theme';
import { setSosSender } from '@shedrives/ui/lib/sos-sender';
import { setTrustedContacts } from '@shedrives/ui/lib/trusted-contacts';

export default function TabsLayout() {
  // App-wide: alert (tappable → Scheduled Rides) when a driver confirms one of
  // the rider's scheduled bookings.
  useScheduledRideConfirmedWatch();

  // Hydrate the trusted-contacts cache once the user is in the app shell, so the
  // SOS modal (which reads it synchronously) has the latest data.
  useEffect(() => {
    let active = true;
    listTrustedContacts()
      .then((rows) => {
        if (active) setTrustedContacts(rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone })));
      })
      .catch(() => {
        /* non-fatal: SOS still renders an empty list */
      });
    // Let the SOS modal trigger the backend fan-out (zero-tap, no airtime needed)
    // without ui having to import @shedrives/api.
    setSosSender(async (locationLink) => {
      const r = await sendSosAlert(locationLink);
      return { sent: r.sent, total: r.total };
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <BiometricGate>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.mutedText,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.bar,
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabBarIcon name="home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="rides"
        options={{
          title: 'Rides',
          tabBarIcon: ({ focused }) => <TabBarIcon name="car-outline" focused={focused} />,
        }}
      />
      {/* <Tabs.Screen
        name="wallet"
        options={{
          title: 'Wallet',
          tabBarIcon: ({ focused }) => <TabBarIcon name="wallet-outline" focused={focused} />,
        }}
      /> */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <TabBarIcon name="person-outline" focused={focused} />,
        }}
      />
    </Tabs>
    </BiometricGate>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 11,
    marginTop: 2,
  },
  bar: {
    backgroundColor: Colors.white,
    borderTopColor: '#eee',
    borderTopWidth: 1,
    height: 92,
    paddingTop: 12,
    paddingBottom: 16,
  },
});
