import VideoGallery from '../VideoGallery';
import { VIDEOS } from '../videos';

export const metadata = {
  title: 'Cara Vote • Koleksi Ucapan Natal',
  description: 'Panduan resmi polling, jadwal, ketentuan penghitungan suara, dan tanya jawab.'
};

export default function CaraVotePage() {
  return <VideoGallery view="guide" videos={VIDEOS} />;
}
