import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { FlatList, StyleSheet, View, type ViewToken } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OnboardingHeader } from '@/components/onboarding/onboarding-header';
import { PaginationDots } from '@/components/onboarding/pagination-dots';
import { SlideOne } from '@/components/onboarding/slide-one';
import { SlideThree } from '@/components/onboarding/slide-three';
import { SlideTwo } from '@/components/onboarding/slide-two';
// import { ContactSupportLink } from '@shedrives/ui/components/shared/contact-support-link';
import { Colors, Spacing } from '@shedrives/ui/constants/theme';

const SLIDE_COUNT = 3;

type SlideItem = { key: string };
const SLIDES: SlideItem[] = [{ key: '0' }, { key: '1' }, { key: '2' }];

export default function OnboardingScreen() {
  const listRef = useRef<FlatList<SlideItem>>(null);
  const [index, setIndex] = useState(0);

  const goToIndex = useCallback((nextIndex: number) => {
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  }, []);

  const finishOnboarding = useCallback(() => {
    router.replace('/sign-up');
  }, []);

  const handleCta = useCallback(() => {
    if (index < SLIDE_COUNT - 1) {
      goToIndex(index + 1);
    } else {
      finishOnboarding();
    }
  }, [index, goToIndex, finishOnboarding]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const first = viewableItems[0];
      if (first?.index != null) setIndex(first.index);
    }
  ).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  const renderItem = useCallback(
    ({ item }: { item: SlideItem }) => {
      if (item.key === '0') return <SlideOne onCta={handleCta} />;
      if (item.key === '1') return <SlideTwo onCta={handleCta} />;
      return <SlideThree onCta={handleCta} />;
    },
    [handleCta]
  );

  const isFinal = index === SLIDE_COUNT - 1;

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        bounces={false}
      />

      <View
        pointerEvents="box-none"
        style={[styles.headerOverlay, isFinal && styles.headerOverlaySolid]}>
        <SafeAreaView edges={['top']}>
          <OnboardingHeader isFinal={isFinal} onSkip={finishOnboarding} />
        </SafeAreaView>
      </View>

      <SafeAreaView edges={['bottom']} style={styles.dotsArea}>
        <PaginationDots count={SLIDE_COUNT} activeIndex={index} />
        {/* <ContactSupportLink /> */}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  headerOverlaySolid: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
  },
  dotsArea: {
    backgroundColor: Colors.white,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
