import type { LinkedInPost } from "@/components/linkedin-feed";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");
export const LINKEDIN_FEED_PATH = "/api/linkedin-posts";
export const ADMIN_LINKEDIN_FEED_PATH = "/api/admin/linkedin-posts";

export type SavedLinkedInPost = {
  urn: string;
  title: string;
  height: number;
  collapsed: boolean;
  visible: boolean;
};

export type LinkedInFeedConfig = {
  revision: number;
  posts: SavedLinkedInPost[];
};

const linkedinOrigin = "https://www.linkedin.com";
const embedPath = /^\/embed\/feed\/update\/(urn:li:(?:share|ugcPost|activity):[0-9]{1,20})\/?$/;

export function toLinkedInPost(post: SavedLinkedInPost): LinkedInPost {
  return {
    id: post.urn,
    title: post.title,
    url: `${linkedinOrigin}/feed/update/${post.urn}/`,
    embedUrl: `${linkedinOrigin}/embed/feed/update/${post.urn}${post.collapsed ? "?collapsed=1" : ""}`,
    embedHeight: post.height,
    showEmbedByDefault: true,
  };
}

export function parseLinkedInEmbed(input: string) {
  const value = input.trim();
  // Template contents stay inert. The supplied HTML is never attached to the page.
  const template = document.createElement("template");
  let iframe: HTMLIFrameElement | null = null;
  if (value.startsWith("<")) {
    template.innerHTML = value;
    iframe = template.content.querySelector("iframe");
  }

  let url: URL;
  try {
    url = new URL(iframe ? (iframe.getAttribute("src") ?? "") : value);
  } catch {
    throw new Error("Paste the iframe code from LinkedIn’s Embed this post menu or its embed URL.");
  }

  let urn: string | undefined;
  try {
    urn = decodeURIComponent(url.pathname).match(embedPath)?.[1];
  } catch {
    // Invalid URL encoding is handled by the same validation as an unsupported path.
  }
  if (!urn || url.protocol !== "https:" || !["linkedin.com", "www.linkedin.com"].includes(url.hostname)
    || url.port || url.username || url.password) {
    throw new Error("Use an HTTPS LinkedIn post embed URL.");
  }

  const height = Number(iframe?.getAttribute("height") || 668);
  if (!Number.isInteger(height) || height < 200 || height > 1600) {
    throw new Error("The embed height must be between 200 and 1,600 pixels.");
  }

  return { urn, height, collapsed: url.searchParams.get("collapsed") === "1" };
}
