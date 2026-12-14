"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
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
  autoRotateMs?: number;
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

function PostCard({ post, renderCover, compactEmbeds, onPreviewScroll }: {
  post: LinkedInPost;
  renderCover?: FeedProps['renderCover'];
  compactEmbeds: boolean;
  onPreviewScroll?: () => void;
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
                onScroll={onPreviewScroll}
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

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeToReducedMotion(changed: () => void) {
  const preference = window.matchMedia?.(reducedMotionQuery);
  preference?.addEventListener?.('change', changed);
  return () => preference?.removeEventListener?.('change', changed);
}

function prefersReducedMotion() {
  return window.matchMedia?.(reducedMotionQuery)?.matches ?? false;
}

function PostList({ posts, layout, columns, renderCover, compactEmbeds, autoRotateMs }: {
  posts: readonly LinkedInPost[];
  layout: FeedLayout;
  columns: number;
  renderCover?: FeedProps['renderCover'];
  compactEmbeds: boolean;
  autoRotateMs: number;
}) {
  const [index, setIndex] = useState(0);
  const [rotation, setRotation] = useState<boolean>();
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true);
  const list = useRef<HTMLUListElement>(null);
  const carousel = layout === 'carousel';
  const canRotate = carousel && posts.length > 1 && autoRotateMs > 0;
  const playing = canRotate && (rotation ?? !reducedMotion);
  const active = Math.min(index, posts.length - 1);
  const visiblePosts = carousel ? [posts[active]] : posts;
  const listId = useId();

  useEffect(() => {
    if (!playing || hovered) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !list.current?.contains(document.activeElement)) {
        setIndex(current => (current + 1) % posts.length);
      }
    }, autoRotateMs);
    return () => window.clearInterval(timer);
  }, [autoRotateMs, hovered, playing, posts.length]);

  function goTo(next: number) {
    if (next < 0 || next >= posts.length) return;
    if (canRotate) setRotation(false);
    setIndex(next);
  }

  const pauseOnInteraction = canRotate ? () => setRotation(false) : undefined;

  return (
    <div onMouseEnter={canRotate ? () => setHovered(true) : undefined}
         onMouseLeave={canRotate ? () => setHovered(false) : undefined}>
      {carousel && posts.length > 1 && (
        <div className={`lf-navigation${canRotate ? ' lf-navigation--rotating' : ''}`} role="group" aria-label="Carousel navigation">
          {canRotate && (
            <button className="lf-icon-button" type="button" aria-controls={listId} aria-label={playing ? 'Pause auto-rotation' : 'Play auto-rotation'} onClick={() => setRotation(!playing)}>
              <span className={`lf-icon lf-icon--${playing ? 'pause' : 'play'}`} aria-hidden="true" />
            </button>
          )}
          <button className="lf-icon-button" type="button" aria-label="Previous" aria-controls={listId} aria-disabled={active === 0} onFocus={pauseOnInteraction} onClick={() => goTo(active - 1)}>
            <span className="lf-icon lf-icon--previous" aria-hidden="true" />
          </button>
          <div className="lf-dots" role="group" aria-label="Choose a post">
            {posts.map((post, position) => (
              <button
                key={post.id}
                className="lf-dot"
                type="button"
                aria-controls={listId}
                aria-current={active === position ? 'true' : undefined}
                aria-label={`Go to post ${position + 1} of ${posts.length}`}
                onFocus={pauseOnInteraction}
                onClick={() => goTo(position)}
              />
            ))}
          </div>
          <span className="lf-sr-only" role="status" aria-live={playing ? 'off' : 'polite'}>Post {active + 1} of {posts.length}</span>
          <button className="lf-icon-button" type="button" aria-label="Next" aria-controls={listId} aria-disabled={active === posts.length - 1} onFocus={pauseOnInteraction} onClick={() => goTo(active + 1)}>
            <span className="lf-icon lf-icon--next" aria-hidden="true" />
          </button>
        </div>
      )}
      <ul ref={list} id={listId} className={`lf-list lf-${layout}`} style={{ '--lf-columns': columns } as CSSProperties} onFocus={pauseOnInteraction}>
        {visiblePosts.map(post => <li key={post.id}><PostCard post={post} renderCover={renderCover} compactEmbeds={compactEmbeds} onPreviewScroll={pauseOnInteraction} /></li>)}
      </ul>
    </div>
  );
}

export function LinkedInFeed({
  loadPosts, defaultLayout = 'grid', allowLayoutSwitch = true, compactEmbeds = false, autoRotateMs = 0, columns = 3,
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
        {!!current?.posts?.length && <PostList posts={current.posts} layout={layout} columns={columnCount} renderCover={renderCover} compactEmbeds={compactEmbeds} autoRotateMs={autoRotateMs} />}
      </div>
    </section>
  );
}
