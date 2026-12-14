"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ADMIN_LINKEDIN_FEED_PATH,
  API_URL,
  parseLinkedInEmbed,
  toLinkedInPost,
  type LinkedInFeedConfig,
  type SavedLinkedInPost,
} from "@/lib/linkedin-posts";
import "./admin-linkedin.css";

const sessionKey = "ampar-admin-session";
const endpoint = API_URL + ADMIN_LINKEDIN_FEED_PATH;

type LoadResult =
  | { status: "ready"; config: LinkedInFeedConfig }
  | { status: "sign-in" }
  | { status: "error" };

async function getFeed(signal: AbortSignal): Promise<LoadResult> {
  const credential = window.sessionStorage.getItem(sessionKey);
  if (!credential) return { status: "sign-in" };

  const response = await fetch(endpoint, {
    headers: { Authorization: credential },
    cache: "no-store",
    signal,
  });
  if (response.status === 401 || response.status === 403) return { status: "sign-in" };
  if (!response.ok) return { status: "error" };
  return { status: "ready", config: await response.json() as LinkedInFeedConfig };
}

export function AdminLinkedInManager() {
  const [load, setLoad] = useState<LoadResult>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getFeed(controller.signal).then(
      result => { if (!controller.signal.aborted) setLoad(result); },
      () => { if (!controller.signal.aborted) setLoad({ status: "error" }); },
    );
    return () => controller.abort();
  }, [attempt]);

  function reload() {
    setLoad(undefined);
    setAttempt(value => value + 1);
  }

  if (!load) return <p role="status">Loading LinkedIn posts…</p>;
  if (load.status === "sign-in") {
    return <div className="admin-login"><p>Sign in to manage LinkedIn posts.</p><Link className="button button-primary" href="/admin">Administrator sign in</Link></div>;
  }
  if (load.status === "error") {
    return <div className="admin-login"><p role="alert">The LinkedIn feed could not be loaded.</p><button className="button admin-secondary" type="button" onClick={reload}>Retry</button></div>;
  }

  return <LinkedInEditor initial={load.config} reload={reload} />;
}

function LinkedInEditor({ initial, reload }: { initial: LinkedInFeedConfig; reload: () => void }) {
  const [saved, setSaved] = useState(initial);
  const [posts, setPosts] = useState(initial.posts);
  const [title, setTitle] = useState("");
  const [embed, setEmbed] = useState("");
  const [preview, setPreview] = useState<string>();
  const [notice, setNotice] = useState("");
  const [inputError, setInputError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [action, setAction] = useState<"reload" | "sign-in">();
  const [saving, setSaving] = useState(false);
  const changed = JSON.stringify(posts) !== JSON.stringify(saved.posts);

  function updatePosts(nextPosts: SavedLinkedInPost[]) {
    setPosts(nextPosts);
    setNotice("");
  }

  function addPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInputError("");
    try {
      const name = title.trim();
      if (!name) throw new Error("Enter a title for the post.");
      const post = parseLinkedInEmbed(embed);
      if (posts.some(item => item.urn === post.urn)) throw new Error("This LinkedIn post is already in the feed.");
      if (posts.length >= 50) throw new Error("Remove a post before adding another. The feed holds up to 50.");
      updatePosts([...posts, { ...post, title: name, visible: false }]);
      setPreview(post.urn);
      setTitle("");
      setEmbed("");
    } catch (error) {
      setInputError(error instanceof Error ? error.message : "Unable to add this post.");
    }
  }

  function movePost(index: number, offset: number) {
    const next = [...posts];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    updatePosts(next);
  }

  async function save() {
    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      const credential = window.sessionStorage.getItem(sessionKey);
      if (!credential) {
        setAction("sign-in");
        throw new Error("Your administrator session has expired.");
      }
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: credential, "Content-Type": "application/json" },
        body: JSON.stringify({ revision: saved.revision, posts }),
      });
      if (response.status === 409) {
        setAction("reload");
        throw new Error("The feed changed since you opened it. Reload the saved posts to make further edits.");
      }
      if (response.status === 401 || response.status === 403) {
        setAction("sign-in");
        throw new Error("Your administrator session has expired.");
      }
      if (!response.ok) throw new Error("Unable to save LinkedIn posts. Your edits are still here.");
      const config: LinkedInFeedConfig = await response.json();
      setSaved(config);
      setPosts(config.posts);
      setNotice("LinkedIn posts saved.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Unable to save LinkedIn posts.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-workspace admin-linkedin" aria-label="Manage LinkedIn posts">
      <form className="admin-linkedin-panel" onSubmit={addPost}>
        <h2>Add a post</h2>
        <label>Post title
          <input value={title} maxLength={120} onChange={event => setTitle(event.target.value)} required />
        </label>
        <label>LinkedIn embed code or URL
          <textarea value={embed} rows={3} maxLength={4000} onChange={event => setEmbed(event.target.value)} required />
        </label>
        <p>Copy the embed code from LinkedIn’s post menu. New posts start hidden so you can preview them before publishing.</p>
        <button className="button admin-secondary" type="submit" disabled={saving}>Add to draft</button>
        {inputError && <p role="alert" className="admin-error">{inputError}</p>}
      </form>

      <div className="admin-linkedin-panel">
        <h2>Homepage posts</h2>
        {!posts.length && <p>No posts have been added.</p>}
        <ol className="admin-linkedin-posts">
          {posts.map((post, index) => {
            const display = toLinkedInPost(post);
            const isPreviewing = preview === post.urn;
            return (
              <li key={post.urn}>
                <div className="admin-linkedin-row">
                  <label>Post title
                    <input
                      value={post.title}
                      maxLength={120}
                      disabled={saving}
                      onChange={event => updatePosts(posts.map(item => item.urn === post.urn ? { ...item, title: event.target.value } : item))}
                    />
                  </label>
                  <label className="admin-linkedin-visibility">
                    <input
                      type="checkbox"
                      checked={post.visible}
                      disabled={saving}
                      onChange={event => updatePosts(posts.map(item => item.urn === post.urn ? { ...item, visible: event.target.checked } : item))}
                    />
                    Show on homepage
                  </label>
                  <div className="admin-linkedin-actions">
                    <button className="button admin-secondary" type="button" aria-label={`Move ${post.title} up`} disabled={saving || index === 0} onClick={() => movePost(index, -1)}>Move up</button>
                    <button className="button admin-secondary" type="button" aria-label={`Move ${post.title} down`} disabled={saving || index === posts.length - 1} onClick={() => movePost(index, 1)}>Move down</button>
                    <button className="button admin-secondary" type="button" aria-expanded={isPreviewing} onClick={() => setPreview(isPreviewing ? undefined : post.urn)}>{isPreviewing ? "Hide preview" : "Preview"}</button>
                    <button className="button admin-secondary" type="button" aria-label={`Remove ${post.title}`} disabled={saving} onClick={() => updatePosts(posts.filter(item => item.urn !== post.urn))}>Remove</button>
                  </div>
                </div>
                {isPreviewing && <iframe className="admin-linkedin-preview" src={display.embedUrl} title={post.title} height={display.embedHeight} loading="lazy" allowFullScreen />}
              </li>
            );
          })}
        </ol>
        <div className="admin-linkedin-actions">
          <button className="button button-primary" type="button" disabled={saving || !changed || !!action || posts.some(post => !post.title.trim())} onClick={() => void save()}>{saving ? "Saving…" : "Save changes"}</button>
          {changed && <span>Unsaved changes</span>}
          {action === "reload" && <button className="button admin-secondary" type="button" onClick={reload}>Discard edits and reload</button>}
          {action === "sign-in" && <Link className="button admin-secondary" href="/admin">Sign in again</Link>}
        </div>
        {notice && <p role="status">{notice}</p>}
        {saveError && <p className="admin-error" role="alert">{saveError}</p>}
      </div>
    </section>
  );
}
