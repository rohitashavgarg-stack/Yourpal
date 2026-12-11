# Screen map

For the developer. Every screen of the app: where its code is, how a member gets there, where it leads, which sheets it opens, which library pieces it is built from and what data it reads. Generated from the code by `node scripts/audit/screen-map.js` (a first draft: confirm the data lists against the code before building the backend). Generated 2026-12-11.

How to read it
- **Route** is the address of the screen (Expo Router: the file under `src/app` is the route).
- **Opens from** and **Leads to** are screens that link to each other with `router.push`, `router.replace` or a link. The tab bar (Today, Plans, Progress, Gym) is on every tab screen and is not repeated.
- A screen reached from inside a sheet (for example Food detail, opened from the meal log sheet) may not appear under the screen that opens the sheet. Its **Opens from** line names the code files that link to it.
- **Library pieces** are components from `src/design-system` (docs: `docs/design-system-components.md`). The text and row primitives are left out.
- **Data it reads** is what the screen takes from the app's state. Today all of it is **sample data** (`src/lib/data.ts`) or local state; none of it comes from a server yet. The table at the end lists what a backend has to supply.

## Main journeys

```mermaid
flowchart LR
  W[Welcome] --> L[Log in]
  L --> O[Onboarding, 15 steps]
  O --> T[Today]
  T --> WK[Active workout]
  WK --> F[Finish screen]
  T --> FD[Food detail]
  T --> CI[Check-in map]
  T --> G[Goal]
  T --> PR[Profile]
  T -->|tab| PL[Plans]
  T -->|tab| PG[Progress]
  T -->|tab| GY[Gym]
  PL --> LG[What did you eat]
  PL --> ED[Edit plan]
  GY --> MB[Membership]
  GY --> CH[Coach chat]
```

Onboarding steps, in order: welcome, facility, goal, experience, schedule, age, height, weight, target, plan, health, basics, consent (asks for notifications), building, ready.

## Screens

| Screen | Route | Code | Opens from | Leads to |
|---|---|---|---|---|
| Gym | `/gym` | `src/app/(tabs)/gym.tsx` | Tab bar: Gym | [Membership](#membership), [Attendance](#attendance), [Assessments](#assessments), [Coach](#coach), [Coach chat](#coach-chat), [PT package](#pt-package), [/gym/pt-packs](#gym-pt-packs), [/gym/facilities](#gym-facilities), [/gym/facility](#gym-facility), [Active workout](#active-workout), [Check-in map](#check-in-map), [/gym/membership-detail](#gym-membership-detail), [/gym/pt-pack](#gym-pt-pack) |
| Today | `/` | `src/app/(tabs)/index.tsx` | Tab bar: Today | [Your goal](#your-goal), [Confirm session](#confirm-session), [Plans](#plans), [Metric detail](#metric-detail), [Log weight](#log-weight), [Connected apps](#connected-apps), [Coach](#coach), [Active workout](#active-workout), [/plans/workout](#plans-workout), [Progress](#progress), [Membership](#membership), [Log height](#log-height), [Check-in map](#check-in-map), [/gym/facilities](#gym-facilities), [/profile/waiver](#profile-waiver), [Streaks and badges](#streaks-and-badges) |
| Plans | `/plans` | `src/app/(tabs)/plans.tsx` | Tab bar: Plans | [What changed](#what-changed), [Exercise](#exercise), [Ask coach](#ask-coach), [Active workout](#active-workout), [/plans/entries](#plans-entries), [Food detail](#food-detail), [/food-library](#food-library), [What did you eat?](#what-did-you-eat), [/plans/workout](#plans-workout) |
| Progress | `/progress` | `src/app/(tabs)/progress.tsx` | Tab bar: Progress | [Lift detail](#lift-detail), [Photos](#photos), [Metric detail](#metric-detail), [Streaks and badges](#streaks-and-badges), [/progress/muscles](#progress-muscles) |
| Check-in map | `/checkin` | `src/app/checkin.tsx` | From features/today/CheckInBar | [Active workout](#active-workout) |
| Coach | `/coach` | `src/app/coach.tsx` | From gym, gym/chat, features/gym/sheets, features/today/WorkoutCard | [Assessments](#assessments), [Plans](#plans), [Coach chat](#coach-chat) |
| Exercise search | `/exercise-search` | `src/app/exercise-search.tsx` | From features/workout/WorkoutSheets | [Active workout](#active-workout), [Coach chat](#coach-chat), [Plans](#plans) |
| /food-library | `/food-library` | `src/app/food-library.tsx` | From food-new, log-chat, progress/metric, features/plans/DietPlan | [Food detail](#food-detail), [/food-new](#food-new) |
| /food-new | `/food-new` | `src/app/food-new.tsx` | From food-library | [/food-library](#food-library), [Plans](#plans) |
| Food detail | `/food` | `src/app/food.tsx` | From food-library, features/plans/DietPlan, features/plans/Sheets, features/today/LogMealsSheet | [Coach chat](#coach-chat) |
| Your goal | `/goal-detail` | `src/app/goal-detail.tsx` | From design-system/patterns/GoalCard, features/today/TopCards | [Progress](#progress), [Change goal](#change-goal), [Assessments](#assessments) |
| Change goal | `/goal` | `src/app/goal.tsx` | From goal-detail | none found |
| /gym/assessment | `/gym/assessment` | `src/app/gym/assessment.tsx` | From gym/assessments | none found |
| Assessments | `/gym/assessments` | `src/app/gym/assessments.tsx` | From gym, coach, goal-detail | [/gym/assessment](#gym-assessment) |
| Attendance | `/gym/attendance` | `src/app/gym/attendance.tsx` | From gym | none found |
| /gym/booking-confirmed | `/gym/booking-confirmed` | `src/app/gym/booking-confirmed.tsx` | From features/facilities/ReviewSheet | none found |
| Coach chat | `/gym/chat` | `src/app/gym/chat.tsx` | From gym, gym/pt, features/coach/coach.ts | [Gym](#gym), [Coach](#coach) |
| Confirm session | `/gym/confirm` | `src/app/gym/confirm.tsx` | From features/gym/SessionSheet, features/today/ForYou, features/today/TopCards | [/gym/sessions](#gym-sessions), [Coach](#coach) |
| /gym/facilities | `/gym/facilities` | `src/app/gym/facilities.tsx` | From gym, features/today/CheckInBar | [/gym/facility](#gym-facility), [/gym/facility-slots](#gym-facility-slots), [/profile/booking-history](#profile-booking-history), [/gym/more-facilities](#gym-more-facilities) |
| /gym/facility-rules | `/gym/facility-rules` | `src/app/gym/facility-rules.tsx` | From features/facilities/IncludedFacilities | none found |
| /gym/facility-slots | `/gym/facility-slots` | `src/app/gym/facility-slots.tsx` | From gym/facilities, gym/facility, profile/booking-history, features/facilities/BookingsSheet | [/gym/booking-confirmed](#gym-booking-confirmed) |
| /gym/facility | `/gym/facility` | `src/app/gym/facility.tsx` | From gym, gym/facilities, features/facilities/DiscoverCard, features/facilities/FacilityOffer | [/gym/facility-slots](#gym-facility-slots) |
| /gym/membership-detail | `/gym/membership-detail` | `src/app/gym/membership-detail.tsx` | From gym/membership | [/gym/facility-rules](#gym-facility-rules), [/gym/pt-pack](#gym-pt-pack) |
| Membership | `/gym/membership` | `src/app/gym/membership.tsx` | From gym, features/today/ForYou, features/today/PaymentBanner | [/gym/membership-detail](#gym-membership-detail), [/gym/pt-pack](#gym-pt-pack) |
| /gym/more-facilities | `/gym/more-facilities` | `src/app/gym/more-facilities.tsx` | From gym/facilities | [/profile/subscriptions](#profile-subscriptions), [/gym/facility](#gym-facility) |
| /gym/payments | `/gym/payments` | `src/app/gym/payments.tsx` | Direct link | none found |
| /gym/pt-pack | `/gym/pt-pack` | `src/app/gym/pt-pack.tsx` | From gym/membership, gym/pt-packs | [/gym/membership-detail](#gym-membership-detail), [Your goal](#your-goal), [Confirm session](#confirm-session), [Plans](#plans) |
| /gym/pt-packs | `/gym/pt-packs` | `src/app/gym/pt-packs.tsx` | From gym | [/gym/pt-pack](#gym-pt-pack), [/gym/membership-detail](#gym-membership-detail) |
| PT package | `/gym/pt` | `src/app/gym/pt.tsx` | From gym | [Coach chat](#coach-chat), [/gym/sessions](#gym-sessions) |
| /gym/sessions | `/gym/sessions` | `src/app/gym/sessions.tsx` | From gym/confirm, gym/pt | [Your goal](#your-goal), [Confirm session](#confirm-session), [Plans](#plans) |
| Entry redirect | `/` | `src/app/index.tsx` | App start: sends the member to Welcome, Login or Today | [Welcome](#welcome), [Onboarding (frame)](#onboarding-frame) |
| /log-chat | `/log-chat` | `src/app/log-chat.tsx` | Direct link | [/food-library](#food-library) |
| Log height | `/log-height` | `src/app/log-height.tsx` | From profile/details, features/today/ForYou | [Metric detail](#metric-detail) |
| Log weight | `/log-weight` | `src/app/log-weight.tsx` | From profile/details, progress/metric, features/reminders/PushBanner, features/today/ForYou | [Metric detail](#metric-detail) |
| Log in | `/login` | `src/app/login.tsx` | From onboarding, welcome, features/shell/sheets | [Onboarding (frame)](#onboarding-frame), [Welcome](#welcome) |
| Notifications | `/notifications` | `src/app/notifications.tsx` | From components/GymHeader | none found |
| Onboarding (frame) | `/onboarding` | `src/app/onboarding.tsx` | From _layout, index, login, web/WebFrame | [Log in](#log-in), [Metric detail](#metric-detail) |
| Ask coach | `/plans/ask` | `src/app/plans/ask.tsx` | From plans/edit, features/plans/Sheets, features/plans/WorkoutPlan | [Plans](#plans) |
| Create a workout | `/plans/create` | `src/app/plans/create.tsx` | From features/plans/openers.ts | [Ask coach](#ask-coach), [/plans/entries](#plans-entries), [Exercise](#exercise), [Food detail](#food-detail), [What did you eat?](#what-did-you-eat), [Plans](#plans) |
| Edit plan | `/plans/edit` | `src/app/plans/edit.tsx` | From features/plans/openers.ts | [What did you eat?](#what-did-you-eat), [Ask coach](#ask-coach), [/plans/entries](#plans-entries), [Exercise](#exercise), [Food detail](#food-detail), [Plans](#plans), [Create a workout](#create-a-workout) |
| /plans/entries | `/plans/entries` | `src/app/plans/entries.tsx` | From plans/workout, features/plans/Sheets, features/plans/WorkoutPlan | [Plans](#plans) |
| Exercise | `/plans/exercise` | `src/app/plans/exercise.tsx` | From features/plans/Sheets, features/plans/WorkoutPlan | [Coach chat](#coach-chat), [Plans](#plans) |
| Workout history | `/plans/history` | `src/app/plans/history.tsx` | Direct link | [Ask coach](#ask-coach), [/plans/entries](#plans-entries), [Exercise](#exercise), [Food detail](#food-detail), [What did you eat?](#what-did-you-eat), [Plans](#plans) |
| What did you eat? | `/plans/log` | `src/app/plans/log.tsx` | From plans/edit, features/plans/DietPlan, features/plans/Sheets | [Plans](#plans) |
| What changed | `/plans/updated` | `src/app/plans/updated.tsx` | From features/plans/WorkoutPlan | [Plans](#plans) |
| /plans/workout | `/plans/workout` | `src/app/plans/workout.tsx` | From features/plans/DayTimeline, features/today/OtherWorkouts | [Active workout](#active-workout), [/plans/entries](#plans-entries), [What changed](#what-changed), [Exercise](#exercise), [Ask coach](#ask-coach) |
| Appearance | `/profile/appearance` | `src/app/profile/appearance.tsx` | Direct link | none found |
| /profile/booking-history | `/profile/booking-history` | `src/app/profile/booking-history.tsx` | From gym/facilities | [/gym/facility-slots](#gym-facility-slots) |
| Delete account | `/profile/delete` | `src/app/profile/delete.tsx` | Direct link | none found |
| My details | `/profile/details` | `src/app/profile/details.tsx` | Direct link | [Log height](#log-height), [Log weight](#log-weight), [Metric detail](#metric-detail) |
| Export my data | `/profile/export` | `src/app/profile/export.tsx` | Direct link | none found |
| Connected apps | `/profile/health` | `src/app/profile/health.tsx` | From features/today/Trackers | none found |
| Help and support | `/profile/help` | `src/app/profile/help.tsx` | Direct link | none found |
| Profile | `/profile` | `src/app/profile/index.tsx` | From components/GymHeader | [Join a programme](#join-a-programme), [Metric detail](#metric-detail), [Log weight](#log-weight), [Connected apps](#connected-apps), [Log in](#log-in) |
| Join a programme | `/profile/join` | `src/app/profile/join.tsx` | From profile/index, features/shell/Switcher | none found |
| /profile/language | `/profile/language` | `src/app/profile/language.tsx` | Direct link | none found |
| Notification settings | `/profile/notifications` | `src/app/profile/notifications.tsx` | Direct link | none found |
| /profile/preferences | `/profile/preferences` | `src/app/profile/preferences.tsx` | Direct link | none found |
| Privacy | `/profile/privacy` | `src/app/profile/privacy.tsx` | Direct link | none found |
| /profile/sound | `/profile/sound` | `src/app/profile/sound.tsx` | Direct link | none found |
| /profile/subscription-pay | `/profile/subscription-pay` | `src/app/profile/subscription-pay.tsx` | From features/subscriptions/plans | [/profile/subscription-plan](#profile-subscription-plan) |
| /profile/subscription-payments | `/profile/subscription-payments` | `src/app/profile/subscription-payments.tsx` | From profile/subscription | none found |
| /profile/subscription-plan | `/profile/subscription-plan` | `src/app/profile/subscription-plan.tsx` | From features/subscriptions/plans | [/profile/subscription-pay](#profile-subscription-pay) |
| /profile/subscription | `/profile/subscription` | `src/app/profile/subscription.tsx` | Direct link | [/profile/subscription-payments](#profile-subscription-payments) |
| /profile/subscriptions | `/profile/subscriptions` | `src/app/profile/subscriptions.tsx` | From gym/more-facilities | [/profile/subscription-plan](#profile-subscription-plan), [/profile/subscription-pay](#profile-subscription-pay) |
| Tracker designs | `/profile/tracker-designs` | `src/app/profile/tracker-designs.tsx` | Direct link | [Metric detail](#metric-detail), [Log weight](#log-weight), [Connected apps](#connected-apps) |
| Quick trackers | `/profile/trackers` | `src/app/profile/trackers.tsx` | Direct link | none found |
| Units and detail | `/profile/units` | `src/app/profile/units.tsx` | Direct link | none found |
| /profile/waiver | `/profile/waiver` | `src/app/profile/waiver.tsx` | From features/profile/WaiverCard | none found |
| Goal (progress) | `/progress/goal` | `src/app/progress/goal.tsx` | Direct link | [Plans](#plans) |
| Lift detail | `/progress/lift` | `src/app/progress/lift.tsx` | From progress | none found |
| Metric detail | `/progress/metric` | `src/app/progress/metric.tsx` | From progress, profile/index, features/body/BodyLog, features/today/StepsCards | [/food-library](#food-library), [Log weight](#log-weight), [Connected apps](#connected-apps) |
| /progress/muscles | `/progress/muscles` | `src/app/progress/muscles.tsx` | From features/progress/MusclesCard | none found |
| Photos | `/progress/photos` | `src/app/progress/photos.tsx` | From progress | none found |
| Streaks and badges | `/progress/streaks` | `src/app/progress/streaks.tsx` | From progress, features/streak/StreakChip | none found |
| Welcome | `/welcome` | `src/app/welcome.tsx` | From _layout, index, login | [Log in](#log-in) |
| Active workout | `/workout` | `src/app/workout.tsx` | From checkin, exercise-search, plans/workout, features/plans/WorkoutPlan | [Coach chat](#coach-chat), [Exercise search](#exercise-search) |

## Each screen in detail

### Gym

- Route `/gym`, code `src/app/(tabs)/gym.tsx`
- Opens from: [Coach chat](#coach-chat)
- Leads to: [Membership](#membership), [Attendance](#attendance), [Assessments](#assessments), [Coach](#coach), [Coach chat](#coach-chat), [PT package](#pt-package), [/gym/pt-packs](#gym-pt-packs), [/gym/facilities](#gym-facilities), [/gym/facility](#gym-facility), [Active workout](#active-workout), [Check-in map](#check-in-map), [/gym/membership-detail](#gym-membership-detail), [/gym/pt-pack](#gym-pt-pack)
- Sheets it opens: `DeclinePtSheet`, `BookingsSheet`
- Library pieces: `CardEdge`, `FadeIn`, `Button`, `Pressy`, `StatusDot`, `IconBadge`, `Chip`
- Data it reads: app state `onBreak`, `chat`, `ptLeft`, `loading`, `session`, `hasGym`, `ciOut`, `ciStart`, `ci`, `membership`, `offline`, `assess`; profile none; screen stores `gymStore`, `ptInviteStore`; sample data `fmtT`

### Today

- Route `/`, code `src/app/(tabs)/index.tsx`
- Opens from: Tab bar: Today
- Leads to: [Your goal](#your-goal), [Confirm session](#confirm-session), [Plans](#plans), [Metric detail](#metric-detail), [Log weight](#log-weight), [Connected apps](#connected-apps), [Coach](#coach), [Active workout](#active-workout), [/plans/workout](#plans-workout), [Progress](#progress), [Membership](#membership), [Log height](#log-height), [Check-in map](#check-in-map), [/gym/facilities](#gym-facilities), [/profile/waiver](#profile-waiver), [Streaks and badges](#streaks-and-badges)
- Sheets it opens: `QuickTipSheet`, `FlagSheet`, `UpdatesSheet`, `WaterSheet`, `HealthSheet`, `HealthConsentSheet`, `LogMealsSheet`, `MealLoggedSheet`, `DaySheet`, `DeclinePtSheet`, `BookingsSheet`, `FeedbackSheet`, `StepsSheet`
- Library pieces: `FadeIn`, `Button`, `Pressy`, `WorkoutCardPattern`, `IconBadge`, `CardEdge`, `PageEnd`, `Card`
- Data it reads: app state `loading`, `session`, `todayVariant`, `hc`, `wearable`, `time`, `wkDone`, `wkScenario`, `ci`, `scanFails`, `min`, `ciStart`, `ciOut`, `ciExtend`, `goal`, `awayDays`, `hasGym`, `dismissed`, `water`, `weight`, `plans`, `openMeal`, `ciAt`; profile `name`, `time`, `waiver`, `feedback`; screen stores `personalStore`, `todayUiStore`, `planStore`, `goalStore`, `stepsStore`, `goalV2Store`, `goalSizeStore`, `goalCardStore`, `topCardStore`, `gymStore`, `trackerDataStore`, `designStore`, `missedWkStore`, `coachStore`, `otherWkStore`, `ptInviteStore`, `reminderStore`, `greetStore`, `pushStore`; sample data `dur`, `fmtT`, `Meal`, `MealId`, `MEALS`, `KCAL_TARGET`, `TODAY_IDX`, `WEEK`, `MACRO_TARGET`

### Plans

- Route `/plans`, code `src/app/(tabs)/plans.tsx`
- Opens from: [Today](#today), [Coach](#coach), [Exercise search](#exercise-search), [/food-new](#food-new), [/gym/pt-pack](#gym-pt-pack), [/gym/sessions](#gym-sessions), [Ask coach](#ask-coach), [Create a workout](#create-a-workout), [Edit plan](#edit-plan), [/plans/entries](#plans-entries), [Exercise](#exercise), [Workout history](#workout-history), [What did you eat?](#what-did-you-eat), [What changed](#what-changed), [Goal (progress)](#goal-progress)
- Leads to: [What changed](#what-changed), [Exercise](#exercise), [Ask coach](#ask-coach), [Active workout](#active-workout), [/plans/entries](#plans-entries), [Food detail](#food-detail), [/food-library](#food-library), [What did you eat?](#what-did-you-eat), [/plans/workout](#plans-workout)
- Sheets it opens: `PlansCalendarSheet`, `LogPastWorkoutSheet`, `QtySheet`, `FoodActionsSheet`, `TimeSheet`, `LibrarySheet`, `ResetSheet`, `NutritionSheet`, `DietSwapSheet`
- Library pieces: `FadeIn`, `Button`, `Pressy`, `IconButton`, `Card`, `IconBadge`, `AmountStepper`, `FoodCard`
- Data it reads: app state `coachUpdated`, `planReq`, `offline`, `scanFails`, `session`, `min`, `meals`; profile `name`; screen stores none; sample data `basePlans`, `TODAY_IDX`, `MEALS`, `CatalogItem`, `KCAL_TARGET`, `MACRO_TARGET`, `MealId`, `LIBRARY`, `SWAPS`, `PlanDay`, `FoodType`, `Mode`, `fmtT`

### Progress

- Route `/progress`, code `src/app/(tabs)/progress.tsx`
- Opens from: [Today](#today), [Your goal](#your-goal)
- Leads to: [Lift detail](#lift-detail), [Photos](#photos), [Metric detail](#metric-detail), [Streaks and badges](#streaks-and-badges), [/progress/muscles](#progress-muscles)
- Sheets it opens: `ProgressMenuSheet`, `CalendarSheet`, `ReportSheet`
- Library pieces: `FadeIn`, `Callout`, `IconBadge`, `ProgressSegments`, `IconButton`, `MuscleRings`, `Pressy`, `Pill`
- Data it reads: app state `weight`, `water`, `hc`, `goal`, `wearable`, `assess`; profile none; screen stores `progressStore`, `goalV2Store`, `stepsStore`, `streakStore`; sample data `KCAL_TARGET`

### Check-in map

- Route `/checkin`, code `src/app/checkin.tsx`
- Opens from: [Gym](#gym), [Today](#today)
- Leads to: [Active workout](#active-workout)
- Sheets it opens: none
- Library pieces: `Button`, `FadeIn`, `IconBadge`
- Data it reads: app state `ci`, `ciStart`, `ciOut`, `ciExtend`, `ciAt`; profile none; screen stores `workoutUiStore`; sample data `fmtT`, `Ex`, `legDay`, `SetT`

### Coach

- Route `/coach`, code `src/app/coach.tsx`
- Opens from: [Gym](#gym), [Today](#today), [Coach chat](#coach-chat), [Confirm session](#confirm-session)
- Leads to: [Assessments](#assessments), [Plans](#plans), [Coach chat](#coach-chat)
- Sheets it opens: none
- Library pieces: `Button`, `Card`, `SectionLabel`, `Pressy`, `IconBadge`
- Data it reads: app state `assess`; profile none; screen stores `coachStore`; sample data none

### Exercise search

- Route `/exercise-search`, code `src/app/exercise-search.tsx`
- Opens from: [Active workout](#active-workout)
- Leads to: [Active workout](#active-workout), [Coach chat](#coach-chat), [Plans](#plans)
- Sheets it opens: none
- Library pieces: `Pill`, `Field`, `Pressy`, `IconBadge`, `Button`
- Data it reads: app state `session`; profile none; screen stores none; sample data `LIBRARY`, `Ex`, `SetT`

### /food-library

- Route `/food-library`, code `src/app/food-library.tsx`
- Opens from: [Plans](#plans), [/food-new](#food-new), [/log-chat](#log-chat), [Metric detail](#metric-detail)
- Leads to: [Food detail](#food-detail), [/food-new](#food-new)
- Sheets it opens: `AteSomethingElse`
- Library pieces: `IconButton`, `Button`, `Field`, `Option`, `FoodCard`, `AmountStepper`
- Data it reads: app state `meals`, `min`, `scanFails`; profile none; screen stores none; sample data `CATALOG`, `CatalogItem`, `FoodCat`, `MealId`, `SWAPS`, `FoodType`, `MEALS`, `Mode`, `TODAY_IDX`, `fmtT`, `dur`, `Meal`, `SCAN_RESULT`

### /food-new

- Route `/food-new`, code `src/app/food-new.tsx`
- Opens from: [/food-library](#food-library)
- Leads to: [/food-library](#food-library), [Plans](#plans)
- Sheets it opens: `IngredientForm`, `MicroForm`
- Library pieces: `Field`, `Pressy`, `Button`, `Option`, `IconButton`
- Data it reads: app state none; profile none; screen stores none; sample data `CatalogItem`, `FoodType`, `MEALS`

### Food detail

- Route `/food`, code `src/app/food.tsx`
- Opens from: [Plans](#plans), [/food-library](#food-library), [Create a workout](#create-a-workout), [Edit plan](#edit-plan), [Workout history](#workout-history)
- Leads to: [Coach chat](#coach-chat)
- Sheets it opens: `QuickLogSheet`
- Library pieces: `Button`, `ScanBracket`, `IconBadge`, `Pressy`, `Chip`, `Card`, `FadeIn`, `ProgressBar`
- Data it reads: app state `meals`, `min`; profile none; screen stores none; sample data `CATALOG`, `FOOD_DB`, `FoodType`, `KCAL_TARGET`, `MACRO_TARGET`, `MealId`, `dur`, `fmtT`, `Meal`, `MEALS`

### Your goal

- Route `/goal-detail`, code `src/app/goal-detail.tsx`
- Opens from: [Today](#today), [/gym/pt-pack](#gym-pt-pack), [/gym/sessions](#gym-sessions)
- Leads to: [Progress](#progress), [Change goal](#change-goal), [Assessments](#assessments)
- Sheets it opens: none
- Library pieces: `Card`, `Button`, `IconBadge`, `Pressy`, `SectionLabel`, `ProgressBar`, `TopGlow`
- Data it reads: app state `goal`, `assess`, `weight`, `water`; profile none; screen stores `goalV2Store`, `stepsStore`, `streakStore`; sample data `KCAL_TARGET`

### Change goal

- Route `/goal`, code `src/app/goal.tsx`
- Opens from: [Your goal](#your-goal)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Button`, `Pressy`, `CardEdge`, `Chip`
- Data it reads: app state `goal`; profile none; screen stores `goalsStore`; sample data none

### /gym/assessment

- Route `/gym/assessment`, code `src/app/gym/assessment.tsx`
- Opens from: [Assessments](#assessments)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Chip`, `CardEdge`, `SectionLabel`, `TopGlow`, `IconBadge`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Assessments

- Route `/gym/assessments`, code `src/app/gym/assessments.tsx`
- Opens from: [Gym](#gym), [Coach](#coach), [Your goal](#your-goal)
- Leads to: [/gym/assessment](#gym-assessment)
- Sheets it opens: none
- Library pieces: `IconBadge`, `Pressy`, `CardEdge`, `TopGlow`, `Card`, `Chip`
- Data it reads: app state `membership`, `chat`, `offline`, `assess`, `onBreak`; profile none; screen stores `gymStore`; sample data none

### Attendance

- Route `/gym/attendance`, code `src/app/gym/attendance.tsx`
- Opens from: [Gym](#gym)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Pressy`, `Card`, `TopGlow`, `CardEdge`, `IconBadge`, `StatusDot`, `FadeIn`
- Data it reads: app state `membership`, `chat`, `offline`, `assess`, `onBreak`; profile none; screen stores `gymStore`; sample data none

### /gym/booking-confirmed

- Route `/gym/booking-confirmed`, code `src/app/gym/booking-confirmed.tsx`
- Opens from: [/gym/facility-slots](#gym-facility-slots)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Button`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Coach chat

- Route `/gym/chat`, code `src/app/gym/chat.tsx`
- Opens from: [Gym](#gym), [Coach](#coach), [Exercise search](#exercise-search), [Food detail](#food-detail), [PT package](#pt-package), [Exercise](#exercise), [Active workout](#active-workout)
- Leads to: [Gym](#gym), [Coach](#coach)
- Sheets it opens: `AttachSheet`
- Library pieces: `Pressy`, `FadeIn`, `Button`, `IconButton`, `Callout`
- Data it reads: app state `chat`, `offline`, `membership`, `assess`, `onBreak`; profile none; screen stores `gymStore`, `coachStore`; sample data none

### Confirm session

- Route `/gym/confirm`, code `src/app/gym/confirm.tsx`
- Opens from: [Today](#today), [/gym/pt-pack](#gym-pt-pack), [/gym/sessions](#gym-sessions)
- Leads to: [/gym/sessions](#gym-sessions), [Coach](#coach)
- Sheets it opens: `FlagSheet`
- Library pieces: `FadeIn`, `Pressy`, `Card`, `Field`, `Button`
- Data it reads: app state `ptLeft`, `membership`, `chat`, `offline`, `assess`, `onBreak`; profile none; screen stores `gymStore`; sample data none

### /gym/facilities

- Route `/gym/facilities`, code `src/app/gym/facilities.tsx`
- Opens from: [Gym](#gym), [Today](#today)
- Leads to: [/gym/facility](#gym-facility), [/gym/facility-slots](#gym-facility-slots), [/profile/booking-history](#profile-booking-history), [/gym/more-facilities](#gym-more-facilities)
- Sheets it opens: none
- Library pieces: `Pressy`, `GlassBackdrop`, `Card`, `ProgressiveBlur`, `Pill`, `Button`
- Data it reads: app state `ptLeft`, `membership`; profile none; screen stores `ptInviteStore`; sample data none

### /gym/facility-rules

- Route `/gym/facility-rules`, code `src/app/gym/facility-rules.tsx`
- Opens from: [/gym/membership-detail](#gym-membership-detail)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `IconBadge`, `Chip`
- Data it reads: app state none; profile none; screen stores none; sample data none

### /gym/facility-slots

- Route `/gym/facility-slots`, code `src/app/gym/facility-slots.tsx`
- Opens from: [/gym/facilities](#gym-facilities), [/gym/facility](#gym-facility), [/profile/booking-history](#profile-booking-history)
- Leads to: [/gym/booking-confirmed](#gym-booking-confirmed)
- Sheets it opens: `ReviewSheet`
- Library pieces: `Pressy`, `GlassBackdrop`, `Button`, `SheetFooter`
- Data it reads: app state none; profile none; screen stores none; sample data none

### /gym/facility

- Route `/gym/facility`, code `src/app/gym/facility.tsx`
- Opens from: [Gym](#gym), [/gym/facilities](#gym-facilities), [/gym/more-facilities](#gym-more-facilities)
- Leads to: [/gym/facility-slots](#gym-facility-slots)
- Sheets it opens: `RequestSheet`
- Library pieces: `Pressy`, `GlassBackdrop`, `Button`, `FadeIn`, `IconButton`, `CardEdge`, `SheetFooter`
- Data it reads: app state none; profile none; screen stores none; sample data none

### /gym/membership-detail

- Route `/gym/membership-detail`, code `src/app/gym/membership-detail.tsx`
- Opens from: [Gym](#gym), [Membership](#membership), [/gym/pt-pack](#gym-pt-pack), [/gym/pt-packs](#gym-pt-packs)
- Leads to: [/gym/facility-rules](#gym-facility-rules), [/gym/pt-pack](#gym-pt-pack)
- Sheets it opens: none
- Library pieces: `IconBadge`, `CardEdge`, `ProgressSegments`, `Pressy`, `Chip`, `Button`
- Data it reads: app state `onBreak`, `ptLeft`, `membership`, `chat`, `offline`, `assess`; profile `name`; screen stores `gymStore`, `ptInviteStore`; sample data none

### Membership

- Route `/gym/membership`, code `src/app/gym/membership.tsx`
- Opens from: [Gym](#gym), [Today](#today)
- Leads to: [/gym/membership-detail](#gym-membership-detail), [/gym/pt-pack](#gym-pt-pack)
- Sheets it opens: none
- Library pieces: `SectionLabel`, `Chip`, `CardEdge`, `Pressy`, `NameAvatar`, `TopGlow`, `Segmented`
- Data it reads: app state `membership`, `chat`, `offline`, `assess`, `onBreak`, `ptLeft`; profile none; screen stores `gymStore`, `ptInviteStore`; sample data none

### /gym/more-facilities

- Route `/gym/more-facilities`, code `src/app/gym/more-facilities.tsx`
- Opens from: [/gym/facilities](#gym-facilities)
- Leads to: [/profile/subscriptions](#profile-subscriptions), [/gym/facility](#gym-facility)
- Sheets it opens: none
- Library pieces: `Button`
- Data it reads: app state `ptLeft`, `membership`; profile none; screen stores `ptInviteStore`; sample data none

### /gym/payments

- Route `/gym/payments`, code `src/app/gym/payments.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `SubPage`, `Chip`, `IconButton`
- Data it reads: app state `ptLeft`, `membership`; profile `name`; screen stores `ptInviteStore`; sample data none

### /gym/pt-pack

- Route `/gym/pt-pack`, code `src/app/gym/pt-pack.tsx`
- Opens from: [Gym](#gym), [/gym/membership-detail](#gym-membership-detail), [Membership](#membership), [/gym/pt-packs](#gym-pt-packs)
- Leads to: [/gym/membership-detail](#gym-membership-detail), [Your goal](#your-goal), [Confirm session](#confirm-session), [Plans](#plans)
- Sheets it opens: `SessionSheet`, `FlagSheet`, `UpdatesSheet`
- Library pieces: `Chip`, `CardEdge`
- Data it reads: app state `membership`, `chat`, `offline`, `assess`, `onBreak`, `ptLeft`, `hc`, `wearable`, `awayDays`, `todayVariant`, `dismissed`; profile `name`; screen stores `gymStore`, `ptInviteStore`; sample data `KCAL_TARGET`

### /gym/pt-packs

- Route `/gym/pt-packs`, code `src/app/gym/pt-packs.tsx`
- Opens from: [Gym](#gym)
- Leads to: [/gym/pt-pack](#gym-pt-pack), [/gym/membership-detail](#gym-membership-detail)
- Sheets it opens: none
- Library pieces: `Pressy`, `CardEdge`, `TopGlow`
- Data it reads: app state `membership`, `chat`, `offline`, `assess`, `onBreak`, `ptLeft`; profile none; screen stores `gymStore`, `ptInviteStore`; sample data none

### PT package

- Route `/gym/pt`, code `src/app/gym/pt.tsx`
- Opens from: [Gym](#gym)
- Leads to: [Coach chat](#coach-chat), [/gym/sessions](#gym-sessions)
- Sheets it opens: none
- Library pieces: `TopGlow`, `Button`, `IconBadge`, `CardEdge`
- Data it reads: app state `ptLeft`, `membership`, `goal`, `chat`, `offline`, `assess`, `onBreak`; profile none; screen stores `gymStore`, `ptInviteStore`, `goalV2Store`; sample data none

### /gym/sessions

- Route `/gym/sessions`, code `src/app/gym/sessions.tsx`
- Opens from: [Confirm session](#confirm-session), [PT package](#pt-package)
- Leads to: [Your goal](#your-goal), [Confirm session](#confirm-session), [Plans](#plans)
- Sheets it opens: `SessionSheet`, `FlagSheet`, `UpdatesSheet`
- Library pieces: `CardEdge`, `Button`, `Pressy`
- Data it reads: app state `hc`, `wearable`, `awayDays`, `todayVariant`, `dismissed`, `membership`, `chat`, `offline`, `assess`, `onBreak`; profile `name`; screen stores `gymStore`; sample data `KCAL_TARGET`

### Entry redirect

- Route `/`, code `src/app/index.tsx`
- Opens from: App start: sends the member to Welcome, Login or Today
- Leads to: [Welcome](#welcome), [Onboarding (frame)](#onboarding-frame)
- Sheets it opens: none
- Library pieces: none
- Data it reads: app state none; profile none; screen stores none; sample data none

### /log-chat

- Route `/log-chat`, code `src/app/log-chat.tsx`
- Opens from: Direct link
- Leads to: [/food-library](#food-library)
- Sheets it opens: none
- Library pieces: `GrowFrame`, `IconButton`, `FadeIn`, `FoodCard`, `Button`, `Option`, `ChatBar`
- Data it reads: app state `meals`; profile none; screen stores none; sample data `KCAL_TARGET`, `MealId`, `parseFood`, `Parsed`, `SCAN_RESULT`, `dur`, `fmtT`, `Meal`, `MEALS`

### Log height

- Route `/log-height`, code `src/app/log-height.tsx`
- Opens from: [Today](#today), [My details](#my-details)
- Leads to: [Metric detail](#metric-detail)
- Sheets it opens: `WeighDateSheet`
- Library pieces: none
- Data it reads: app state `weight`; profile `weightKg`, `heightCm`; screen stores none; sample data none

### Log weight

- Route `/log-weight`, code `src/app/log-weight.tsx`
- Opens from: [Today](#today), [My details](#my-details), [Profile](#profile), [Tracker designs](#tracker-designs), [Metric detail](#metric-detail)
- Leads to: [Metric detail](#metric-detail)
- Sheets it opens: `WeighDateSheet`
- Library pieces: none
- Data it reads: app state `weight`; profile `weightKg`, `heightCm`; screen stores none; sample data none

### Log in

- Route `/login`, code `src/app/login.tsx`
- Opens from: [Onboarding (frame)](#onboarding-frame), [Profile](#profile), [Welcome](#welcome)
- Leads to: [Onboarding (frame)](#onboarding-frame), [Welcome](#welcome)
- Sheets it opens: `CountrySheet`
- Library pieces: `FadeIn`, `Button`, `Pressy`, `Field`, `Callout`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Notifications

- Route `/notifications`, code `src/app/notifications.tsx`
- Opens from: From components/GymHeader
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Pressy`, `FadeIn`, `Pill`, `CardEdge`, `IconBadge`
- Data it reads: app state `notifsRead`; profile none; screen stores `gymStore`; sample data none

### Onboarding (frame)

- Route `/onboarding`, code `src/app/onboarding.tsx`
- Opens from: [Today](#today), [Log in](#log-in)
- Leads to: [Log in](#log-in), [Metric detail](#metric-detail)
- Sheets it opens: `View`, `DateSheet`, `WeighDateSheet`
- Library pieces: `IconBadge`, `FadeIn`, `Pressy`, `Card`, `Pill`, `Button`, `Option`, `Chip`
- Data it reads: app state `goal`, `weight`; profile `exp`, `gender`, `dob`, `heightCm`, `weightKg`, `photosPrivate`; screen stores `onbStore`, `goalV2Store`, `stepsStore`; sample data `KCAL_TARGET`

### Ask coach

- Route `/plans/ask`, code `src/app/plans/ask.tsx`
- Opens from: [Plans](#plans), [Create a workout](#create-a-workout), [Edit plan](#edit-plan), [Workout history](#workout-history), [/plans/workout](#plans-workout)
- Leads to: [Plans](#plans)
- Sheets it opens: none
- Library pieces: `Pill`, `FadeIn`, `Button`
- Data it reads: app state `offline`; profile none; screen stores none; sample data `PlanDay`, `FoodType`, `MealId`, `MEALS`, `Mode`, `TODAY_IDX`, `fmtT`

### Create a workout

- Route `/plans/create`, code `src/app/plans/create.tsx`
- Opens from: [Edit plan](#edit-plan)
- Leads to: [Ask coach](#ask-coach), [/plans/entries](#plans-entries), [Exercise](#exercise), [Food detail](#food-detail), [What did you eat?](#what-did-you-eat), [Plans](#plans)
- Sheets it opens: `LibrarySheet`, `ResetSheet`, `NutritionSheet`, `DietSwapSheet`
- Library pieces: `Button`, `Field`, `Pill`, `Card`, `Pressy`
- Data it reads: app state `offline`; profile `name`; screen stores none; sample data `PlanDay`, `basePlans`, `LIBRARY`, `MealId`, `SWAPS`, `FoodType`, `MEALS`, `Mode`, `TODAY_IDX`, `fmtT`

### Edit plan

- Route `/plans/edit`, code `src/app/plans/edit.tsx`
- Opens from: From features/plans/openers.ts
- Leads to: [What did you eat?](#what-did-you-eat), [Ask coach](#ask-coach), [/plans/entries](#plans-entries), [Exercise](#exercise), [Food detail](#food-detail), [Plans](#plans), [Create a workout](#create-a-workout)
- Sheets it opens: `DiscardSheet`, `LibrarySheet`, `EditItemSheet`, `ResetSheet`, `NutritionSheet`, `DietSwapSheet`
- Library pieces: `Button`, `Pressy`
- Data it reads: app state `offline`; profile `name`; screen stores none; sample data `basePlans`, `LIBRARY`, `MealId`, `SWAPS`, `MEALS`, `FoodType`, `Mode`, `TODAY_IDX`, `fmtT`

### /plans/entries

- Route `/plans/entries`, code `src/app/plans/entries.tsx`
- Opens from: [Plans](#plans), [Create a workout](#create-a-workout), [Edit plan](#edit-plan), [Workout history](#workout-history), [/plans/workout](#plans-workout)
- Leads to: [Plans](#plans)
- Sheets it opens: none
- Library pieces: `AmountStepper`, `Pressy`, `CardEdge`, `Button`
- Data it reads: app state `pastLogs`; profile none; screen stores none; sample data `fmtT`, `FoodType`, `MealId`, `MEALS`, `Mode`, `TODAY_IDX`

### Exercise

- Route `/plans/exercise`, code `src/app/plans/exercise.tsx`
- Opens from: [Plans](#plans), [Create a workout](#create-a-workout), [Edit plan](#edit-plan), [Workout history](#workout-history), [/plans/workout](#plans-workout)
- Leads to: [Coach chat](#coach-chat), [Plans](#plans)
- Sheets it opens: none
- Library pieces: `Card`, `IconButton`, `CardEdge`, `Button`
- Data it reads: app state `offline`; profile none; screen stores none; sample data `PlanDay`, `Ex`, `SetT`

### Workout history

- Route `/plans/history`, code `src/app/plans/history.tsx`
- Opens from: Direct link
- Leads to: [Ask coach](#ask-coach), [/plans/entries](#plans-entries), [Exercise](#exercise), [Food detail](#food-detail), [What did you eat?](#what-did-you-eat), [Plans](#plans)
- Sheets it opens: `HistSheet`, `LibrarySheet`, `ResetSheet`, `NutritionSheet`, `DietSwapSheet`
- Library pieces: `Card`, `Pressy`, `IconBadge`
- Data it reads: app state none; profile `name`; screen stores none; sample data `PlanDay`, `basePlans`, `LIBRARY`, `MealId`, `SWAPS`

### What did you eat?

- Route `/plans/log`, code `src/app/plans/log.tsx`
- Opens from: [Plans](#plans), [Create a workout](#create-a-workout), [Edit plan](#edit-plan), [Workout history](#workout-history)
- Leads to: [Plans](#plans)
- Sheets it opens: `TimeSheet`
- Library pieces: `FadeIn`, `Card`, `Button`, `ScanBracket`, `Pressy`, `Pill`, `IconBadge`, `Field`
- Data it reads: app state `scanFails`, `min`, `meals`; profile none; screen stores none; sample data `FoodType`, `MealId`, `MEALS`, `PlanDay`, `Mode`, `TODAY_IDX`, `fmtT`

### What changed

- Route `/plans/updated`, code `src/app/plans/updated.tsx`
- Opens from: [Plans](#plans), [/plans/workout](#plans-workout)
- Leads to: [Plans](#plans)
- Sheets it opens: none
- Library pieces: `Card`, `FadeIn`, `Button`
- Data it reads: app state `session`; profile none; screen stores none; sample data `TODAY_IDX`, `PlanDay`, `FoodType`, `MealId`, `MEALS`, `Mode`, `fmtT`

### /plans/workout

- Route `/plans/workout`, code `src/app/plans/workout.tsx`
- Opens from: [Today](#today), [Plans](#plans)
- Leads to: [Active workout](#active-workout), [/plans/entries](#plans-entries), [What changed](#what-changed), [Exercise](#exercise), [Ask coach](#ask-coach)
- Sheets it opens: `LogPastWorkoutSheet`
- Library pieces: `Button`, `TopGlow`
- Data it reads: app state `session`, `coachUpdated`, `planReq`; profile none; screen stores none; sample data `TODAY_IDX`, `FoodType`, `MealId`, `MEALS`, `Mode`, `fmtT`

### Appearance

- Route `/profile/appearance`, code `src/app/profile/appearance.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Pressy`, `IconBadge`
- Data it reads: app state none; profile none; screen stores none; sample data none

### /profile/booking-history

- Route `/profile/booking-history`, code `src/app/profile/booking-history.tsx`
- Opens from: [/gym/facilities](#gym-facilities)
- Leads to: [/gym/facility-slots](#gym-facility-slots)
- Sheets it opens: `BookingsSheet`
- Library pieces: `Pill`, `Pressy`, `SubPage`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Delete account

- Route `/profile/delete`, code `src/app/profile/delete.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Button`, `Callout`, `Field`
- Data it reads: app state none; profile none; screen stores none; sample data none

### My details

- Route `/profile/details`, code `src/app/profile/details.tsx`
- Opens from: Direct link
- Leads to: [Log height](#log-height), [Log weight](#log-weight), [Metric detail](#metric-detail)
- Sheets it opens: `PhotoSheet`, `ChangePhoneSheet`, `ChangeEmailSheet`, `GenderSheet`, `DobSheet`, `WeighDateSheet`
- Library pieces: `Button`, `Field`, `Pressy`, `CardEdge`, `FadeIn`
- Data it reads: app state `weight`; profile `email`, `dob`, `weightKg`, `heightCm`, `gender`; screen stores none; sample data none

### Export my data

- Route `/profile/export`, code `src/app/profile/export.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `FadeIn`, `ProgressBar`, `Button`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Connected apps

- Route `/profile/health`, code `src/app/profile/health.tsx`
- Opens from: [Today](#today), [Profile](#profile), [Tracker designs](#tracker-designs), [Metric detail](#metric-detail)
- Leads to: none found
- Sheets it opens: `View`
- Library pieces: `Button`, `IconBadge`, `Card`, `Pressy`
- Data it reads: app state `hc`, `wearable`; profile none; screen stores none; sample data none

### Help and support

- Route `/profile/help`, code `src/app/profile/help.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Pressy`, `FadeIn`, `Button`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Profile

- Route `/profile`, code `src/app/profile/index.tsx`
- Opens from: From components/GymHeader
- Leads to: [Join a programme](#join-a-programme), [Metric detail](#metric-detail), [Log weight](#log-weight), [Connected apps](#connected-apps), [Log in](#log-in)
- Sheets it opens: `LogoutSheet`, `FeedbackSheet`, `StepsSheet`, `WaterSheet`, `HealthSheet`, `HealthConsentSheet`
- Library pieces: `Button`, `Pressy`, `CardEdge`, `Chip`, `FadeIn`
- Data it reads: app state `hasGym`, `hc`, `water`, `min`, `weight`, `wearable`, `goal`; profile `language`, `timer`, `feedback`; screen stores `stepsStore`, `trackerDataStore`, `personalStore`, `designStore`, `goalV2Store`, `subStore`; sample data none

### Join a programme

- Route `/profile/join`, code `src/app/profile/join.tsx`
- Opens from: [Profile](#profile)
- Leads to: none found
- Sheets it opens: `JoinConsentSheet`
- Library pieces: `FadeIn`, `Field`, `Button`
- Data it reads: app state none; profile none; screen stores none; sample data none

### /profile/language

- Route `/profile/language`, code `src/app/profile/language.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `CardEdge`, `Pressy`
- Data it reads: app state none; profile `language`; screen stores none; sample data none

### Notification settings

- Route `/profile/notifications`, code `src/app/profile/notifications.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `FadeIn`, `Button`
- Data it reads: app state `min`, `water`, `hc`; profile `notifications`; screen stores `reminderStore`, `goalCardStore`; sample data `fmtT`, `MEALS`

### /profile/preferences

- Route `/profile/preferences`, code `src/app/profile/preferences.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Pill`, `Button`, `Card`, `FadeIn`, `NoteField`
- Data it reads: app state none; profile `gender`; screen stores none; sample data none

### Privacy

- Route `/profile/privacy`, code `src/app/profile/privacy.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: none
- Data it reads: app state none; profile none; screen stores none; sample data none

### /profile/sound

- Route `/profile/sound`, code `src/app/profile/sound.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `CardEdge`, `Button`
- Data it reads: app state none; profile `timer`; screen stores none; sample data none

### /profile/subscription-pay

- Route `/profile/subscription-pay`, code `src/app/profile/subscription-pay.tsx`
- Opens from: [/profile/subscription-plan](#profile-subscription-plan), [/profile/subscriptions](#profile-subscriptions)
- Leads to: [/profile/subscription-plan](#profile-subscription-plan)
- Sheets it opens: `BuyPlanSheet`
- Library pieces: `Button`, `SubPage`, `TopGlow`, `CardEdge`
- Data it reads: app state none; profile `name`; screen stores `subStore`; sample data none

### /profile/subscription-payments

- Route `/profile/subscription-payments`, code `src/app/profile/subscription-payments.tsx`
- Opens from: [/profile/subscription](#profile-subscription)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `SubPage`, `TopGlow`, `Pill`, `CardEdge`
- Data it reads: app state none; profile `name`; screen stores `subStore`; sample data none

### /profile/subscription-plan

- Route `/profile/subscription-plan`, code `src/app/profile/subscription-plan.tsx`
- Opens from: [/profile/subscription-pay](#profile-subscription-pay), [/profile/subscriptions](#profile-subscriptions)
- Leads to: [/profile/subscription-pay](#profile-subscription-pay)
- Sheets it opens: `BuyPlanSheet`
- Library pieces: `SubPage`, `SectionLabel`, `CardEdge`, `TopGlow`, `Button`
- Data it reads: app state none; profile none; screen stores `subStore`; sample data none

### /profile/subscription

- Route `/profile/subscription`, code `src/app/profile/subscription.tsx`
- Opens from: Direct link
- Leads to: [/profile/subscription-payments](#profile-subscription-payments)
- Sheets it opens: `CancelSubSheet`
- Library pieces: `SubPage`, `SectionLabel`, `CardEdge`, `Button`, `TopGlow`
- Data it reads: app state none; profile `name`; screen stores `subStore`; sample data none

### /profile/subscriptions

- Route `/profile/subscriptions`, code `src/app/profile/subscriptions.tsx`
- Opens from: [/gym/more-facilities](#gym-more-facilities)
- Leads to: [/profile/subscription-plan](#profile-subscription-plan), [/profile/subscription-pay](#profile-subscription-pay)
- Sheets it opens: none
- Library pieces: `Button`, `CardEdge`, `SubPage`, `TopGlow`, `Segmented`
- Data it reads: app state none; profile `name`; screen stores `subStore`; sample data none

### Tracker designs

- Route `/profile/tracker-designs`, code `src/app/profile/tracker-designs.tsx`
- Opens from: Direct link
- Leads to: [Metric detail](#metric-detail), [Log weight](#log-weight), [Connected apps](#connected-apps)
- Sheets it opens: `StepsSheet`, `WaterSheet`, `HealthSheet`, `HealthConsentSheet`
- Library pieces: `Pressy`, `IconBadge`
- Data it reads: app state `hc`, `water`, `min`, `weight`, `wearable`; profile none; screen stores `stepsStore`, `designStore`, `trackerDataStore`, `personalStore`; sample data none

### Quick trackers

- Route `/profile/trackers`, code `src/app/profile/trackers.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `FadeIn`
- Data it reads: app state `hc`, `wearable`; profile none; screen stores none; sample data none

### Units and detail

- Route `/profile/units`, code `src/app/profile/units.tsx`
- Opens from: Direct link
- Leads to: none found
- Sheets it opens: none
- Library pieces: `Pill`
- Data it reads: app state none; profile none; screen stores none; sample data none

### /profile/waiver

- Route `/profile/waiver`, code `src/app/profile/waiver.tsx`
- Opens from: [Today](#today)
- Leads to: none found
- Sheets it opens: `SignSheet`
- Library pieces: `Button`, `Chip`, `CardEdge`, `TopGlow`, `IconBadge`, `Pressy`
- Data it reads: app state none; profile `waiver`; screen stores none; sample data none

### Goal (progress)

- Route `/progress/goal`, code `src/app/progress/goal.tsx`
- Opens from: Direct link
- Leads to: [Plans](#plans)
- Sheets it opens: `DateSheet`
- Library pieces: `Pill`, `Button`, `Card`, `FadeIn`
- Data it reads: app state `goal`, `hc`, `assess`; profile none; screen stores `goalV2Store`, `stepsStore`, `progressStore`; sample data `KCAL_TARGET`

### Lift detail

- Route `/progress/lift`, code `src/app/progress/lift.tsx`
- Opens from: [Progress](#progress)
- Leads to: none found
- Sheets it opens: `CalendarSheet`
- Library pieces: `FadeIn`, `Pill`, `Card`, `IconBadge`, `Pressy`
- Data it reads: app state `goal`, `hc`, `assess`; profile none; screen stores `progressStore`, `goalV2Store`, `stepsStore`; sample data `KCAL_TARGET`

### Metric detail

- Route `/progress/metric`, code `src/app/progress/metric.tsx`
- Opens from: [Today](#today), [Progress](#progress), [Log height](#log-height), [Log weight](#log-weight), [Onboarding (frame)](#onboarding-frame), [My details](#my-details), [Profile](#profile), [Tracker designs](#tracker-designs)
- Leads to: [/food-library](#food-library), [Log weight](#log-weight), [Connected apps](#connected-apps)
- Sheets it opens: `StepsSheet`, `WaterSheet`, `ManualLogSheet`, `HealthSheet`, `HealthConsentSheet`, `CalendarSheet`
- Library pieces: `Button`, `Pill`, `Card`, `IconBadge`, `FadeIn`, `Callout`, `Field`
- Data it reads: app state `weight`, `water`, `hc`, `min`, `wearable`, `goal`, `assess`, `ptLeft`, `membership`; profile none; screen stores `progressStore`, `stepsStore`, `trackerDataStore`, `personalStore`, `designStore`, `goalV2Store`, `ptInviteStore`; sample data `KCAL_TARGET`, `dur`, `fmtT`, `Meal`, `MealId`, `MEALS`

### /progress/muscles

- Route `/progress/muscles`, code `src/app/progress/muscles.tsx`
- Opens from: [Progress](#progress)
- Leads to: none found
- Sheets it opens: `CalendarSheet`
- Library pieces: `TopGlow`, `MuscleRings`, `MuscleThumb`
- Data it reads: app state none; profile none; screen stores `progressStore`; sample data none

### Photos

- Route `/progress/photos`, code `src/app/progress/photos.tsx`
- Opens from: [Progress](#progress)
- Leads to: none found
- Sheets it opens: `View`
- Library pieces: `Pressy`, `IconBadge`, `Button`, `FadeIn`, `TopGlow`
- Data it reads: app state `goal`, `hc`, `assess`; profile none; screen stores `progressStore`, `goalV2Store`; sample data none

### Streaks and badges

- Route `/progress/streaks`, code `src/app/progress/streaks.tsx`
- Opens from: [Today](#today), [Progress](#progress)
- Leads to: none found
- Sheets it opens: none
- Library pieces: `CardEdge`, `SectionLabel`, `Card`, `Callout`, `IconBadge`, `FadeIn`
- Data it reads: app state `wkScenario`, `goal`; profile none; screen stores `streakStore`, `goalV2Store`; sample data none

### Welcome

- Route `/welcome`, code `src/app/welcome.tsx`
- Opens from: [Today](#today), [Log in](#log-in)
- Leads to: [Log in](#log-in)
- Sheets it opens: none
- Library pieces: `FadeIn`, `ProgressSegments`, `Pressy`, `Button`
- Data it reads: app state none; profile none; screen stores none; sample data none

### Active workout

- Route `/workout`, code `src/app/workout.tsx`
- Opens from: [Gym](#gym), [Today](#today), [Plans](#plans), [Check-in map](#check-in-map), [Exercise search](#exercise-search), [/plans/workout](#plans-workout)
- Leads to: [Coach chat](#coach-chat), [Exercise search](#exercise-search)
- Sheets it opens: `SwapSheet`, `SetMenuSheet`, `AddExerciseSheet`, `FormTipsSheet`, `FinishConfirmSheet`, `WkMenuSheet`
- Library pieces: `Button`, `FadeIn`, `Pressy`, `IconButton`, `IconBadge`, `Pill`, `Card`, `Stepper`
- Data it reads: app state `session`, `hc`, `wearable`, `hasGym`; profile none; screen stores `workoutUiStore`; sample data `COOLDOWN`, `WARMUP`, `Ex`, `SetT`, `legDay`, `ListItem`, `LIBRARY`, `Mode`

## What a backend has to supply

Everything below is made up or kept on the phone today. The three tables show what the screens read, with the screens that read it. They are the starting list for the API.

### App state (`src/lib/domain.tsx`)

The member's day: time of day, workout session, meals eaten, check-in, membership, goal and so on. Defined in `src/lib/domain.tsx` (type `Domain`).

| Field | Screens | Which |
|---|---|---|
| `assess` | 18 | Gym, Progress, Coach, Your goal, Assessments, Attendance, ... |
| `offline` | 16 | Gym, Plans, Assessments, Attendance, Coach chat, Confirm session, ... |
| `membership` | 15 | Gym, Assessments, Attendance, Coach chat, Confirm session, /gym/facilities, ... |
| `hc` | 14 | Today, Progress, /gym/pt-pack, /gym/sessions, Connected apps, Profile, ... |
| `goal` | 12 | Today, Progress, Your goal, Change goal, PT package, Onboarding (frame), ... |
| `chat` | 11 | Gym, Assessments, Attendance, Coach chat, Confirm session, /gym/membership-detail, ... |
| `onBreak` | 11 | Gym, Assessments, Attendance, Coach chat, Confirm session, /gym/membership-detail, ... |
| `ptLeft` | 11 | Gym, Confirm session, /gym/facilities, /gym/membership-detail, Membership, /gym/more-facilities, ... |
| `wearable` | 10 | Today, Progress, /gym/pt-pack, /gym/sessions, Connected apps, Profile, ... |
| `weight` | 10 | Today, Progress, Your goal, Log height, Log weight, Onboarding (frame), ... |
| `min` | 9 | Today, Plans, /food-library, Food detail, What did you eat?, Profile, ... |
| `session` | 7 | Gym, Today, Plans, Exercise search, What changed, /plans/workout, ... |
| `water` | 7 | Today, Progress, Your goal, Profile, Notification settings, Tracker designs, ... |
| `meals` | 5 | Plans, /food-library, Food detail, /log-chat, What did you eat? |
| `hasGym` | 4 | Gym, Today, Profile, Active workout |
| `scanFails` | 4 | Today, Plans, /food-library, What did you eat? |
| `awayDays` | 3 | Today, /gym/pt-pack, /gym/sessions |
| `ci` | 3 | Gym, Today, Check-in map |
| `ciOut` | 3 | Gym, Today, Check-in map |
| `ciStart` | 3 | Gym, Today, Check-in map |
| `dismissed` | 3 | Today, /gym/pt-pack, /gym/sessions |
| `todayVariant` | 3 | Today, /gym/pt-pack, /gym/sessions |
| `ciAt` | 2 | Today, Check-in map |
| `ciExtend` | 2 | Today, Check-in map |
| `coachUpdated` | 2 | Plans, /plans/workout |
| `loading` | 2 | Gym, Today |
| `planReq` | 2 | Plans, /plans/workout |
| `wkScenario` | 2 | Today, Streaks and badges |
| `notifsRead` | 1 | Notifications |
| `openMeal` | 1 | Today |
| `pastLogs` | 1 | /plans/entries |
| `plans` | 1 | Today |
| `time` | 1 | Today |
| `wkDone` | 1 | Today |

### Screen stores (module state)

Small stores for one area (plans, progress, gym, coach, streak, reminders). Defined next to their feature.

| Store | Screens | Which |
|---|---|---|
| `gymStore` | 13 | Gym, Today, Assessments, Attendance, Coach chat, Confirm session, ... |
| `goalV2Store` | 11 | Today, Progress, Your goal, PT package, Onboarding (frame), Profile, ... |
| `ptInviteStore` | 11 | Gym, Today, /gym/facilities, /gym/membership-detail, Membership, /gym/more-facilities, ... |
| `stepsStore` | 9 | Today, Progress, Your goal, Onboarding (frame), Profile, Tracker designs, ... |
| `progressStore` | 6 | Progress, Goal (progress), Lift detail, Metric detail, /progress/muscles, Photos |
| `subStore` | 6 | Profile, /profile/subscription-pay, /profile/subscription-payments, /profile/subscription-plan, /profile/subscription, /profile/subscriptions |
| `designStore` | 4 | Today, Profile, Tracker designs, Metric detail |
| `personalStore` | 4 | Today, Profile, Tracker designs, Metric detail |
| `trackerDataStore` | 4 | Today, Profile, Tracker designs, Metric detail |
| `coachStore` | 3 | Today, Coach, Coach chat |
| `streakStore` | 3 | Progress, Your goal, Streaks and badges |
| `goalCardStore` | 2 | Today, Notification settings |
| `reminderStore` | 2 | Today, Notification settings |
| `workoutUiStore` | 2 | Check-in map, Active workout |
| `goalSizeStore` | 1 | Today |
| `goalsStore` | 1 | Change goal |
| `goalStore` | 1 | Today |
| `greetStore` | 1 | Today |
| `missedWkStore` | 1 | Today |
| `onbStore` | 1 | Onboarding (frame) |
| `otherWkStore` | 1 | Today |
| `planStore` | 1 | Today |
| `pushStore` | 1 | Today |
| `todayUiStore` | 1 | Today |
| `topCardStore` | 1 | Today |

### Sample data (`src/lib/data.ts`)

Made-up content: meals, food details, workouts, plans, the weekly strip, assessments. A real app loads these from the server.

| Export | Screens | Which |
|---|---|---|
| `fmtT` | 16 | Gym, Today, Plans, Check-in map, /food-library, Food detail, ... |
| `MEALS` | 15 | Today, Plans, /food-library, /food-new, Food detail, /log-chat, ... |
| `MealId` | 14 | Today, Plans, /food-library, Food detail, /log-chat, Ask coach, ... |
| `KCAL_TARGET` | 12 | Today, Plans, Progress, Food detail, Your goal, /gym/pt-pack, ... |
| `FoodType` | 11 | Plans, /food-library, /food-new, Food detail, Ask coach, Create a workout, ... |
| `Mode` | 10 | Plans, /food-library, Ask coach, Create a workout, Edit plan, /plans/entries, ... |
| `TODAY_IDX` | 10 | Today, Plans, /food-library, Ask coach, Create a workout, Edit plan, ... |
| `PlanDay` | 7 | Plans, Ask coach, Create a workout, Exercise, Workout history, What did you eat?, ... |
| `LIBRARY` | 6 | Plans, Exercise search, Create a workout, Edit plan, Workout history, Active workout |
| `dur` | 5 | Today, /food-library, Food detail, /log-chat, Metric detail |
| `Meal` | 5 | Today, /food-library, Food detail, /log-chat, Metric detail |
| `SWAPS` | 5 | Plans, /food-library, Create a workout, Edit plan, Workout history |
| `basePlans` | 4 | Plans, Create a workout, Edit plan, Workout history |
| `Ex` | 4 | Check-in map, Exercise search, Exercise, Active workout |
| `SetT` | 4 | Check-in map, Exercise search, Exercise, Active workout |
| `CatalogItem` | 3 | Plans, /food-library, /food-new |
| `MACRO_TARGET` | 3 | Today, Plans, Food detail |
| `CATALOG` | 2 | /food-library, Food detail |
| `legDay` | 2 | Check-in map, Active workout |
| `SCAN_RESULT` | 2 | /food-library, /log-chat |
| `COOLDOWN` | 1 | Active workout |
| `FOOD_DB` | 1 | Food detail |
| `FoodCat` | 1 | /food-library |
| `ListItem` | 1 | Active workout |
| `Parsed` | 1 | /log-chat |
| `parseFood` | 1 | /log-chat |
| `WARMUP` | 1 | Active workout |
| `WEEK` | 1 | Today |
