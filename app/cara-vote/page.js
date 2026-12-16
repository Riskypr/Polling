import { readComments, readLikes } from '../likesStore';
import VideoGallery from '../VideoGallery';
import { VIDEOS } from '../videos';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Cara Vote • Koleksi Ucapan Natal',
  description: 'Panduan resmi polling, jadwal, ketentuan penghitungan suara, dan tanya jawab.'
};

export default async function CaraVotePage() {
  const [initialLikes, initialComments] = await Promise.all([readLikes(), readComments()]);
  return (
    <VideoGallery
      view="guide"
      videos={VIDEOS}
      initialLikes={initialLikes}
      initialComments={initialComments}
    />
  );
}
