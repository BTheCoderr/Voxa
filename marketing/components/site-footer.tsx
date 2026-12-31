import Link from 'next/link';

import { APP_STORE_URL } from '@/lib/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-plumDeep/60 py-16">
      <div className="mx-auto max-w-[75rem] px-4 sm:px-6">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div>
            <img src="/voxa-lockup.svg" alt="Voxa" width={107} height={28} />
            <p className="mt-2 max-w-xs text-sm text-textMuted">Practice before it matters.</p>
          </div>
          <div className="flex flex-wrap gap-x-12 gap-y-6 text-sm">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-textMuted">Legal</span>
              <Link href="/privacy/" className="text-textSecondary hover:text-apricot">
                Privacy
              </Link>
              <Link href="/terms/" className="text-textSecondary hover:text-apricot">
                Terms
              </Link>
              <Link href="/support/" className="text-textSecondary hover:text-apricot">
                Support
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-textMuted">Product</span>
              <a href={APP_STORE_URL} className="text-textSecondary hover:text-apricot">
                App Store
              </a>
              <Link href="/interview-practice/" className="text-textSecondary hover:text-apricot">
                Interview practice
              </Link>
              <Link href="/switching-apps/" className="text-textSecondary hover:text-apricot">
                Switching apps
              </Link>
              <a
                href="https://github.com/BTheCoderr/Voxa"
                className="text-textSecondary hover:text-apricot"
                target="_blank"
                rel="noreferrer">
                GitHub
              </a>
            </div>
          </div>
        </div>
        <p className="mt-12 text-center text-xs text-textMuted md:text-left">
          {new Date().getFullYear()} Voxa
        </p>
      </div>
    </footer>
  );
}
