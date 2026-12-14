"use client";

import { LinkedInFeed } from "@/components/linkedin-feed";
import { API_URL, LINKEDIN_FEED_PATH, toLinkedInPost, type SavedLinkedInPost } from "@/lib/linkedin-posts";

async function loadPosts({ signal }: { signal: AbortSignal }) {
  const response = await fetch(`${API_URL}${LINKEDIN_FEED_PATH}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Unable to load LinkedIn posts.");
  const posts: SavedLinkedInPost[] = await response.json();
  return posts.map(toLinkedInPost);
}

export function HomeLinkedInFeed() {
  return (
    <div id="linkedin-updates" className="hero-linkedin">
      <LinkedInFeed
        loadPosts={loadPosts}
        title="LinkedIn updates"
        defaultLayout="carousel"
        autoRotateMs={12000}
        allowLayoutSwitch={false}
        compactEmbeds
      />
    </div>
  );
}
