import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fixed, duration } from '@/design-system/tokens';

/**
 * Cards that float over the page on a dark veil, with no sheet or container around them. The veil takes the taps: a tap on it calls onClose.
 * The cards sit at the foot of the screen and scroll when there are more than fit.
 */
export function FloatingPanel({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 60, justifyContent: 'flex-end' }]}>
      <Animated.View entering={FadeIn.duration(duration.fadeIn)} exiting={FadeOut.duration(duration.fadeOut)} style={StyleSheet.absoluteFill}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: `${fixed.black}BF` }} />
      </Animated.View>
      <Animated.View entering={FadeInDown.duration(duration.fadeIn + 60)} exiting={FadeOutDown.duration(duration.fadeOut)} pointerEvents="box-none" style={{ maxHeight: '88%', paddingBottom: insets.bottom + 12 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }} style={Platform.OS === 'web' ? undefined : undefined}>
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
