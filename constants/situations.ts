import type { ScenarioId } from './scenarios';

export type SituationId =
  | 'job_interview'
  | 'business_meeting'
  | 'networking'
  | 'customer_service'
  | 'travel'
  | 'dating'
  | 'small_talk'
  | 'difficult_conversation'
  | 'custom';

export type PracticeStep = { title: string; mission: string };

/** A question whose answer picks a practice. */
export type FollowUp = { id: string; question: string; options: { id: string; label: string; step: PracticeStep }[] };

export type Situation = {
  id: SituationId;
  label: string;
  scenarioId: ScenarioId;
  /** An example for the text box. */
  example: string;
  opening: PracticeStep;
  followUps: FollowUp[];
};

const option = (id: string, label: string, title: string, mission: string) => ({ id, label, step: { title, mission } });

export const SITUATIONS: Situation[] = [
  {
    id: 'job_interview',
    label: 'Job interview',
    scenarioId: 'job_interview',
    example: 'A front desk job at a hotel',
    opening: { title: 'Introduce yourself', mission: 'Introduce yourself in under a minute, then answer one follow-up.' },
    followUps: [
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('story', 'Talking about my experience', 'Tell one strong story', 'Describe one situation, what you did and the result.'),
          option('surprise', 'Surprise questions', 'Handle a surprise question', 'Buy yourself a moment, then answer a question you didn’t expect.'),
          option('pay', 'Pay and conditions', 'Talk about pay', 'Say the range you want and ask one question about the offer.'),
        ],
      },
      {
        id: 'format',
        question: 'How will you meet?',
        options: [
          option('person', 'In person', 'Start and end well', 'Greet the interviewer, make a little small talk and close with a question.'),
          option('video', 'By video', 'Sound clear on video', 'Give short answers, check that you were heard and ask them to repeat something.'),
          option('phone', 'By phone', 'Sound clear on the phone', 'Give short answers without seeing the other person, and confirm the next step.'),
        ],
      },
    ],
  },
  {
    id: 'business_meeting',
    label: 'Business meeting',
    scenarioId: 'business_meeting',
    example: 'Showing a delayed project plan to my manager',
    opening: { title: 'Make your main point', mission: 'Say your main point in two sentences and give one reason.' },
    followUps: [
      {
        id: 'role',
        question: 'What will you do there?',
        options: [
          option('lead', 'Lead it', 'Open and guide the meeting', 'Open the meeting, invite someone to speak and keep to the topic.'),
          option('present', 'Present something', 'Present and take a question', 'Explain one idea step by step and answer a critical question.'),
          option('join', 'Take part', 'Get into the discussion', 'Join in politely, add one point and ask one question.'),
        ],
      },
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('disagree', 'Disagreeing', 'Disagree politely', 'Disagree with one idea without sounding harsh, and suggest another.'),
          option('follow', 'Following fast talk', 'Slow it down', 'Ask someone to repeat or explain, then sum up what you understood.'),
          option('decide', 'Getting a decision', 'Close with a next step', 'Ask for a decision and confirm who does what by when.'),
        ],
      },
    ],
  },
  {
    id: 'networking',
    label: 'Networking',
    scenarioId: 'networking',
    example: 'A design meetup where I know nobody',
    opening: { title: 'Say who you are', mission: 'Introduce yourself in two sentences that invite a question.' },
    followUps: [
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('start', 'Starting', 'Open with a stranger', 'Start a conversation about the event and ask something open.'),
          option('keep', 'Keeping it going', 'Follow up with interest', 'Ask two follow-up questions about what you just heard.'),
          option('leave', 'Leaving politely', 'End it well', 'Suggest staying in touch and leave the conversation politely.'),
        ],
      },
    ],
  },
  {
    id: 'customer_service',
    label: 'Customer service',
    scenarioId: 'customer_support',
    example: 'My first week on the phones at an online shop',
    opening: { title: 'Understand the problem', mission: 'Greet the customer, ask what happened and repeat it back.' },
    followUps: [
      {
        id: 'side',
        question: 'Which side are you on?',
        options: [
          option('agent', 'I help customers', 'Calm an upset customer', 'Acknowledge the frustration, explain what you can do and offer a next step.'),
          option('customer', 'I’m the customer', 'Explain your problem', 'Explain what went wrong, say what you want and stay polite when it isn’t easy.'),
        ],
      },
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('no', 'Saying no', 'Say no kindly', 'Turn down a request clearly and offer something else.'),
          option('accent', 'Understanding people', 'Check what you heard', 'Ask someone to repeat a detail, then confirm it.'),
          option('close', 'Ending the call', 'Close the conversation', 'Sum up what was agreed and end on a good note.'),
        ],
      },
    ],
  },
  {
    id: 'travel',
    label: 'Travel',
    scenarioId: 'travel',
    example: 'Two weeks in Lisbon with my parents',
    opening: { title: 'Ask for help', mission: 'Ask for help politely and repeat back what you were told.' },
    followUps: [
      {
        id: 'moment',
        question: 'What do you want ready first?',
        options: [
          option('airport', 'The airport', 'Sort out a flight problem', 'Explain a problem with your flight or bag and confirm the next step.'),
          option('hotel', 'The hotel', 'Check in and fix a problem', 'Check in, then explain one thing that is wrong with the room.'),
          option('street', 'Getting around', 'Find your way', 'Ask how to get somewhere and check that you understood.'),
        ],
      },
    ],
  },
  {
    id: 'dating',
    label: 'Dating',
    scenarioId: 'dating',
    example: 'A first coffee with someone I met online',
    opening: { title: 'Break the ice', mission: 'Say hello, find something you share and ask about it.' },
    followUps: [
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('silence', 'Awkward silence', 'Move to a new topic', 'Change the topic in a natural way when the talk slows down.'),
          option('self', 'Talking about myself', 'Share a little', 'Tell one short story about yourself, then hand the conversation back.'),
          option('next', 'Saying how I feel', 'Be clear and kind', 'Say honestly whether you would like to meet again, and respect the answer.'),
        ],
      },
    ],
  },
  {
    id: 'small_talk',
    label: 'Small talk',
    scenarioId: 'small_talk',
    example: 'Lunch with my new team',
    opening: { title: 'Start easily', mission: 'Open with something around you and ask a simple question.' },
    followUps: [
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('ideas', 'Finding a topic', 'Find a topic', 'Talk about the weekend, food or the place you are in for a few turns.'),
          option('short', 'My answers are short', 'Say one thing more', 'Answer, add one detail and ask something back.'),
          option('join', 'Joining a group', 'Join a group', 'Join a conversation that has already started and react to what was said.'),
        ],
      },
    ],
  },
  {
    id: 'difficult_conversation',
    label: 'Difficult conversation',
    scenarioId: 'difficult_conversation',
    example: 'Telling my flatmate the rent is late again',
    opening: { title: 'Open the conversation', mission: 'Say what you want to talk about, calmly and without blame.' },
    followUps: [
      {
        id: 'kind',
        question: 'What do you need to do?',
        options: [
          option('ask', 'Ask for a change', 'Make one clear request', 'Say what happened, how it affected you and one thing you are asking for.'),
          option('boundary', 'Set a limit', 'Set a limit', 'Say what you can’t do, briefly and kindly, and hold to it once.'),
          option('sorry', 'Apologize', 'Apologize clearly', 'Say what you did, that you are sorry and what you will do now.'),
        ],
      },
      {
        id: 'worry',
        question: 'What if it gets tense?',
        options: [
          option('angry', 'They may get angry', 'Stay calm', 'Acknowledge the other person’s feelings and return to your point.'),
          option('cry', 'I may get emotional', 'Take a pause', 'Ask for a short pause in a natural way, then go on.'),
          option('avoid', 'They may avoid it', 'Come back to the point', 'Bring the conversation back politely and agree on when to talk again.'),
        ],
      },
    ],
  },
  {
    id: 'custom',
    label: 'Something else',
    scenarioId: 'custom',
    example: 'Calling my child’s school about a trip',
    opening: { title: 'Start the conversation', mission: 'Say why you are here in one or two sentences.' },
    followUps: [
      {
        id: 'worry',
        question: 'Which part feels hardest?',
        options: [
          option('start', 'Starting', 'Start again, shorter', 'Open in one sentence and ask a question.'),
          option('understand', 'Understanding answers', 'Check what you heard', 'Ask the other person to repeat something and confirm it.'),
          option('ask', 'Asking for what I need', 'Ask for what you need', 'Say what you need and why, and ask what happens next.'),
        ],
      },
    ],
  },
];

export const EXPERIENCE_LEVELS = [
  { id: 'first', label: 'First time' },
  { id: 'some', label: 'A few times' },
  { id: 'often', label: 'Often' },
] as const;
export type Experience = (typeof EXPERIENCE_LEVELS)[number]['id'];

export const PLAN_GOALS = [
  { id: 'calm', label: 'Stay calm', focus: 'Staying calm and taking your time' },
  { id: 'clear', label: 'Be clear', focus: 'Short, clear sentences' },
  { id: 'questions', label: 'Handle questions', focus: 'Answering questions directly' },
  { id: 'natural', label: 'Sound natural', focus: 'Natural phrasing' },
  { id: 'polite', label: 'Be polite', focus: 'A polite, friendly tone' },
] as const;
export type PlanGoal = (typeof PLAN_GOALS)[number]['id'];

export function getSituation(id: unknown): Situation | undefined {
  return SITUATIONS.find((situation) => situation.id === id);
}
