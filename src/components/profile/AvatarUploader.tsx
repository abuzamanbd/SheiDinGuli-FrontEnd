'use client';

import { useEffect, useState } from 'react';
import { bff } from '@/lib/bff';
import { uploadImage } from '@/lib/upload';
import { Avatar } from '../cards/Parts';

/** Profile picture: choose a photo, it is shrunk in the browser, uploaded, and set as the avatar. */
export function AvatarUploader({ name, username }: { name: string; username: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void bff<{ author: { avatarUrl?: string | null } }>('GET', `authors/${encodeURIComponent(username)}`).then((r) => setUrl(r.data?.author.avatarUrl ?? null));
  }, [username]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true); setMsg(null);
    const up = await uploadImage(file, { maxSide: 512 });
    if (!up.ok || !up.data) { setBusy(false); setMsg(up.message ?? 'ছবি আপলোড করা যায়নি।'); return; }
    const r = await bff<{ url: string | null }>('PUT', 'users/me/avatar', { mediaId: up.data.id });
    setBusy(false);
    if (r.ok) setUrl(r.data?.url ?? up.data.url); else setMsg(r.message);
  }

  async function remove() {
    setBusy(true);
    const r = await bff('PUT', 'users/me/avatar', { mediaId: null });
    setBusy(false);
    if (r.ok) setUrl(null); else setMsg(r.message);
  }

  return (
    <div className="p-profile__avatar">
      <Avatar name={name} size="md" src={url} />
      <div>
        <label className="c-btn c-btn--ghost" aria-disabled={busy}>
          {busy ? 'আপলোড হচ্ছে…' : 'ছবি বদলান'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} hidden />
        </label>
        {url && <button type="button" className="c-btn c-btn--ghost" onClick={remove} disabled={busy}>সরিয়ে দিন</button>}
        {msg && <p className="c-field__error">{msg}</p>}
      </div>
    </div>
  );
}
