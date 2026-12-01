import React from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { ContextMenu } from '@/design-system/primitives/ContextMenu';
import { Trash2, Share } from '@/lib/icons';
import { Txt } from '@/design-system/primitives/Txt';
import { fixed, radii } from '@/design-system/tokens';

const Held = () => (
  <View style={{ width: '100%', height: '100%', borderRadius: radii.lg, backgroundColor: fixed.blue, alignItems: 'center', justifyContent: 'center' }}>
    <Txt color={fixed.white}>Held item</Txt>
  </View>
);

/** The hold menu. In the app: useOverlay().openMenu({ anchor, preview, items }). */
const meta = {
  title: 'Primitives/ContextMenu',
  component: ContextMenu,
  args: {
    anchor: { x: 24, y: 40, w: 150, h: 180 },
    preview: <Held />,
    items: [{ label: 'Delete', destructive: true, icon: (c: string) => <Trash2 size={20} color={c} />, onPress: () => {} }],
    onClose: () => {},
  },
  decorators: [(St) => <View style={{ height: 420, width: 360, position: 'relative', overflow: 'hidden' }}><St /></View>],
} satisfies Meta<typeof ContextMenu>;
export default meta;
type S = StoryObj<typeof meta>;
export const OneAction: S = {};
export const TwoActions: S = {
  args: { items: [
    { label: 'Share', icon: (c: string) => <Share size={20} color={c} />, onPress: () => {} },
    { label: 'Delete', destructive: true, icon: (c: string) => <Trash2 size={20} color={c} />, onPress: () => {} },
  ] },
};
