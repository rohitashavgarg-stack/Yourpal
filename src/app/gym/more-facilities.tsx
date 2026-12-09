import React from 'react';
import { FACILITIES, accessFor } from '@/features/facilities/data';
import { DiscoverCard } from '@/features/facilities/DiscoverCard';
import { useClubMemberships } from '@/features/gym/memberships';
import { Button } from '@/design-system/primitives/Button';
import { SubPage } from '@/features/progress/parts';
import { router } from 'expo-router';

// Every facility the plan does not include, one full-width card each with the text centred. Opened from Explore Plans on My Facilities.
export default function MoreFacilities() {
  const plans = useClubMemberships();
  const locked = FACILITIES.filter((f) => !accessFor(f.id, plans).included);
  return (
    <SubPage title="More at the gym" fallback="/gym/facilities" blurReach={24} blurStrength={1.8}>
      {locked.map((f) => <DiscoverCard key={f.id} f={f} full />)}
      <Button kind="secondary" label="Membership plans" onPress={() => router.push('/profile/subscriptions')} />
    </SubPage>
  );
}
