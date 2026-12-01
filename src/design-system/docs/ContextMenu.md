# ContextMenu

`src/design-system/primitives/ContextMenu.tsx`

Storybook: Primitives / ContextMenu

## Purpose

The menu that opens when you hold something, like the iPhone. The screen blurs and dims, the held item lifts a little where it was, and a small menu opens beside it. Open it with `useOverlay().openMenu({ anchor, preview, items })`; you do not render it yourself. Use it for the few actions that belong to one item (delete a photo). Use a bottom sheet for a task or a choice with more to read.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `anchor` | `{ x, y, w, h }` | required | Where the held item is on the window (`measureInWindow`). The layer converts it, so it also works in the scaled phone frame on the web |
| `preview` | ReactNode | required | A copy of the held item, drawn at the anchor and lifted 4 percent. It fills the anchor's size |
| `items` | `MenuItem[]` | required | The rows: `label`, `icon(color)` at the right end, `destructive`, `onPress` |
| `label` | string | none | The menu's accessibility label |
| `onClose` | () => void | required | Called when a row is chosen or the blurred area is tapped |

## States

| State | Look |
|---|---|
| Open | Blurred and dimmed screen, the item lifted at its own place, a 232 px menu below it (above it when there is no room) |
| Destructive row | Label and icon in the warning colour, a firmer haptic |
| Entering | A plain fade over 180 ms, no spring |
| Leaving | A fade over 150 ms |

## Do and don't

- Do give the held item a haptic when it opens (`haptic.medium()`).
- Do keep it to a few rows. One row is fine.
- Do give an Undo toast after a delete.
- Don't hide an action that only exists here: the item must offer it another way too, or say "Hold to ..." in a hint.
- Don't put a long text or a form in it; open a sheet instead.

## Accessibility

The menu has the `menu` role and each row `menuitem`. The held item should expose the same action as a custom accessibility action (the photo has "Delete photo"). Tapping the blurred area closes it.

## Copy rules

Short verbs: "Delete". No question mark and no sentence in a row.
