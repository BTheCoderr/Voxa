import type { Metadata } from 'next';
import Link from 'next/link';

import { LegalPage, LegalSection, SupportEmail } from '@/components/legal-page';
import { LEGAL_UPDATED } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms of use — Voxa',
  description: 'The terms for using Voxa and Voxa Plus.',
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated={LEGAL_UPDATED}>
      <p>
        Voxa runs the Voxa app and this website. By using them, you agree to these terms. If you don’t agree, please don’t
        use Voxa.
      </p>

      <LegalSection title="What Voxa is">
        <p>
          Voxa is a tool for practicing conversations with an AI coach. It is not a certified language test, a
          professional translator, or a replacement for a qualified teacher.
        </p>
        <p>
          AI replies, corrections and suggestions can be wrong or incomplete. Use your own judgment, especially before
          relying on them for work, legal, medical, financial or safety matters.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <p>
          Keep your sign-in details private. You are responsible for what happens through your account. Don’t use Voxa
          for anything unlawful, abusive or harmful, and don’t try to get around its limits or disrupt the service.
        </p>
        <p>
          What you write stays yours. You allow Voxa and the companies that help run it to process it so the app can
          work, as described in the{' '}
          <Link href="/privacy/" className="text-apricot hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="Voxa Plus">
        <p>
          Each account gets one free practice with the AI coach. Voxa Plus is an optional subscription that lets you
          keep practicing, up to a daily limit. The app shows that limit, and the price and length of each plan, before
          you buy.
        </p>
        <ul className="list-disc space-y-3 pl-5">
          <li>Payment is charged to your Apple or Google account when you confirm the purchase.</li>
          <li>
            The plan renews automatically at the price shown until you cancel. Cancel in your store account settings at
            least 24 hours before it renews.
          </li>
          <li>
            If a plan starts with a free trial or a lower first price, it renews at the regular price unless you cancel
            at least 24 hours before that period ends. The store decides who can use an introductory offer.
          </li>
          <li>After you cancel, Voxa Plus stays on until the period you paid for ends.</li>
          <li>Apple or Google handles refund requests under its own rules.</li>
          <li>Deleting your Voxa account does not cancel a subscription.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Availability and changes">
        <p>
          Voxa depends on the internet and on other companies’ services, so it may sometimes be slow, unavailable or
          changed. What is free, and other features, can change. These terms can change too, and the date at the top will show
          when they did.
        </p>
      </LegalSection>

      <LegalSection title="Responsibility">
        <p>
          Voxa is provided as is. As far as the law allows, Voxa is not responsible for indirect losses that
          come from using Voxa or relying on AI output. Nothing here limits rights you have under consumer law.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          For questions about these terms, write to <SupportEmail />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
