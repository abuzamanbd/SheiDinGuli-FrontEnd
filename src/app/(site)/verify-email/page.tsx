import { VerifyEmail } from '@/components/auth/AccountLinks';

export const metadata = { title: 'ইমেইল যাচাই — মুক্ত অক্ষর', robots: { index: false, follow: false } };

/** Opened from the link in the verification email. */
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="p-account" data-section="account.verify">
      <div className="l-wrap p-account__box">
        <h1 className="p-account__title">ইমেইল যাচাই</h1>
        <VerifyEmail token={typeof token === 'string' ? token : ''} />
      </div>
    </div>
  );
}
