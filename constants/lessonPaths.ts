import type { LaunchLanguage } from '@/constants/scenarios';
import type { LessonNode } from '@/lib/lessons/types';
import type { UserLevel } from '@/lib/realtime/types';

type LessonPathKey = `${LaunchLanguage}_${UserLevel}`;

const SPANISH_BEGINNER: LessonNode[] = [
  {
    id: 'es_greetings',
    title: 'Greetings',
    subtitle: 'Say hello with confidence',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: 'Start with “Hola” — the universal hello. Add “Buenos días” before noon or “Buenas tardes” in the afternoon.' },
      { id: '2', text: '“¿Cómo estás?” asks how someone is. Reply “Bien, gracias” (fine, thanks) or “Muy bien” (very well).' },
      { id: '3', text: 'Close warmly with “Hasta luego” (see you later) or “Adiós” when leaving.' },
    ],
  },
  {
    id: 'es_introductions',
    title: 'Introductions',
    subtitle: 'Share your name and where you’re from',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '“Me llamo…” means “My name is…” Follow with your name.' },
      { id: '2', text: '“Soy de…” tells people where you’re from. Example: “Soy de Estados Unidos.”' },
      { id: '3', text: 'Ask back: “¿Cómo te llamas?” (What’s your name?) and “¿De dónde eres?” (Where are you from?)' },
    ],
  },
  {
    id: 'es_ordering_coffee',
    title: 'Ordering Coffee',
    subtitle: 'Order politely at a café',
    order: 3,
    scenarioId: 'restaurant',
    lecture: [
      { id: '1', text: '“Quisiera un café, por favor” — I would like a coffee, please. Polite and natural.' },
      { id: '2', text: 'Sizes: “pequeño” (small), “mediano” (medium), “grande” (large).' },
      { id: '3', text: 'Finish with “La cuenta, por favor” when you’re ready to pay.' },
    ],
  },
  {
    id: 'es_small_talk',
    title: 'Small Talk',
    subtitle: 'Light conversation beyond basics',
    order: 4,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: 'Weather opener: “Hace buen tiempo hoy” (The weather is nice today).' },
      { id: '2', text: 'Show interest: “¿Qué te gusta hacer?” (What do you like to do?)' },
      { id: '3', text: 'React naturally: “¡Qué interesante!” or “Yo también” (Me too).' },
    ],
  },
  {
    id: 'es_travel_basics',
    title: 'Travel Basics',
    subtitle: 'Navigate airports and hotels',
    order: 5,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: 'At check-in: “Tengo una reserva a nombre de…” (I have a reservation under…)' },
      { id: '2', text: 'Ask for help: “¿Dónde está…?” (Where is…?) + your destination.' },
      { id: '3', text: 'Emergency phrase: “No entiendo, ¿puede repetir?” (I don’t understand, can you repeat?)' },
    ],
  },
];

const BUSINESS_ENGLISH_BEGINNER: LessonNode[] = [
  {
    id: 'be_job_interview',
    title: 'Job Interview',
    subtitle: 'Answer clearly under pressure',
    order: 1,
    scenarioId: 'job_interview',
    lecture: [
      { id: '1', text: 'Open strong: “Thank you for the opportunity. I’m excited to discuss the role.”' },
      { id: '2', text: 'Use STAR for behavioral questions: Situation, Task, Action, Result.' },
      { id: '3', text: 'Close with a thoughtful question: “What does success look like in the first 90 days?”' },
    ],
  },
  {
    id: 'be_networking',
    title: 'Networking',
    subtitle: 'Warm intros and follow-ups',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: 'Lead with context: “Hi, I’m [name] — I work in [field]. What brings you here?”' },
      { id: '2', text: 'Find common ground, then ask one open question about their work.' },
      { id: '3', text: 'Exit gracefully: “It was great meeting you. I’ll send a quick follow-up this week.”' },
    ],
  },
  {
    id: 'be_team_meeting',
    title: 'Team Meeting',
    subtitle: 'Contribute without dominating',
    order: 3,
    scenarioId: 'business_meeting',
    lecture: [
      { id: '1', text: 'Agree and add: “I agree with [name], and I’d also suggest…”' },
      { id: '2', text: 'Disagree politely: “I see it differently — here’s another angle to consider.”' },
      { id: '3', text: 'Summarize: “So far we’ve aligned on X. Should we decide on Y next?”' },
    ],
  },
  {
    id: 'be_client_call',
    title: 'Client Call',
    subtitle: 'Professional tone on calls',
    order: 4,
    scenarioId: 'customer_support',
    lecture: [
      { id: '1', text: 'Set the agenda upfront: “Today I’d like to cover three items…”' },
      { id: '2', text: 'Confirm understanding: “Just to recap, you need X by Friday — is that right?”' },
      { id: '3', text: 'Handle delays honestly: “I’ll follow up with a timeline by end of day.”' },
    ],
  },
  {
    id: 'be_follow_up',
    title: 'Follow Up',
    subtitle: 'Emails and messages that land',
    order: 5,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: 'Subject line: specific and scannable — “Follow-up: [topic] from [event]”' },
      { id: '2', text: 'First line: reference your meeting. “Great connecting at…”' },
      { id: '3', text: 'One clear ask: “Would you be open to a 15-minute call next week?”' },
    ],
  },
];

const MANDARIN_BEGINNER: LessonNode[] = [
  {
    id: 'zh_greetings',
    title: 'Greetings',
    subtitle: '你好 and beyond',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: '你好 (nǐ hǎo) — hello. 早上好 (zǎo shang hǎo) — good morning.' },
      { id: '2', text: '你好吗？(nǐ hǎo ma?) — How are you? 我很好 (wǒ hěn hǎo) — I’m fine.' },
      { id: '3', text: '再见 (zài jiàn) — goodbye. 谢谢 (xiè xie) — thank you.' },
    ],
  },
  {
    id: 'zh_introductions',
    title: 'Introductions',
    subtitle: 'Name, origin, and polite forms',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '我叫… (wǒ jiào…) — My name is… 我是…人 (wǒ shì … rén) — I am from…' },
      { id: '2', text: '很高兴认识你 (hěn gāo xìng rèn shi nǐ) — Nice to meet you.' },
      { id: '3', text: '请问 (qǐng wèn) — excuse me / may I ask — softens questions.' },
    ],
  },
  {
    id: 'zh_food_ordering',
    title: 'Food Ordering',
    subtitle: 'Order at a restaurant',
    order: 3,
    scenarioId: 'restaurant',
    lecture: [
      { id: '1', text: '我要… (wǒ yào …) — I would like… 请给我… (qǐng gěi wǒ …) — Please give me…' },
      { id: '2', text: '这个 (zhè ge) — this one. 那个 (nà ge) — that one.' },
      { id: '3', text: '买单 (mǎi dān) — check please. 好吃 (hǎo chī) — delicious!' },
    ],
  },
  {
    id: 'zh_directions',
    title: 'Directions',
    subtitle: 'Ask and understand routes',
    order: 4,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: '…在哪里？(… zài nǎ lǐ?) — Where is …?' },
      { id: '2', text: '左转 (zuǒ zhuǎn) — turn left. 右转 (yòu zhuǎn) — turn right. 直走 (zhí zǒu) — go straight.' },
      { id: '3', text: '远吗？(yuǎn ma?) — Is it far? 很近 (hěn jìn) — very close.' },
    ],
  },
  {
    id: 'zh_daily_conversation',
    title: 'Daily Conversation',
    subtitle: 'Everyday phrases and rhythm',
    order: 5,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: '今天怎么样？(jīn tiān zěn me yàng?) — How’s today going?' },
      { id: '2', text: '我觉得… (wǒ jué de …) — I think… — safe way to share opinions.' },
      { id: '3', text: '没问题 (méi wèn tí) — no problem. 可以的 (kě yǐ de) — that works.' },
    ],
  },
];

const FRENCH_BEGINNER: LessonNode[] = [
  {
    id: 'fr_greetings',
    title: 'Greetings',
    subtitle: 'Say hello the way people really do',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: '“Bonjour” works with everyone until evening, then “Bonsoir”. “Salut” is only for people you know.' },
      { id: '2', text: '“Comment allez-vous ?” is formal. “Ça va ?” is casual. Answer “Ça va bien, merci. Et vous ?” or “Et toi ?”' },
      { id: '3', text: 'Leave with “Au revoir, bonne journée !” (Goodbye, have a good day!)' },
    ],
  },
  {
    id: 'fr_introductions',
    title: 'Introductions',
    subtitle: 'Say who you are and what you do',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '“Je m’appelle…” means “My name is…” “Enchanté” (or “Enchantée” if you are a woman) means “Nice to meet you.”' },
      { id: '2', text: 'Jobs need no article: “Je suis infirmière” (I’m a nurse), not “une infirmière”.' },
      { id: '3', text: 'Ask back: “Et vous, que faites-vous dans la vie ?” (And you, what do you do?)' },
    ],
  },
  {
    id: 'fr_ordering_coffee',
    title: 'At the Café',
    subtitle: 'Order politely',
    order: 3,
    scenarioId: 'restaurant',
    lecture: [
      { id: '1', text: 'Say “Bonjour” first, then “Je voudrais un café, s’il vous plaît.” (I would like a coffee, please.)' },
      { id: '2', text: '“Je veux” (I want) sounds blunt with a stranger. “Je voudrais” is the polite form.' },
      { id: '3', text: 'To pay: “L’addition, s’il vous plaît.” (The bill, please.)' },
    ],
  },
  {
    id: 'fr_tu_vous',
    title: 'Tu or Vous',
    subtitle: 'Choose formal or casual',
    order: 4,
    scenarioId: 'business_meeting',
    lecture: [
      { id: '1', text: '“Vous” is for strangers, customers, older people and more than one person. “Tu” is for friends, family and children.' },
      { id: '2', text: 'When you aren’t sure, start with “vous”. The other person may say “On peut se tutoyer ?” (Can we use tu?)' },
      { id: '3', text: 'The verb changes too: “Tu peux m’aider ?” becomes “Pouvez-vous m’aider ?” (Can you help me?)' },
    ],
  },
  {
    id: 'fr_travel_basics',
    title: 'Travel Basics',
    subtitle: 'Ask for help on the way',
    order: 5,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: '“Excusez-moi, où est la gare ?” (Excuse me, where is the station?)' },
      { id: '2', text: '“J’ai une réservation au nom de…” (I have a reservation under the name…)' },
      { id: '3', text: 'If it’s too fast: “Pouvez-vous répéter plus lentement, s’il vous plaît ?” (Can you repeat that more slowly, please?)' },
    ],
  },
];

/** Modern Standard Arabic. The other dialects have no lessons, so these are never shown as one of them. */
const ARABIC_BEGINNER: LessonNode[] = [
  {
    id: 'ar_greetings',
    title: 'Greetings',
    subtitle: 'Say hello and answer politely',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: '“مرحبا” (marhaban) means “Hello.” “السلام عليكم” (as-salamu alaykum) is a common greeting, answered with “وعليكم السلام” (wa alaykum as-salam).' },
      { id: '2', text: '“كيف حالك؟” (kayfa haluk?) means “How are you?” Answer “بخير، شكرا” (bi-khayr, shukran), “Fine, thank you.”' },
      { id: '3', text: 'Leave with “مع السلامة” (maa as-salama), “Goodbye.”' },
    ],
  },
  {
    id: 'ar_introductions',
    title: 'Introductions',
    subtitle: 'Share your name and where you’re from',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '“اسمي…” (ismi…) means “My name is…”' },
      { id: '2', text: '“أنا من…” (ana min…) means “I am from…”' },
      { id: '3', text: 'After meeting someone, say “تشرفنا” (tasharrafna), “Pleased to meet you.”' },
    ],
  },
  {
    id: 'ar_ordering',
    title: 'At the Restaurant',
    subtitle: 'Order politely',
    order: 3,
    scenarioId: 'restaurant',
    lecture: [
      { id: '1', text: '“أريد قهوة، من فضلك” (urid qahwa, min fadlak) means “I would like a coffee, please.” Say “من فضلكِ” (min fadliki) to a woman.' },
      { id: '2', text: '“ماذا تنصحني؟” (madha tansahuni?) means “What do you recommend?”' },
      { id: '3', text: 'To pay: “الحساب، من فضلك” (al-hisab, min fadlak), “The bill, please.”' },
    ],
  },
  {
    id: 'ar_travel_basics',
    title: 'Travel Basics',
    subtitle: 'Ask for help on the way',
    order: 4,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: '“أين المحطة؟” (ayna al-mahatta?) means “Where is the station?”' },
      { id: '2', text: '“لدي حجز باسم…” (ladayya hajz bi-ism…) means “I have a reservation under the name…”' },
      { id: '3', text: 'If you didn’t understand: “لم أفهم. هل يمكنك أن تعيد؟” (lam afham. hal yumkinuka an tu‘id?), “I didn’t understand. Can you repeat that?”' },
    ],
  },
];

/** Intermediate tracks reuse beginner structure with same scenario mapping for MVP */
const SPANISH_INTERMEDIATE = SPANISH_BEGINNER.map((l) => ({
  ...l,
  id: l.id.replace('es_', 'es_int_'),
  subtitle: `${l.subtitle} · Intermediate`,
}));

const BUSINESS_ENGLISH_INTERMEDIATE = BUSINESS_ENGLISH_BEGINNER.map((l) => ({
  ...l,
  id: l.id.replace('be_', 'be_int_'),
  subtitle: `${l.subtitle} · Intermediate`,
}));

const MANDARIN_INTERMEDIATE = MANDARIN_BEGINNER.map((l) => ({
  ...l,
  id: l.id.replace('zh_', 'zh_int_'),
  subtitle: `${l.subtitle} · Intermediate`,
}));

const LESSON_PATHS: Record<LessonPathKey, LessonNode[]> = {
  spanish_beginner: SPANISH_BEGINNER,
  spanish_intermediate: SPANISH_INTERMEDIATE,
  spanish_advanced: SPANISH_INTERMEDIATE,
  english_business_beginner: BUSINESS_ENGLISH_BEGINNER,
  english_business_intermediate: BUSINESS_ENGLISH_INTERMEDIATE,
  english_business_advanced: BUSINESS_ENGLISH_INTERMEDIATE,
  mandarin_beginner: MANDARIN_BEGINNER,
  mandarin_intermediate: MANDARIN_INTERMEDIATE,
  mandarin_advanced: MANDARIN_INTERMEDIATE,
  // One set for now. Every level gets it rather than a second copy labelled harder than it is.
  french_beginner: FRENCH_BEGINNER,
  french_intermediate: FRENCH_BEGINNER,
  french_advanced: FRENCH_BEGINNER,
  arabic_beginner: ARABIC_BEGINNER,
  arabic_intermediate: ARABIC_BEGINNER,
  arabic_advanced: ARABIC_BEGINNER,
};

export function getLessonsForPath(language: LaunchLanguage, level: UserLevel): LessonNode[] {
  return LESSON_PATHS[`${language}_${level}`];
}

export function getLessonById(lessonId: string): LessonNode | undefined {
  for (const nodes of Object.values(LESSON_PATHS)) {
    const found = nodes.find((n) => n.id === lessonId);
    if (found) return found;
  }
  return undefined;
}
