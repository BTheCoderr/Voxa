import Link from 'next/link';

import { APP_STORE_URL } from '@/lib/site';

const features = [
  { title: 'Practice with a coach', body: 'Type or dictate your answer and get a reply in the scene.' },
  { title: 'Clear corrections', body: 'See what you said, a better way to say it, and why.' },
  { title: 'Hear it aloud', body: 'Play a reply or phrase to hear how it sounds.' },
  { title: 'Guided lessons', body: 'Short lessons that lead into a conversation.' },
  { title: 'Progress you can see', body: 'Streaks, sessions and past conversations in one place.' },
  { title: 'Real situations', body: 'Job interviews, meetings, travel, small talk and more.' },
];

const faqItems = [
  {
    q: 'Is Voxa a certified language test?',
    a: 'No. Voxa is practice software — not an exam or certificate program.',
  },
  {
    q: 'Does Voxa replace a human teacher?',
    a: 'No. It complements tutors, classes, and immersion. Best for reps between real conversations.',
  },
  {
    q: 'Which languages can I practice?',
    a: 'Business English, conversational Spanish, and conversational Mandarin.',
  },
  {
    q: 'Is this available on iPhone?',
    a: 'Yes. Voxa is on the App Store.',
  },
  {
    q: 'Is Voxa free?',
    a: 'Your first practice with the coach is free, and so are the guided lessons and your history. To keep practicing with the coach, you need Voxa Plus, a weekly, monthly or yearly subscription.',
  },
  {
    q: 'Do I talk to Voxa out loud?',
    a: 'You type or dictate your side, and you can play the coach’s replies aloud. Voxa does not offer live voice calls.',
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative px-4 pb-24 pt-12 sm:px-6 sm:pt-20 md:pb-32">
        <div className="mx-auto max-w-6xl">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.2em] text-apricot/90">AI speaking practice</p>
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-tight tracking-tight text-text sm:text-5xl md:text-6xl md:leading-[1.08]">
            Practice before it matters.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-textSecondary sm:text-xl">
            Rehearse interviews, meetings and everyday conversations with an AI coach, in Business English, Spanish or
            Mandarin.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <a
              href={APP_STORE_URL}
              className="inline-flex justify-center rounded-full bg-apricot px-8 py-3.5 text-base font-semibold text-plum transition hover:opacity-95">
              Get Voxa on the App Store
            </a>
            <Link
              href="/#how-it-works"
              className="inline-flex justify-center rounded-full border border-white/20 px-8 py-3.5 text-base font-medium text-text transition hover:border-apricot/50 hover:text-apricot">
              See how it works
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-white/5 bg-plumDeep/40 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-text sm:text-3xl">
            Speaking stays hard when practice doesn’t feel real.
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              'Embarrassment and fear of mistakes keep many learners quiet — even after years of study.',
              'Textbooks and apps rarely recreate the pace, overlap, and pressure of real dialogue.',
              'Voxa lets you try the words first, before the conversation that counts.',
            ].map((copy) => (
              <p key={copy.slice(0, 24)} className="glass rounded-2xl p-6 text-sm leading-relaxed text-textSecondary">
                {copy}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-text sm:text-3xl">
            How it works
          </h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              { step: '1', title: 'Pick your goal', body: 'Align practice with the conversations you actually need.' },
              { step: '2', title: 'Choose a scenario', body: 'Meetings, interviews, small talk — context that sticks.' },
              {
                step: '3',
                title: 'Practice your side',
                body: 'Answer in your own words, then see how to say it better.',
              },
            ].map((item) => (
              <li key={item.step} className="glass-strong relative rounded-2xl p-8">
                <span className="text-4xl font-light text-apricot">{item.step}</span>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-xl font-semibold text-text">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-textSecondary">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="languages" className="scroll-mt-24 border-t border-white/5 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-text sm:text-3xl">
            Language paths
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {['Business English', 'Conversational Spanish', 'Conversational Mandarin'].map((title) => (
              <div
                key={title}
                className="glass rounded-2xl p-8 transition hover:border-apricot/30">
                <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-text">{title}</h3>
                <p className="mt-2 text-sm text-textMuted">Everyday scenarios at your level.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-text sm:text-3xl">
            What you get
          </h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <li key={f.title} className="glass rounded-2xl p-6">
                <h3 className="font-medium text-text">{f.title}</h3>
                <p className="mt-2 text-sm text-textSecondary">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 border-t border-white/5 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-text sm:text-3xl">FAQ</h2>
          <dl className="mt-10 space-y-6">
            {faqItems.map((item) => (
              <div key={item.q} className="glass rounded-2xl p-6">
                <dt className="font-medium text-text">{item.q}</dt>
                <dd className="mt-3 text-sm leading-relaxed text-textSecondary">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
