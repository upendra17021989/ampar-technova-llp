"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react';
import './linkedin-feed.css';

export type LinkedInPost = {
  id: string;
  author?: string;
  title: string;
  summary?: string;
  url: string;
  label?: string;
  details?: string;
  embedUrl?: string;
  embedHeight?: number;
  showEmbedByDefault?: boolean;
};

type FeedLayout = 'grid' | 'carousel';
type PostLoader = (options: { signal: AbortSignal }) => Promise<readonly LinkedInPost[]>;

type FeedProps = {
  loadPosts: PostLoader;
  defaultLayout?: FeedLayout;
  allowLayoutSwitch?: boolean;
  compactEmbeds?: boolean;
  columns?: 1 | 2 | 3;
  renderCover?: (post: LinkedInPost) => ReactNode;
  title?: string;
  description?: string;
};

type LoadResult = { source: PostLoader; attempt: number } & (
  { posts: readonly LinkedInPost[]; error?: never } | { error: true; posts?: never }
);

function linkedinUrl(value?: string, embed = false) {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    const allowed = url.protocol === 'https:' && ['www.linkedin.com', 'linkedin.com'].includes(url.hostname)
      && !url.username && !url.password && !url.port;
    const path = embed ? /^\/embed\/feed\/update\// : /^\/(posts\/|feed\/update\/|pulse\/)/;
    if (allowed && path.test(url.pathname)) return url.href;
  } catch {
    return undefined;
  }
}

function PostCard({ post, renderCover, compactEmbeds }: {
  post: LinkedInPost;
  renderCover?: FeedProps['renderCover'];
  compactEmbeds: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showEmbed, setShowEmbed] = useState(post.showEmbedByDefault ?? false);
  const contentId = useId();
  const url = linkedinUrl(post.url);
  const embedUrl = linkedinUrl(post.embedUrl, true);
  const compact = compactEmbeds && !!embedUrl;

  return (
    <article className="lf-card">
      {renderCover?.(post)}
      <div className="lf-card-body">
        {(post.author || post.label) && <div className="lf-author">
          <span className="lf-glyph" aria-hidden="true">in</span>
          <div>{post.author && <strong>{post.author}</strong>}{post.label && <small>{post.label}</small>}</div>
        </div>}
        {!compact && <h3>{post.title}</h3>}
        {post.summary && <p>{post.summary}</p>}
        {post.details && (
          <>
            <button type="button" className="lf-text-button" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded(!expanded)}>
              {expanded ? 'Show less' : 'Read more'}
            </button>
            <p id={contentId} hidden={!expanded}>{post.details}</p>
          </>
        )}
        {embedUrl && (
          <>
            {!compact && <button type="button" className="lf-text-button" aria-expanded={showEmbed} onClick={() => setShowEmbed(!showEmbed)}>
              {showEmbed ? 'Hide LinkedIn embed' : 'Load LinkedIn embed'}
            </button>}
            {(compact || showEmbed) && (
              <div
                className="lf-embed-viewport"
                tabIndex={compact ? 0 : undefined}
                role={compact ? 'region' : undefined}
                aria-label={compact ? 'Scrollable LinkedIn post' : undefined}
                data-lenis-prevent={compact ? '' : undefined}
              >
                <iframe
                  className="lf-embed"
                  title={post.title}
                  src={embedUrl}
                  height={post.embedHeight ?? 360}
                  loading="lazy"
                  allowFullScreen
                />
              </div>
            )}
          </>
        )}
        {url && <a className="lf-original" href={url} target="_blank" rel="noopener noreferrer" aria-label={`View on LinkedIn: ${post.title} (opens in a new tab)`}>View on LinkedIn</a>}
      </div>
    </article>
  );
}

function PostList({ posts, layout, columns, renderCover, compactEmbeds }: {
  posts: readonly LinkedInPost[];
  layout: FeedLayout;
  columns: number;
  renderCover?: FeedProps['renderCover'];
  compactEmbeds: boolean;
}) {
  const [index, setIndex] = useState(0);
  const carousel = layout === 'carousel';
  const active = Math.min(index, posts.length - 1);
  const visiblePosts = carousel ? [posts[active]] : posts;
  const listId = useId();

  return (
    <>
      {carousel && posts.length > 1 && (
        <div className="lf-navigation" role="group" aria-label="Carousel navigation">
          <button type="button" aria-controls={listId} aria-disabled={active === 0} onClick={() => active > 0 && setIndex(active - 1)}>Previous</button>
          <span role="status">Post {active + 1} of {posts.length}</span>
          <button type="button" aria-controls={listId} aria-disabled={active === posts.length - 1} onClick={() => active < posts.length - 1 && setIndex(active + 1)}>Next</button>
        </div>
      )}
      <ul id={listId} className={`lf-list lf-${layout}`} style={{ '--lf-columns': columns } as CSSProperties}>
        {visiblePosts.map(post => <li key={post.id}><PostCard post={post} renderCover={renderCover} compactEmbeds={compactEmbeds} /></li>)}
      </ul>
    </>
  );
}

export function LinkedInFeed({
  loadPosts, defaultLayout = 'grid', allowLayoutSwitch = true, compactEmbeds = false, columns = 3,
  renderCover, title = 'Latest posts', description,
}: FeedProps) {
  const [layout, setLayout] = useState(defaultLayout);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const titleId = useId();
  const current = result?.source === loadPosts && result.attempt === attempt ? result : null;
  const columnCount = [1, 2, 3].includes(columns) ? columns : 3;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const posts = await loadPosts({ signal: controller.signal });
        if (!Array.isArray(posts)) throw new TypeError('Expected an array of posts');
        if (!controller.signal.aborted) setResult({ source: loadPosts, attempt, posts });
      } catch {
        if (!controller.signal.aborted) setResult({ source: loadPosts, attempt, error: true });
      }
    }
    load();
    return () => controller.abort();
  }, [loadPosts, attempt]);

  return (
    <section className="lf-feed" aria-labelledby={titleId}>
      <div className="lf-heading">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p className="lf-description">{description}</p>}
        </div>
        {allowLayoutSwitch && (current?.posts?.length ?? 0) > 1 && (
          <div className="lf-layout-controls" role="group" aria-label="Feed layout">
            <button type="button" aria-pressed={layout === 'grid'} onClick={() => setLayout('grid')}>Grid</button>
            <button type="button" aria-pressed={layout === 'carousel'} onClick={() => setLayout('carousel')}>Carousel</button>
          </div>
        )}
      </div>
      {!current && <div className="lf-state" role="status">Loading posts…</div>}
      <div aria-busy={!current}>
        {current?.error && (
          <div className="lf-state">
            <p role="alert">Couldn’t load posts. Please try again.</p>
            <button type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button>
          </div>
        )}
        {current?.posts?.length === 0 && <div className="lf-state" role="status">No posts to display yet.</div>}
        {!!current?.posts?.length && <PostList posts={current.posts} layout={layout} columns={columnCount} renderCover={renderCover} compactEmbeds={compactEmbeds} />}
      </div>
    </section>
  );
}
