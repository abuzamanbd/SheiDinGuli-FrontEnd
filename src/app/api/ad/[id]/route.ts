import { NextResponse, type NextRequest } from 'next/server';
import { API_BASE_URL } from '@/lib/auth/config';

/** Ad click: the API counts it and says where to go; we redirect. Only http(s) targets the API returned are followed. */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const slot = request.nextUrl.searchParams.get('slot') ?? '';
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) return NextResponse.redirect(new URL('/', request.url));
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/public/ads/${id}/click?slot=${encodeURIComponent(slot)}`, { method: 'POST', cache: 'no-store' });
    if (res.ok) {
      const { url } = (await res.json()) as { url?: string };
      if (url && /^https?:\/\//i.test(url)) return NextResponse.redirect(url);
    }
  } catch { /* fall through */ }
  return NextResponse.redirect(new URL('/', request.url));
}
