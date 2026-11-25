import { redirect } from 'next/navigation';

export default function LegacyStaffRedirectPage() {
  redirect('/settings/staff');
}
