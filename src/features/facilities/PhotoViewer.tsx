import React, { useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeIn } from '@/design-system/primitives/FadeIn';
import { Txt } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { font, fontSizes } from '@/design-system/tokens';
import { IconButton } from '@/design-system/primitives/Button';
import { X } from '@/lib/icons';

// The photos full screen: one at a time, swipe sideways, a counter at the top and a close button.
export function PhotoViewer({ shots, start, title, onClose }: { shots: ImageSourcePropType[]; start: number; title: string; onClose: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [at, setAt] = useState(start);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // The keyboard arrows move one photo on web; swiping does it on a phone. The counter follows the scroll.
  const go = (i: number) => { const n = Math.max(0, Math.min(shots.length - 1, i)); setAt(n); scroller.current?.scrollTo({ x: n * box.w, y: 0, animated: true }); };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <FadeIn style={[StyleSheet.absoluteFill, { zIndex: 100, backgroundColor: c.bg }]}>
      <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ flex: 1 }}>
        {box.w > 0 ? (
          <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: start * box.w, y: 0 }} scrollEventThrottle={16}
            onScroll={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / box.w))} onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / box.w))} style={{ flex: 1 }}>
            {shots.map((g, i) => (
              <View key={i} style={{ width: box.w, height: box.h, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={g} accessibilityLabel={`${title}, photo ${i + 1} of ${shots.length}`} resizeMode="contain" style={{ width: box.w, height: box.h }} />
              </View>
            ))}
          </ScrollView>
        ) : null}
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 12, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton label="Close photos" onPress={onClose} glass><X size={20} color={c.ink} /></IconButton>
        <Txt accessibilityLiveRegion="polite" style={{ fontFamily: font.semibold, fontSize: fontSizes.md, lineHeight: 20 }}>{`${at + 1} of ${shots.length}`}</Txt>
        <View style={{ width: 44 }} />
      </View>
    </FadeIn>
  );
}
