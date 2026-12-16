import { readComments, readLikes } from './likesStore';
import VideoGallery from './VideoGallery';
import { VIDEOS } from './videos';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [initialLikes, initialComments] = await Promise.all([readLikes(), readComments()]);
  return (
    <VideoGallery
      view="home"
      videos={VIDEOS}
      initialLikes={initialLikes}
      initialComments={initialComments}
    />
  );
}
