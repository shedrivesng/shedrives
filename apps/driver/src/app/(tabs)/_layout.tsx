import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { listTrustedContacts } from '@shedrives/api';
import { TabBarIcon } from '@/components/home/tab-bar-icon';
import { Colors, Fonts } from '@shedrives/ui/constants/theme';
import { setTrustedContacts } from '@shedrives/ui/lib/trusted-contacts';

export default function TabsLayout() {
  // Hydrate the trusted-contacts cache once the driver is in the app shell, so
  // the SOS modal (which reads it synchronously) has the latest data.
  useEffect(() => {
    let active = true;
    listTrustedContacts()
      .then((rows) => {
        if (active) setTrustedContacts(rows.map((r) => ({ id: r.id, name: r.name, phone: r.phone })));
      })
      .catch(() => {
        /* non-fatal: SOS still renders an empty list */
      });
    return () => {
      active = false;
    };
  }, []);

  return (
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
          title: 'Requests',
          tabBarIcon: ({ focused }) => <TabBarIcon name="car-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="subscriptions"
        options={{
          title: 'Subscription',
          tabBarIcon: ({ focused }) => <TabBarIcon name="card-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
        }}
      />
    </Tabs>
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
