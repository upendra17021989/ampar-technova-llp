import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Visitor analytics | Administration", robots: { index: false, follow: false } };

export default function AnalyticsPage() {
  return <main id="main-content" className="admin-page"><div className="shell admin-shell">
    <div className="admin-heading"><p className="eyebrow dark">Internal workspace</p><h1>Visitor analytics</h1><p>Review anonymous, first-party website traffic.</p>
      <nav className="admin-nav" aria-label="Administration"><Link href="/admin">Enquiries</Link><Link className="is-active" href="/admin/analytics">Analytics</Link><Link href="/admin/linkedin">LinkedIn posts</Link></nav>
    </div>
    <section className="analytics-panel" aria-label="Visitor analytics"><p>Analytics is temporarily paused to reduce resource usage.</p></section>
  </div></main>;
}
