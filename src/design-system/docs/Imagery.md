# Imagery

`src/design-system/stories/Imagery.stories.tsx`

Storybook: Patterns / Imagery

## Purpose

Every picture the app ships besides the 19 facility illustrations (see [Facility illustrations](FacilityIllustrations.md)). Each tile shows the picture, its file in `assets/` and where it is used.

## Groups

| Story | Folder | What is in it |
|---|---|---|
| Page end art | `assets/illustrations/` | `today-end.webp`, the picture above the line at the end of Today (PageEnd) |
| Facility photos | `assets/facilities/` | Heroes and gallery photos of the pool, table tennis, badminton court and cafe, plus `booking-confirmed.webp`. Steam Room, Yoga Studio and Squash Court borrow a photo until the gym adds its own |
| Exercise art | `assets/exercises/` | Illustrated figures for squat, leg press, walking lunges, leg curl, farmer's carry and plank. Other exercises keep the drawn figure |
| Form video stills | `assets/exercises/thumbs/` | One still per form video (`.mp4` of the same name beside it) |
| Brand, progress and device | `assets/brand/`, `assets/progress/`, `assets/device/` | Gym logo, trainer and profile pictures, before and after sample photos, the phone frame used in the web preview |

## Rules

- Name a file after what it shows (`leg-press.webp`), lower case, words joined with a hyphen.
- Use `.webp` for pictures and illustrations, `.jpg` for photos, `.png` only where transparency is needed.
- The gym's logo, trainer and member pictures and the facility photos are samples; the real ones come from the gym or the member.
- Give every picture an `accessibilityLabel`; mark a picture that only decorates as hidden from screen readers.
