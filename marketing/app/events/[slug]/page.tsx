import type { Metadata } from 'next';

import { getPracticeEvent, PRACTICE_EVENTS } from '../../../../constants/events';
import { LegalPage, LegalSection } from '@/components/legal-page';
import { APP_STORE_URL } from '@/lib/site';

type Props = { params: { slug: string } };

/** On the live site, an event without dates says nothing about itself. Previews show the whole page. */
const LIVE = process.env.CONTEXT === 'production';

export const dynamicParams = false;

export function generateStaticParams() {
  return PRACTICE_EVENTS.map(({ slug }) => ({ slug }));
}

function publicEvent(slug: string) {
  const event = getPracticeEvent(slug);
  return event && (event.schedule || !LIVE) ? event : undefined;
}

export function generateMetadata({ params }: Props): Metadata {
  const event = publicEvent(params.slug);
  return {
    title: `${event?.name ?? 'Practice event'} — Voxa`,
    description: event?.long,
    ...(event?.schedule ? {} : { robots: { index: false, follow: false } }),
  };
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export default function EventPage({ params }: Props) {
  const event = publicEvent(params.slug);
  if (!event) {
    return (
      <LegalPage title="Practice event">
        <p>This event isn’t open yet.</p>
      </LegalPage>
    );
  }

  return (
    <LegalPage title={event.name}>
      <p className="text-lg">{event.long}</p>
      <p>
        {event.schedule
          ? `Open from ${day(event.schedule.start)} to ${day(event.schedule.end)}.`
          : 'This event has no dates yet.'}
      </p>

      <LegalSection title="What you’ll practice">
        <ul className="list-disc space-y-2 pl-5">
          {event.objectives.map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      </LegalSection>

      <LegalSection title="How it goes">
        <ol className="list-decimal space-y-2 pl-5">
          {event.steps.map((step) => (
            <li key={step.title}>{step.title}</li>
          ))}
        </ol>
        <p>Each step is a short conversation with Voxa’s AI coach. You need a Voxa account.</p>
      </LegalSection>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <a
          href={`voxa://event/${event.slug}`}
          className="inline-flex justify-center rounded-full bg-apricot px-8 py-3.5 font-semibold text-plum">
          Open in Voxa
        </a>
        <a href={APP_STORE_URL} className="text-apricot hover:underline">
          Get Voxa on the App Store
        </a>
      </div>
    </LegalPage>
  );
}
