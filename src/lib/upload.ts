import { bff } from './bff';

export interface UploadedImage { id: string; url: string; width: number | null; height: number | null }
export interface UploadResult { ok: boolean; data: UploadedImage | null; message: string | null }

/** Shrinks a photo in the browser (max side, WebP) so uploads are small and pages stay fast. GIFs are sent as they are. */
async function shrink(file: File, maxSide: number): Promise<{ blob: Blob; w: number; h: number } | null> {
  if (file.type === 'image/gif') return null;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.85));
    if (blob && blob.type === 'image/webp') return { blob, w, h };
    const jpg = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.85));
    return jpg ? { blob: jpg, w, h } : null;
  } catch { return null; }
}

/** Uploads one image through the BFF. maxSide: 1600 for post images/covers, 512 for avatars. */
export async function uploadImage(file: File, opts: { maxSide?: number; alt?: string } = {}): Promise<UploadResult> {
  if (!file.type.startsWith('image/')) return { ok: false, data: null, message: 'শুধু ছবি আপলোড করা যাবে।' };
  const small = await shrink(file, opts.maxSide ?? 1600);
  const body = new FormData();
  body.append('file', small ? new File([small.blob], 'image', { type: small.blob.type }) : file);
  if (small) { body.append('width', String(small.w)); body.append('height', String(small.h)); }
  if (opts.alt) body.append('alt', opts.alt);
  try {
    const res = await fetch('/api/bff/media', { method: 'POST', body, cache: 'no-store' });
    const text = await res.text();
    let json: { id?: string; url?: string; width?: number | null; height?: number | null; detail?: string; title?: string } = {};
    try { json = text ? JSON.parse(text) : {}; } catch { /* ignore */ }
    if (res.ok && json.id && json.url) return { ok: true, data: { id: json.id, url: json.url, width: json.width ?? null, height: json.height ?? null }, message: null };
    return { ok: false, data: null, message: res.status === 401 ? 'সেশন শেষ হয়ে গেছে, আবার লগইন করুন।' : json.detail ?? 'ছবি আপলোড করা যায়নি।' };
  } catch { return { ok: false, data: null, message: 'সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না।' }; }
}

export { bff };
