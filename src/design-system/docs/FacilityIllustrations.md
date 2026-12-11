# Facility illustrations

`assets/facilities/illo-<facility name>.webp`, read through `illustrationFor(id)` in `src/features/facilities/photos.ts`. Shown in Storybook under Patterns, Facility illustrations.

## Purpose

One 3D illustration for each of the club's 21 facilities. It sits in the top right corner of the facility's card on My Facilities (156 by 104, `resizeMode="contain"`, on a soft tint of the facility's colour), and as the small round thumbnail of a resource when the facility has no photo of its own (Steam Room, Yoga Studio and Squash Court use stand-in photos, so they show the illustration there).

A picture of a whole court or room (tennis, squash, yoga, sauna) fills its frame, so `illustrationScale(id)` draws it at 78% of the box, centred in the same spot; the steam room is 92% and the jacuzzi 88%, and the cricket nets cage, which sits small in its frame, is drawn at 130%, and so is the juice bar blender and glass. The juice bar is also moved down 10 points (`illustrationShift(id)`) so the larger picture stays inside the card. Every other picture is drawn at 100% and not moved.

## Files

| Facility | `FacilityId` | File in `assets/facilities/` | Card tint |
|---|---|---|---|
| Swimming Pool | `pool` | `illo-swimming-pool.webp` | `cWater` |
| Table Tennis | `tabletennis` | `illo-table-tennis.webp` | `cAct` |
| Badminton Court | `badminton` | `illo-badminton-court.webp` | `cNutri` |
| Tennis Court | `tennis` | `illo-tennis-court.webp` | `cNutri` |
| Squash Court | `squash` | `illo-squash-court.webp` | `cAct` |
| Pickleball Court | `pickleball` | `illo-pickleball-court.webp` | `cWater` |
| Basketball Court | `basketball` | `illo-basketball-court.webp` | `cAct` |
| Football Turf | `football` | `illo-football-turf.webp` | `cNutri` |
| Cricket Nets | `cricket` | `illo-cricket-nets.webp` | `cNutri` |
| Snooker & Pool | `snooker` | `illo-snooker-pool.webp` | `cNutri` |
| Steam Room | `steam` | `illo-steam-room.webp` | `cSleep` |
| Sauna | `sauna` | `illo-sauna.webp` | `cAct` |
| Jacuzzi | `jacuzzi` | `illo-jacuzzi.webp` | `cWater` |
| Spa | `spa` | `illo-spa.webp` | `cSleep` |
| Yoga Studio | `yoga` | `illo-yoga-studio.webp` | `cSleep` |
| Kids Pool | `kidspool` | `illo-kids-pool.webp` | `cWater` |
| Kids Play Area | `kidsplay` | `illo-kids-play-area.webp` | `cWater` |
| Cafe | `cafe` | `illo-cafe.webp` | `cAct` |
| Restaurant | `restaurant` | `illo-restaurant.webp` | `cAct` |
| Library | `library` | `illo-library.webp` | `cSleep` |
| Juice Bar | `juicebar` | `illo-juice-bar.webp` | `cNutri` |
| (spare) Cricket kit: bat, ball and stumps | none yet | `illo-cricket-kit.webp` | none |

The first three were called `illo-swim`, `illo-tt` and `illo-badminton` before; they were renamed to match the rest.

## Add a facility

1. Add the picture as `assets/facilities/illo-<facility name>.webp` (lower case, words joined by hyphens, about 1500 px wide, transparent background).
2. Add the id to `FacilityId` and an entry to `FACILITIES` in `src/features/facilities/data.ts`, its rules to `OFFER_CAPS` in `offerCaps.ts`, and its line in `about.ts`.
3. Add it to `ILLUSTRATIONS` in `photos.ts` and to `TINT` in `src/app/gym/facilities.tsx`. The compiler lists everything else that needs an entry.
4. Add the file to the `FILE` list of the Storybook page (`stories/FacilityIllustrations.stories.tsx`) and to the table above.

## Do and don't

- Do keep one picture per facility, in the same soft 3D style, with a transparent background.
- Do not crop the picture to a circle or a square; the card lets it reach into the corner.
- Do not draw text on a picture.

## Accessibility

The illustration is decoration: the card's heading already names the facility, so the picture on the card has no label of its own. In Storybook each one carries a label.
