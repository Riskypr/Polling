import VideoGallery from './VideoGallery';
import { VIDEOS } from './videos';

export default function HomePage() {
  return <VideoGallery view="home" videos={VIDEOS} />;
}
