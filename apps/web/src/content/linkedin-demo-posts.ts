import type { LinkedInPost } from '@/components/linkedin-feed';

export const demoPosts: readonly LinkedInPost[] = [
  {
    id: 'collaborative-posts',
    label: 'Demo post',
    author: 'Sam Corrao Clanon',
    title: 'Collaborative posts',
    summary: 'A preview of how LinkedIn members and Pages can share a post together.',
    details: 'The announcement describes a test of shared authorship. Collaborators who join a post appear together at the top.',
    url: 'https://www.linkedin.com/posts/samclanon_its-official-collaborative-posts-are-coming-activity-7474810039606796290-vV_D/',
  },
  {
    id: 'authentic-comments',
    label: 'Demo post',
    author: 'Gyanda Sachdeva',
    title: 'Authentic comments',
    summary: 'An update on how LinkedIn approaches authentic conversations in the feed.',
    details: 'The original LinkedIn post discusses the platform’s approach to automated comments and why real participation matters.',
    url: 'https://www.linkedin.com/posts/gyanda_back-with-a-friday-update-today-its-about-activity-7428075550801338369-QUMh/',
  },
  {
    id: 'feed-controls',
    label: 'Demo post',
    author: 'Oscar Rodriguez',
    title: 'Personalizing your feed',
    summary: 'A look at the controls LinkedIn members can use to shape what they see.',
    details: 'The original LinkedIn article covers options for hiding posts, muting or unfollowing accounts, and managing who can comment.',
    url: 'https://www.linkedin.com/pulse/linkedin-where-real-conversations-matter-oscar-rodriguez-ejwee/',
  },
];
