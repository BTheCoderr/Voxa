import type { ScenarioId } from './scenarios';

/**
 * Practice events for the App Store's "In-App Events". The app, the website and the tests read this
 * one list. An event without a schedule isn't open, and nothing here publishes anything.
 * How to open one: VOXA_EVENT_REGISTRY.md.
 */
export type EventStep = { title: string; mission: string; focus: string; scenarioId: ScenarioId };

export type PracticeEvent = {
  /** Part of the link, so it must never change once the event is published. */
  slug: string;
  name: string;
  /** Only when `name` is over Apple's 30 characters. */
  storeName?: string;
  /** One of the badges App Store Connect offers. */
  badge: 'Challenge' | 'Special Event';
  /** Apple allows 50 characters. */
  short: string;
  /** Apple allows 120 characters. */
  long: string;
  objectives: string[];
  steps: EventStep[];
  /** Shown after the last step. */
  recap: string;
  /** For events about one language. The others use the language someone is learning. */
  path?: 'business_english';
  /** First and last moment, with a time zone. Apple allows at most 31 days. */
  schedule: { start: string; end: string } | null;
};

const step = (scenarioId: ScenarioId, title: string, focus: string, mission: string): EventStep => ({
  scenarioId,
  title,
  focus,
  mission,
});

export const PRACTICE_EVENTS: PracticeEvent[] = [
  {
    slug: 'interview-warmup',
    name: 'The Interview Warmup',
    badge: 'Challenge',
    short: 'Three short practices before your interview',
    long: 'Practice your introduction, one strong story and a surprise question with an AI coach.',
    objectives: ['Introduce yourself in under a minute', 'Tell one clear story', 'Answer a question you didn’t expect'],
    steps: [
      step('job_interview', 'Your introduction', 'Short, clear sentences', 'Introduce yourself in under a minute, then answer one follow-up.'),
      step('job_interview', 'One strong story', 'Situation, action, result', 'Describe one situation, what you did and the result.'),
      step('job_interview', 'The surprise question', 'Taking a moment to think', 'Buy yourself a moment, then answer a question you didn’t expect.'),
    ],
    recap: 'You now have an introduction, a story and a way to buy time.',
    schedule: null,
  },
  {
    slug: 'seat-at-the-table',
    name: 'A Seat at the Table',
    badge: 'Challenge',
    short: 'Speak up in your next meeting',
    long: 'Practice joining a discussion, disagreeing politely and closing with a clear next step.',
    objectives: ['Join a discussion politely', 'Disagree without sounding harsh', 'Close with a next step'],
    steps: [
      step('business_meeting', 'Join in', 'Getting into a discussion', 'Join in politely, add one point and ask one question.'),
      step('business_meeting', 'Disagree politely', 'A tactful tone', 'Disagree with one idea without sounding harsh, and suggest another.'),
      step('business_meeting', 'Agree on what’s next', 'Clear closing', 'Ask for a decision and confirm who does what by when.'),
    ],
    recap: 'You practiced joining in, disagreeing and closing.',
    schedule: null,
  },
  {
    slug: 'small-talk-comeback',
    name: 'Small Talk Comeback',
    badge: 'Challenge',
    short: 'Keep a friendly chat going',
    long: 'Three relaxed practices to start a chat, add one detail and move to a new topic.',
    objectives: ['Start with something around you', 'Say one thing more', 'Change the topic naturally'],
    steps: [
      step('small_talk', 'Start easily', 'Simple openings', 'Open with something around you and ask a simple question.'),
      step('small_talk', 'Say one thing more', 'Longer answers', 'Answer, add one detail and ask something back.'),
      step('small_talk', 'Change the topic', 'Conversation flow', 'Move to a new topic in a natural way when the talk slows down.'),
    ],
    recap: 'You can start, continue and change a conversation.',
    schedule: null,
  },
  {
    slug: 'first-day-at-work',
    name: 'Your First Day at Work',
    badge: 'Special Event',
    short: 'Meet your new team with less stress',
    long: 'Practice introducing yourself, asking for help and joining your new team at lunch.',
    objectives: ['Introduce yourself to colleagues', 'Ask for help without worry', 'Join a conversation at lunch'],
    steps: [
      step('networking', 'Meet the team', 'A friendly introduction', 'It’s your first day at work. Say who you are and what you will do, and ask about the other person.'),
      step('business_meeting', 'Ask for help', 'Asking clearly', 'It’s your first day at work. Ask a colleague to explain something and check that you understood.'),
      step('small_talk', 'Lunch together', 'Natural phrasing', 'It’s your first day at work. Join your new team at lunch and keep the chat going for a few turns.'),
    ],
    recap: 'You practiced meeting people, asking for help and joining in.',
    schedule: null,
  },
  {
    slug: 'salary-conversation',
    name: 'The Salary Conversation',
    badge: 'Challenge',
    short: 'Practice asking for the pay you want',
    long: 'Rehearse naming your number, giving your reasons and answering a no. Language practice only.',
    objectives: ['Say your number clearly', 'Give two reasons', 'Answer a first no politely'],
    steps: [
      step('business_meeting', 'Open the topic', 'A calm start', 'Talk with a manager about pay. Say why you asked for this meeting and what you would like.'),
      step('business_meeting', 'Give your reasons', 'Facts before feelings', 'Talk with a manager about pay. Name a figure and give two reasons from your work.'),
      step('business_meeting', 'Answer a no', 'Staying polite and firm', 'Talk with a manager about pay. The first answer is no. Ask what would need to change and agree on when to talk again.'),
    ],
    recap: 'You have an opening, your reasons and an answer to a no.',
    schedule: null,
  },
  {
    slug: 'airport-english',
    name: 'Airport English',
    badge: 'Special Event',
    short: 'Be ready for check-in, security and delays',
    long: 'Three short practices in English for check-in, a flight change and a missing bag.',
    objectives: ['Check in and answer questions', 'Sort out a changed flight', 'Report a missing bag'],
    steps: [
      step('airport', 'Check in', 'Quick, simple answers', 'Check in for a flight and answer two questions about your bags.'),
      step('airport', 'A changed flight', 'Asking for options', 'Your flight has changed. Ask what your options are and choose one.'),
      step('airport', 'A missing bag', 'Describing clearly', 'Your bag didn’t arrive. Describe it and ask what happens next.'),
    ],
    recap: 'You practiced check-in, a flight change and a missing bag.',
    path: 'business_english',
    schedule: null,
  },
  {
    slug: 'customer-service-under-pressure',
    name: 'Customer Service Under Pressure',
    storeName: 'Service Under Pressure',
    badge: 'Challenge',
    short: 'Stay calm with an upset customer',
    long: 'Practice listening, saying no kindly and closing a hard call with a clear next step.',
    objectives: ['Acknowledge frustration', 'Say no and offer something else', 'Close with a clear next step'],
    steps: [
      step('customer_support', 'Listen first', 'Acknowledging the problem', 'A customer is upset. Let them explain, acknowledge it and repeat the problem back.'),
      step('customer_support', 'Say no kindly', 'A kind, clear no', 'Turn down a request you can’t meet and offer something else.'),
      step('customer_support', 'Close the call', 'Clear next steps', 'Sum up what was agreed, say what happens next and end politely.'),
    ],
    recap: 'You practiced listening, saying no and closing well.',
    schedule: null,
  },
  {
    slug: 'five-days-of-confidence',
    name: 'Five Days of Confidence',
    badge: 'Challenge',
    short: 'Five small practices, at your own pace',
    long: 'One short conversation a day, from an easy hello to a hard question. Miss a day and carry on.',
    objectives: ['Speak a little every day', 'Move from easy to harder moments', 'Notice what gets easier'],
    steps: [
      step('small_talk', 'Day 1: Say hello', 'An easy start', 'Say hello, ask one question and answer one.'),
      step('restaurant', 'Day 2: Ask for something', 'Asking politely', 'Order something and make one change politely.'),
      step('networking', 'Day 3: Talk about yourself', 'Speaking about yourself', 'Say who you are and what you care about in three sentences.'),
      step('business_meeting', 'Day 4: Give your opinion', 'Clear opinions', 'Say what you think about an idea and why.'),
      step('job_interview', 'Day 5: Answer a hard question', 'Staying calm', 'Take a moment, then answer a difficult question about yourself.'),
    ],
    recap: 'Five conversations done, each a little harder than the last.',
    schedule: null,
  },
  {
    slug: 'networking-room',
    name: 'The Networking Room',
    badge: 'Special Event',
    short: 'Meet someone new and leave politely',
    long: 'Practice opening with a stranger, asking good follow-ups and ending the conversation well.',
    objectives: ['Open with a stranger', 'Ask two good follow-ups', 'Leave politely and stay in touch'],
    steps: [
      step('networking', 'Open the door', 'Natural openings', 'Start a conversation about the event and ask something open.'),
      step('networking', 'Get curious', 'Follow-up questions', 'Ask two follow-up questions about what you just heard.'),
      step('networking', 'Leave well', 'A graceful exit', 'Suggest staying in touch and leave the conversation politely.'),
    ],
    recap: 'You practiced opening, following up and leaving well.',
    schedule: null,
  },
  {
    slug: 'difficult-conversation',
    name: 'A Difficult Conversation',
    badge: 'Special Event',
    short: 'Say the hard thing clearly and kindly',
    long: 'Rehearse opening a hard talk, making one clear request and staying calm if it gets tense.',
    objectives: ['Open without blame', 'Make one clear request', 'Stay calm if it gets tense'],
    steps: [
      step('difficult_conversation', 'Open the conversation', 'A calm opening', 'Say what you want to talk about, calmly and without blame.'),
      step('difficult_conversation', 'Make one request', 'Being specific', 'Say what happened, how it affected you and one thing you are asking for.'),
      step('difficult_conversation', 'Stay calm', 'Acknowledging feelings', 'The other person is upset. Acknowledge it and return to your point.'),
    ],
    recap: 'You practiced opening, asking and staying calm.',
    schedule: null,
  },
];

export function getPracticeEvent(slug: unknown): PracticeEvent | undefined {
  return PRACTICE_EVENTS.find((event) => event.slug === slug);
}

export type EventStatus = 'unscheduled' | 'upcoming' | 'open' | 'ended';

export function getEventStatus(event: PracticeEvent, now = Date.now()): EventStatus {
  if (!event.schedule) return 'unscheduled';
  if (now < Date.parse(event.schedule.start)) return 'upcoming';
  return now <= Date.parse(event.schedule.end) ? 'open' : 'ended';
}
