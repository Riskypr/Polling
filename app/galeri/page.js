import VideoGallery from '../VideoGallery';
import { VIDEOS } from '../videos';

export const metadata = {
  title: 'Galeri Video • Koleksi Ucapan Natal',
  description: 'Putar langsung video pilihan, lihat papan peringkat, dan tulis ucapan Natal Anda.'
};

export default function GaleriPage() {
  return <VideoGallery view="gallery" videos={VIDEOS} />;
}
