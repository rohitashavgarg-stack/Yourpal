import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { font, spring } from '@/theme/tokens';
import { haptic } from '@/lib/haptics';
import { Sheet } from '@/design-system/primitives/Sheet';
import { Dialog, type DialogProps } from '@/design-system/primitives/Dialog';
import { FloatingPanel } from '@/design-system/primitives/FloatingPanel';
import { Snackbar } from '@/design-system/primitives/Snackbar';
import { ContextMenu, MenuAnchor, MenuItem } from '@/design-system/primitives/ContextMenu';

// One overlay host for bottom sheets and toasts, rendered inside the phone.
type SheetOpts = { label?: string; glow?: string; fixed?: boolean }; // glow: a soft radial colour bleeding in from the top-right corner
type ToastOpts = { undo?: () => void };
type MenuOpts = { anchor: MenuAnchor; preview: React.ReactNode; items: MenuItem[]; label?: string; plain?: boolean };
type DialogOpts = Omit<DialogProps, 'onClose' | 'onConfirm'> & { onConfirm: () => void };
type Ctx = {
  /** A small pop-up that asks before something that cannot be undone. The confirm button runs onConfirm and closes it. */
  openDialog: (opts: DialogOpts) => void;
  setToastLift: (px: number) => void;
  openSheet: (content: React.ReactNode, opts?: SheetOpts) => void;
  closeSheet: (after?: () => void) => void;
  /** Remove the sheet at once, with no slide down: used when a page grows out of the sheet and takes its place. */
  closeSheetNow: () => void;
  toast: (msg: string, opts?: ToastOpts) => void;
  /** The hold menu, like the iPhone: the screen blurs, the held item lifts and a small menu opens beside it. */
  openMenu: (opts: MenuOpts) => void;
  closeMenu: () => void;
  /** Floating cards over a dark veil, with no sheet around them (the bookings): a tap on the veil closes them. */
  openFloating: (content: React.ReactNode) => void;
  closeFloating: () => void;
};
const OverlayCtx = createContext<Ctx>({ openDialog: () => {}, setToastLift: () => {}, openSheet: () => {}, closeSheet: () => {}, closeSheetNow: () => {}, toast: () => {}, openFloating: () => {}, closeFloating: () => {}, openMenu: () => {}, closeMenu: () => {} });
export const useOverlay = () => useContext(OverlayCtx);

// Raise toasts above screen chrome (check-in bar, rest panel) while mounted.
export function useToastLift(px: number) {
  const { setToastLift } = useOverlay();
  useEffect(() => { setToastLift(px); }, [px, setToastLift]);
  useEffect(() => () => setToastLift(0), [setToastLift]);
}

export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [sheet, setSheet] = useState<{ node: React.ReactNode; opts: SheetOpts; key: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<{ msg: string; undo?: () => void; key: string } | null>(null);
  const [lift, setToastLift] = useState(0);
  const [menu, setMenu] = useState<(MenuOpts & { key: string }) | null>(null);
  const [floating, setFloating] = useState<{ node: React.ReactNode; key: string } | null>(null);
  const [dialog, setDialog] = useState<(DialogOpts & { key: string }) | null>(null);
  const closer = useRef<((after?: () => void) => void) | null>(null);
  // Keys for the sheet and the toast. Never Date.now(): a toast and a sheet opened in the same millisecond (logging a meal does both) got the
  // same key, React then lost track of one of them and the old sheet and its dark layer stayed on top of the screen, blocking every tap.
  const seq = useRef(0);

  const openSheet = useCallback((node: React.ReactNode, opts: SheetOpts = {}) => setSheet({ node, opts, key: `sheet-${++seq.current}` }), []);
  const closeSheet = useCallback((after?: () => void) => {
    if (closer.current) closer.current(after);
    else { setSheet(null); after?.(); }
  }, []);
  const closeSheetNow = useCallback(() => { closer.current = null; setSheet(null); }, []);
  const toast = useCallback((msg: string, opts: ToastOpts = {}) => setToastMsg({ msg, undo: opts.undo, key: `toast-${++seq.current}` }), []);
  const openMenu = useCallback((o: MenuOpts) => setMenu({ ...o, key: `menu-${++seq.current}` }), []);
  const closeMenu = useCallback(() => setMenu(null), []);
  const openDialog = useCallback((o: DialogOpts) => setDialog({ ...o, key: `dialog-${++seq.current}` }), []);
  const openFloating = useCallback((node: React.ReactNode) => setFloating({ node, key: `floating-${++seq.current}` }), []);
  const closeFloating = useCallback(() => setFloating(null), []);
  const value = useMemo(() => ({ openFloating, closeFloating, openDialog, setToastLift, openSheet, closeSheet, closeSheetNow, toast, openMenu, closeMenu }), [openFloating, closeFloating, openDialog, openSheet, closeSheet, closeSheetNow, toast, openMenu, closeMenu]);

  return (
    <OverlayCtx.Provider value={value}>
      {children}
      {sheet && (
        <Sheet key={sheet.key} label={sheet.opts.label} glow={sheet.opts.glow} fixed={sheet.opts.fixed} registerClose={(fn) => (closer.current = fn)} onClosed={() => { closer.current = null; setSheet(null); }}>
          {sheet.node}
        </Sheet>
      )}
      {floating && <FloatingPanel key={floating.key} onClose={closeFloating}>{floating.node}</FloatingPanel>}
      {dialog && <Dialog key={dialog.key} title={dialog.title} body={dialog.body} confirmLabel={dialog.confirmLabel} cancelLabel={dialog.cancelLabel} destructive={dialog.destructive} onClose={() => setDialog(null)} onConfirm={() => { const go = dialog.onConfirm; setDialog(null); go(); }} />}
      {menu && <ContextMenu key={menu.key} anchor={menu.anchor} preview={menu.preview} items={menu.items} label={menu.label} plain={menu.plain} onClose={closeMenu} />}
      {toastMsg && <Snackbar key={toastMsg.key} msg={toastMsg.msg} undo={toastMsg.undo} onGone={() => setToastMsg(null)} raised={!!sheet} lift={lift} />}
    </OverlayCtx.Provider>
  );
}
