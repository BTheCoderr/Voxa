import type { Metadata } from 'next';

import { LegalPage, LegalSection } from '@/components/legal-page';
import { APP_STORE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Coming from another language app — Voxa',
  description: 'What Voxa does, what it doesn’t do, and how to start when you already know some of the language.',
};

export default function SwitchingAppsPage() {
  return (
    <LegalPage title="Coming from another language app">
      <p>
        Many people can finish a lesson and still freeze in a real conversation. Voxa is for that second part: you rehearse
        a conversation that is coming up.
      </p>

      <LegalSection title="Start at your own level">
        <p>
          Voxa can’t bring over your progress, streak or word list from another app. You choose beginner, intermediate or
          advanced yourself, and you can change it at any time, even in the middle of a practice.
        </p>
      </LegalSection>

      <LegalSection title="What is different">
        <p>
          You practice your own situation, such as an interview on Friday. You see what you wrote, a better way to say it,
          and why. There are no ads and no pronunciation scores.
        </p>
      </LegalSection>

      <LegalSection title="When another app fits better">
        <p>
          Voxa has no live voice calls: you type or dictate, and can play the replies aloud. It has a few languages, not
          dozens. If you want a full course from zero, or games, keep the app you have and use Voxa next to it.
        </p>
      </LegalSection>

      <LegalSection title="What it costs">
        <p>
          Your first practice is free, and so are the guided lessons and your history. More practice needs Voxa Plus. The
          app shows the exact price, and the day a trial ends, before you buy.
        </p>
        <p>
          <a href={APP_STORE_URL} className="text-apricot hover:underline">
            Get Voxa on the App Store
          </a>
        </p>
      </LegalSection>
    </LegalPage>
  );
}
