import { PostEditor } from '@/components/editor/PostEditor';

export const metadata = { title: 'লেখা সম্পাদনা — মুক্ত অক্ষর' };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PostEditor postId={id} />;
}
