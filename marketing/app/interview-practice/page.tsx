import type { Metadata } from 'next';

import { LegalPage, LegalSection } from '@/components/legal-page';
import { APP_STORE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Practice a job interview in English — Voxa',
  description: 'Free questions to rehearse before a job interview in English, and how to practice your answers with Voxa.',
};

const questions = [
  {
    ask: 'Tell me about yourself.',
    tip: 'Three sentences: what you do now, one thing you did well, and why you want this job.',
    listen: '“I manage the front desk of a small hotel. Last summer I trained four new people. I’m looking for a bigger team.”',
  },
  {
    ask: 'Why did you leave your last job?',
    tip: 'Say what you want next, not what was wrong before.',
    listen: '“I learned a lot there, and I’m ready for more responsibility.”',
  },
  {
    ask: 'Tell me about a problem you solved.',
    tip: 'Say what happened, what you did and what changed. One example is enough.',
    listen: '“Two guests had the same room. I found another room, apologized and called them the next morning.”',
  },
  {
    ask: 'What is your weak point?',
    tip: 'Pick something true and small, then say what you do about it.',
    listen: '“I used to say yes to everything. Now I check my week first.”',
  },
  {
    ask: 'Do you have any questions for us?',
    tip: 'Always have one ready. Ask about the work, not the pay, unless they bring it up.',
    listen: '“What would you want this person to do in the first month?”',
  },
];

export default function InterviewPracticePage() {
  return (
    <LegalPage title="Practice a job interview in English">
      <p>
        Knowing the answer and saying it are two different things. Say these five out loud, or type them, before the day.
        They are free and you don’t need the app.
      </p>

      {questions.map(({ ask, listen, tip }) => (
        <LegalSection key={ask} title={ask}>
          <p>{tip}</p>
          <p>Example: {listen}</p>
        </LegalSection>
      ))}

      <LegalSection title="Rehearse your own interview">
        <p>
          In Voxa you tell the coach which job it is. It asks the questions, you type or dictate your answers, and you see
          a clearer way to say each one and why. Your first practice is free.
        </p>
        <p>
          Voxa can’t promise you the job, and it doesn’t give a pronunciation score.{' '}
          <a href={APP_STORE_URL} className="text-apricot hover:underline">
            Get Voxa on the App Store
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
