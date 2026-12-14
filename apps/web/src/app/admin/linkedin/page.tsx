import type { Metadata } from "next";
import Link from "next/link";
import { AdminLinkedInManager } from "./admin-linkedin-manager";

export const metadata: Metadata = {
  title: "LinkedIn posts | Administration",
  robots: { index: false, follow: false },
};

export default function AdminLinkedInPage() {
  return (
    <main id="main-content" className="admin-page">
      <div className="shell admin-shell">
        <div className="admin-heading">
          <p className="eyebrow dark">Internal workspace</p>
          <h1>LinkedIn posts</h1>
          <p>Manage the posts shown in the homepage carousel.</p>
          <nav className="admin-nav" aria-label="Administration">
            <Link href="/admin">Enquiries</Link>
            <Link href="/admin/analytics">Analytics</Link>
            <Link className="is-active" aria-current="page" href="/admin/linkedin">LinkedIn posts</Link>
          </nav>
        </div>
        <AdminLinkedInManager />
      </div>
    </main>
  );
}
