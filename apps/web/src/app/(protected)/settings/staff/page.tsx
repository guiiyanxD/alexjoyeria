'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { SettingsNav } from '@/components/features/settings/settings-nav';
import { StaffManager } from '@/components/features/staff/staff-manager';
import { Skeleton } from '@/components/ui/skeleton';

function SettingsStaffContent() {
  const searchParams = useSearchParams();
  return (
    <StaffManager
      initialAction={searchParams.get('action')}
      navigationSlot={<SettingsNav />}
    />
  );
}

export default function SettingsStaffPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <SettingsStaffContent />
    </Suspense>
  );
}
