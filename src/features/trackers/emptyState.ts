import { createStore } from '@/lib/createStore';

// Whether the member has logged anything in the trackers today. Off is the usual day; on is a day with nothing logged yet: each tracker shows its own empty state.
// Only the demo panel changes it for now (Tracker data).
export const trackerDataStore = createStore(() => ({ none: false }));
