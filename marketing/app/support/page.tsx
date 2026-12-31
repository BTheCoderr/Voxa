import type { Metadata } from 'next';
import Link from 'next/link';

import { LegalPage, LegalSection, SupportEmail } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Support — Voxa',
  description: 'Get help with Voxa, Voxa Plus and your account.',
};

export default function SupportPage() {
  return (
    <LegalPage title="Support">
      <p>
        Write to <SupportEmail />. For a problem in the app, include your iPhone model, iOS version, and what you were
        doing when it happened. Never send your password.
      </p>

      <LegalSection title="Change or cancel Voxa Plus">
        <p>
          On iPhone, open Settings, tap your name, then Subscriptions, then Voxa. You can also open Voxa Plus from
          Profile in the app. Deleting the app or your account does not cancel a subscription.
        </p>
      </LegalSection>

      <LegalSection title="Paid, but Voxa Plus isn’t on">
        <p>
          Open the Voxa Plus screen from Profile and tap Restore purchases. Use the same Voxa account and the same
          Apple Account you bought it with.
        </p>
      </LegalSection>

      <LegalSection title="Refunds">
        <p>
          Apple handles refunds for App Store purchases. Ask at{' '}
          <a href="https://reportaproblem.apple.com" className="text-apricot hover:underline">
            reportaproblem.apple.com
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Delete your account">
        <p>
          In the app, open Profile and choose Delete account. The{' '}
          <Link href="/privacy/" className="text-apricot hover:underline">
            privacy policy
          </Link>{' '}
          explains what is removed.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
