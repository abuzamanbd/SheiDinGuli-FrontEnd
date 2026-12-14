import { ResetPasswordForm } from '@/components/auth/AccountLinks';

export const metadata = { title: 'নতুন পাসওয়ার্ড — মুক্ত অক্ষর', robots: { index: false, follow: false } };

/** Opened from the link in the "forgot password" email. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="p-account" data-section="account.reset">
      <div className="l-wrap p-account__box">
        <h1 className="p-account__title">নতুন পাসওয়ার্ড দিন</h1>
        <p className="p-account__sub">একটি শক্ত পাসওয়ার্ড বেছে নিন, যা অন্য কোথাও ব্যবহার করেননি।</p>
        <ResetPasswordForm token={typeof token === 'string' ? token : ''} />
      </div>
    </div>
  );
}
