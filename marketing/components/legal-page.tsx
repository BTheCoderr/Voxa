import Link from 'next/link';
import type { ReactNode } from 'react';

import { SUPPORT_EMAIL } from '@/lib/site';

export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-text">{title}</h1>
      {updated ? <p className="mt-4 text-sm text-textMuted">Last updated {updated}</p> : null}
      <div className="mt-10 space-y-10 leading-relaxed text-textSecondary">{children}</div>
      <p className="mt-12">
        <Link href="/" className="text-apricot hover:underline">
          Back to home
        </Link>
      </p>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-text">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: { name: string; body: string }[] }) {
  return (
    <ul className="list-disc space-y-3 pl-5">
      {items.map((item) => (
        <li key={item.name}>
          <strong className="text-text">{item.name}:</strong> {item.body}
        </li>
      ))}
    </ul>
  );
}

export function SupportEmail() {
  if (!SUPPORT_EMAIL) return <span className="text-text">[support email to be added]</span>;
  return (
    <a href={`mailto:${SUPPORT_EMAIL}`} className="text-apricot hover:underline">
      {SUPPORT_EMAIL}
    </a>
  );
}
