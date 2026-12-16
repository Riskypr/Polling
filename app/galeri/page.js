import { readComments, readLikes } from '../likesStore';
import VideoGallery from '../VideoGallery';
import { VIDEOS } from '../videos';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Galeri Video • Koleksi Ucapan Natal',
  description: 'Putar langsung video pilihan, lihat papan peringkat, dan tulis ucapan Natal Anda.'
};

export default async function GaleriPage() {
  const [initialLikes, initialComments] = await Promise.all([readLikes(), readComments()]);
  return (
    <VideoGallery
      view="gallery"
      videos={VIDEOS}
      initialLikes={initialLikes}
      initialComments={initialComments}
    />
  );
}
