import { readLikes } from './likesStore';
import VideoGallery from './VideoGallery';
import { VIDEOS } from './videos';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialLikes = await readLikes();
  return <VideoGallery videos={VIDEOS} initialLikes={initialLikes} />;
}
