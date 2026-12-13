import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { AdvertiserArea } from '@/components/advertiser/AdvertiserArea';

export const metadata = { title: 'বিজ্ঞাপনদাতার অ্যাকাউন্ট — মুক্ত অক্ষর' };

export default async function AdvertiserPage() {
  const user = await getSession();
  if (!user) redirect('/?login=1');
  return <AdvertiserArea displayName={user.displayName} />;
}
