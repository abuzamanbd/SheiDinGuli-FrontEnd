import { NextResponse } from 'next/server';
import { callBackend } from './backend';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * The public "forgot password", "reset password" and "verify email" calls. They need no sign-in, so they go straight to the API.
 * A rule message from the API (for example "the link has expired") is passed on as it is.
 */
export async function accountCall(request: Request, path: string, pick: (body: Record<string, unknown>) => Record<string, string>) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ message: 'অনুরোধটি পড়া যায়নি।' }, { status: 400 }); }

  const result = await callBackend<{ detail?: string; errors?: Record<string, string[]> }>(`auth/${path}`, pick(body));
  if (result.ok) return NextResponse.json({ ok: true });

  if (result.status === 0) return NextResponse.json({ message: 'সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।' }, { status: 503 });
  if (result.status === 429) return NextResponse.json({ message: 'অনেকবার চেষ্টা হয়েছে। এক মিনিট পরে আবার চেষ্টা করুন।' }, { status: 429 });

  const problem = result.data;
  const first = problem?.errors ? Object.values(problem.errors).flat()[0] : undefined;
  const text = problem?.detail && /[ঀ-৿]/.test(problem.detail) ? problem.detail : first && /[ঀ-৿]/.test(first) ? first : null;
  return NextResponse.json({ message: text ?? 'অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।' }, { status: result.status >= 400 && result.status < 500 ? result.status : 500 });
}

export const forgotBody = (b: Record<string, unknown>) => ({ identifier: str(b.identifier, 254) });
export const resetBody = (b: Record<string, unknown>) => ({ token: str(b.token, 2000), newPassword: str(b.password, 128) });
export const verifyBody = (b: Record<string, unknown>) => ({ token: str(b.token, 2000) });
