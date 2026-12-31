import type { Metadata } from 'next';

import { LegalList, LegalPage, LegalSection, SupportEmail } from '@/components/legal-page';
import { LEGAL_UPDATED } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy policy — Voxa',
  description: 'What Voxa collects, who it is shared with, and how to delete it.',
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated={LEGAL_UPDATED}>
      <p>
        Voxa runs the Voxa app and this website, and this policy covers both. Voxa does not show ads and does not sell your personal information.
      </p>

      <LegalSection title="What Voxa collects">
        <LegalList
          items={[
            {
              name: 'Account',
              body: 'your email address and sign-in details. If you sign in with Google, Google also sends your name and a link to your profile picture. If you sign in with Apple, Voxa asks only for your email address, and you can hide it.',
            },
            {
              name: 'Practice',
              body: 'the messages you type or dictate, the coach’s replies, corrections and recaps, along with the scenario, language and level.',
            },
            { name: 'Progress', body: 'completed sessions and lessons, points, streaks and how much you use each day.' },
            {
              name: 'Purchases',
              body: 'if you buy Voxa Plus, your plan, its status and your purchase history. Apple or Google takes the payment, and Voxa never sees your card details.',
            },
            {
              name: 'App use and crashes',
              body: 'screens opened, actions such as finishing a session, how fast the app responds, connection problems, error reports, and basic device details such as model and system version. These reports don’t include your email or your Voxa account ID.',
            },
          ]}
        />
        <p>
          When you tap the microphone in Voxa, your phone itself turns your speech into text. Voxa never receives or keeps
          a recording. If you dictate with your phone’s keyboard instead, the keyboard’s maker does this. Saved phrases,
          coach settings and what you are preparing for stay on your phone until you use them in a practice.
        </p>
      </LegalSection>

      <LegalSection title="How it is used">
        <p>
          Voxa uses this information to run your practice, save your progress, count your free practice and daily limits, provide Voxa Plus,
          fix crashes, compare versions of the Voxa Plus screen, and improve the app.
        </p>
      </LegalSection>

      <LegalSection title="AI companies">
        <p>
          The app asks for your permission before it sends practice to an AI company. It does not add your name or
          email. Anything personal you type into a message is sent as part of that message, so leave out details you
          don’t want to share.
        </p>
        <LegalList
          items={[
            {
              name: 'Groq or Google (Gemini)',
              body: 'your messages, scenario, level and goal, what you wrote about a conversation you are preparing for, and a short note on what you are working on, with phrases you saved. They use it to write replies, corrections and recaps. You can turn the note off in Coach settings.',
            },
            { name: 'ElevenLabs', body: 'the text of a reply or phrase you ask to hear, to read it aloud.' },
          ]}
        />
        <p>You can withdraw permission in the app under Profile, then Share practice with AI.</p>
      </LegalSection>

      <LegalSection title="Other companies that help run Voxa">
        <LegalList
          items={[
            { name: 'Supabase', body: 'stores accounts, practice and progress.' },
            {
              name: 'Apple and Google',
              body: 'if you choose to sign in with them, they confirm who you are and know that you use Voxa. They don’t receive your practice.',
            },
            {
              name: 'RevenueCat',
              body: 'receives your Voxa account ID, purchase history and visits to the Voxa Plus screen.',
            },
            { name: 'PostHog', body: 'receives app use, speed measurements and crash reports.' },
            {
              name: 'Netlify',
              body: 'hosts this website. If you joined the earlier TestFlight waitlist, it also stored the email you entered.',
            },
          ]}
        />
        <p>
          Each company handles the information under its own terms and may process it outside your country. Voxa may
          also share information when the law requires it.
        </p>
      </LegalSection>

      <LegalSection title="Keeping and deleting your information">
        <p>
          Voxa keeps your account, practice and progress until you delete your account. To delete it, open Profile and
          choose Delete account. That permanently removes your account, practice, corrections, progress and usage
          records from Voxa’s database, and clears practice data on that device.
        </p>
        <p>
          Purchase records at Apple, Google and RevenueCat are not removed by this step, and deleting your account does
          not cancel a subscription.
        </p>
      </LegalSection>

      <LegalSection title="Your choices">
        <p>
          You can ask for a copy of your information, a correction, or deletion of something the app can’t delete, by
          writing to <SupportEmail />. Practice reminders are off unless you turn them on.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          Voxa is not directed to children under 13. If you believe a child has given Voxa personal information, write
          to <SupportEmail /> so it can be deleted.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          The date at the top changes whenever this policy does. For privacy questions, write to <SupportEmail />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
