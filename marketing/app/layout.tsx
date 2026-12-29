import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { Figtree } from 'next/font/google';

import './globals.css';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

/** The brand typeface, from the logo and campaign package. */
const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://voxxa.netlify.app'),
  title: 'Voxa — Practice before it matters',
  description:
    'Rehearse interviews, meetings and everyday conversations with an AI coach in Business English, Spanish and Mandarin.',
  openGraph: {
    title: 'Voxa — Practice before it matters',
    description:
      'Rehearse real conversations with an AI coach before they happen.',
    type: 'website',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Voxa. Practice before it matters.' }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body className="min-h-screen font-sans">
        <div className="relative min-h-screen bg-plum">
          <div className="relative z-10 flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </div>
      </body>
    </html>
  );
}
