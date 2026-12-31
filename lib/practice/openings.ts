import type { FrenchRegister } from '../../constants/french';
import type { ScenarioId } from '../../constants/scenarios';

/** The coach's first line and an idea for the answer, each with its meaning in English. */
export type Opening = {
  ask: string;
  askMeans: string;
  reply: string;
  replyMeans: string;
  /** How `ask` is said, in Latin letters. */
  roman?: string;
};

const opening = (ask: string, askMeans: string, reply: string, replyMeans: string, roman?: string): Opening => ({
  ask,
  askMeans,
  reply,
  replyMeans,
  roman,
});

/** Each scene in both registers, because “tu” to a recruiter or “vous” to a friend teaches the wrong thing. */
export const FRENCH_OPENINGS: Record<ScenarioId, Record<FrenchRegister, Opening[]>> = {
  job_interview: {
    vous: [
      opening('Bonjour, je suis Karen, la responsable du recrutement. Pouvez-vous vous présenter en quelques mots ?', 'Hello, I’m Karen, the hiring manager. Can you introduce yourself in a few words?', 'Bonjour, merci de me recevoir. Je m’appelle… et je travaille dans…', 'Hello, thank you for having me. My name is… and I work in…'),
      opening('Bonjour et bienvenue. Qu’est-ce qui vous a donné envie de postuler chez nous ?', 'Hello and welcome. What made you want to apply here?', 'Ce poste m’intéresse parce que…', 'This position interests me because…'),
    ],
    tu: [
      opening('Salut, moi c’est Karen, je m’occupe du recrutement. Tu peux te présenter en quelques mots ?', 'Hi, I’m Karen, I do the hiring. Can you introduce yourself in a few words?', 'Salut Karen, merci de me recevoir. Je m’appelle…', 'Hi Karen, thanks for having me. My name is…'),
    ],
  },
  business_meeting: {
    vous: [
      opening('Merci à tous d’être là. Commençons par un tour de table : où en êtes-vous ?', 'Thank you all for being here. Let’s go around the table: where do you stand?', 'De mon côté, la priorité cette semaine, c’est…', 'On my side, the priority this week is…'),
      opening('Bonjour. Nous avons deux décisions à prendre aujourd’hui. Voulez-vous commencer ?', 'Hello. We have two decisions to make today. Would you like to start?', 'Oui, volontiers. Je propose de commencer par…', 'Yes, gladly. I suggest starting with…'),
    ],
    tu: [
      opening('Merci d’être là. On fait un tour rapide : tu en es où ?', 'Thanks for being here. A quick round: where do you stand?', 'De mon côté, la priorité cette semaine, c’est…', 'On my side, the priority this week is…'),
    ],
  },
  networking: {
    vous: [
      opening('Bonjour, enchantée ! Qu’est-ce qui vous amène à cette soirée ?', 'Hello, nice to meet you! What brings you to this event?', 'Bonjour ! Je m’appelle… et je travaille dans…', 'Hello! My name is… and I work in…'),
      opening('Bonjour, je crois que nous ne nous connaissons pas. Vous travaillez dans quel domaine ?', 'Hello, I don’t think we know each other. What field do you work in?', 'Je travaille dans… Et vous ?', 'I work in… And you?'),
    ],
    tu: [
      opening('Salut ! C’est la première fois que tu viens ici ?', 'Hi! Is it your first time here?', 'Oui, c’est la première fois. Et toi ?', 'Yes, it’s my first time. And you?'),
    ],
  },
  small_talk: {
    tu: [
      opening('Salut ! Comment se passe ta journée ?', 'Hi! How is your day going?', 'Ça va bien, merci ! Et toi ?', 'It’s going well, thanks! And you?'),
      opening('Coucou ! Tu as prévu quelque chose ce week-end ?', 'Hey! Do you have plans for the weekend?', 'Oui, je vais… Et toi ?', 'Yes, I’m going to… And you?'),
    ],
    vous: [
      opening('Bonjour ! Comment allez-vous aujourd’hui ?', 'Hello! How are you today?', 'Très bien, merci. Et vous ?', 'Very well, thank you. And you?'),
    ],
  },
  airport: {
    vous: [
      opening('Bonjour, comment puis-je vous aider ?', 'Hello, how can I help you?', 'Bonjour, j’ai une réservation au nom de… Pouvez-vous m’aider ?', 'Hello, I have a reservation under the name… Can you help me?'),
      opening('Bonjour, votre passeport, s’il vous plaît. Vous partez pour quelle destination ?', 'Hello, your passport, please. Where are you flying to?', 'Voici mon passeport. Je vais à…', 'Here is my passport. I’m going to…'),
    ],
    tu: [
      opening('Salut ! Tu cherches ta porte d’embarquement ?', 'Hi! Are you looking for your gate?', 'Oui, tu sais où est la porte… ?', 'Yes, do you know where gate… is?'),
    ],
  },
  restaurant: {
    vous: [
      opening('Bonsoir ! Vous avez choisi, ou vous voulez encore quelques minutes ?', 'Good evening! Have you decided, or would you like a few more minutes?', 'Je crois que nous avons choisi. Je voudrais…', 'I think we’ve decided. I would like…'),
      opening('Bonjour et bienvenue. Vous avez réservé ?', 'Hello and welcome. Do you have a reservation?', 'Oui, une table pour deux au nom de…', 'Yes, a table for two under the name…'),
    ],
    tu: [
      opening('Alors, tu as choisi ? Moi, j’hésite encore.', 'So, have you decided? I’m still not sure.', 'Je vais prendre… Et toi ?', 'I’m going to have… And you?'),
    ],
  },
  customer_support: {
    vous: [
      opening('Bonjour, merci de votre appel. Pouvez-vous m’expliquer le problème ?', 'Hello, thank you for your call. Can you explain the problem to me?', 'Bonjour, j’appelle parce que…', 'Hello, I’m calling because…'),
      opening('Service client, bonjour. Que puis-je faire pour vous ?', 'Customer service, hello. What can I do for you?', 'Bonjour, j’ai un problème avec ma commande…', 'Hello, I have a problem with my order…'),
    ],
    tu: [
      opening('Salut ! Dis-moi, qu’est-ce qui ne marche pas ?', 'Hi! Tell me, what isn’t working?', 'Salut ! En fait, j’ai un problème avec…', 'Hi! Actually, I have a problem with…'),
    ],
  },
  travel: {
    vous: [
      opening('Bonjour, vous cherchez quelque chose ?', 'Hello, are you looking for something?', 'Oui, pouvez-vous me dire comment aller à… ?', 'Yes, can you tell me how to get to…?'),
      opening('Bonjour et bienvenue à l’hôtel. Vous avez une réservation ?', 'Hello and welcome to the hotel. Do you have a reservation?', 'Oui, j’ai réservé une chambre au nom de…', 'Yes, I booked a room under the name…'),
    ],
    tu: [
      opening('Salut ! Tu as l’air de chercher quelque chose. Je peux t’aider ?', 'Hi! You look like you’re looking for something. Can I help you?', 'Oui, merci ! Tu sais comment aller à… ?', 'Yes, thanks! Do you know how to get to…?'),
    ],
  },
  dating: {
    tu: [
      opening('Salut ! Ça me fait plaisir de te rencontrer enfin. Tu passes une bonne soirée ?', 'Hi! I’m glad to finally meet you. Are you having a good evening?', 'Salut ! Moi aussi. Oui, et toi ?', 'Hi! Me too. Yes, and you?'),
      opening('Coucou, tu as trouvé facilement ?', 'Hey, did you find it easily?', 'Oui, sans problème. C’est joli ici !', 'Yes, no problem. It’s lovely here!'),
    ],
    vous: [
      opening('Bonsoir ! Je suis heureuse de vous rencontrer enfin. Vous passez une bonne soirée ?', 'Good evening! I’m happy to finally meet you. Are you having a good evening?', 'Bonsoir ! Moi aussi. Oui, et vous ?', 'Good evening! Me too. Yes, and you?'),
    ],
  },
  difficult_conversation: {
    tu: [
      opening('Tu voulais me parler. Qu’est-ce qui se passe ?', 'You wanted to talk to me. What’s going on?', 'Merci de prendre le temps. Je voudrais te parler de…', 'Thanks for taking the time. I’d like to talk to you about…'),
      opening('Assieds-toi. Tu avais l’air préoccupé au téléphone.', 'Have a seat. You sounded worried on the phone.', 'Oui, il y a quelque chose qui me gêne…', 'Yes, there’s something bothering me…'),
    ],
    vous: [
      opening('Vous vouliez me parler. Que se passe-t-il ?', 'You wanted to talk to me. What is the matter?', 'Merci de prendre le temps. Je voudrais vous parler de…', 'Thank you for taking the time. I would like to talk to you about…'),
    ],
  },
  custom: {
    tu: [opening('On commence quand tu veux. Que dirais-tu en premier ?', 'We’ll start whenever you like. What would you say first?', 'Bonjour, je voulais te parler de…', 'Hello, I wanted to talk to you about…')],
    vous: [opening('Nous commençons quand vous voulez. Que diriez-vous en premier ?', 'We’ll start whenever you like. What would you say first?', 'Bonjour, je voulais vous parler de…', 'Hello, I wanted to talk to you about…')],
  },
};

/** Modern Standard Arabic, worded so that it fits a man or a woman without vowel marks. */
export const ARABIC_OPENINGS: Record<ScenarioId, Opening[]> = {
  job_interview: [
    opening('مرحبًا، أنا كارين، مديرة التوظيف. هل يمكنك أن تعرّف بنفسك بإيجاز؟', 'Hello, I’m Karen, the hiring manager. Can you introduce yourself in a few words?', 'شكرًا على هذه الفرصة. اسمي… وأعمل في…', 'Thank you for this opportunity. My name is… and I work in…', 'marhaban, ana Karin, mudirat at-tawzif. hal yumkinuka an tu‘arrifa bi-nafsika bi-ijaz?'),
    opening('أهلًا وسهلًا. ما الذي جذبك إلى هذه الوظيفة؟', 'Welcome. What drew you to this job?', 'تهمّني هذه الوظيفة لأن…', 'This job interests me because…', 'ahlan wa sahlan. ma alladhi jadhabaka ila hadhihi al-wazifa?'),
  ],
  business_meeting: [
    opening('شكرًا لحضوركم جميعًا. لنبدأ بآخر المستجدات. ما الجديد لديكم؟', 'Thank you all for coming. Let’s start with the latest updates. What’s new on your side?', 'من جهتي، الأولوية هذا الأسبوع هي…', 'On my side, the priority this week is…', 'shukran li-hudurikum jami‘an. li-nabda’ bi-akhir al-mustajaddat. ma al-jadid ladaykum?'),
    opening('صباح الخير. أمامنا قراران اليوم. بأيّهما نبدأ؟', 'Good morning. We have two decisions today. Which one do we start with?', 'أقترح أن نبدأ بـ…', 'I suggest that we start with…', 'sabah al-khayr. amamana qararan al-yawm. bi-ayyihima nabda’?'),
  ],
  networking: [
    opening('مرحبًا، تشرّفنا! ما الذي أتى بك إلى هذا اللقاء؟', 'Hello, pleased to meet you! What brings you to this event?', 'مرحبًا! اسمي… وأعمل في…', 'Hello! My name is… and I work in…', 'marhaban, tasharrafna! ma alladhi ata bika ila hadha al-liqa’?'),
    opening('مساء الخير. ما مجال عملك؟', 'Good evening. What field do you work in?', 'أعمل في مجال… وأنت؟', 'I work in the field of… And you?', 'masa’ al-khayr. ma majal ‘amalik?'),
  ],
  small_talk: [
    opening('مرحبًا! كيف كان يومك؟', 'Hello! How was your day?', 'كان يومي جيدًا، شكرًا. وأنت؟', 'My day was good, thanks. And you?', 'marhaban! kayfa kana yawmuk?'),
    opening('أهلًا! ما خططك لعطلة نهاية الأسبوع؟', 'Hi! What are your plans for the weekend?', 'أنوي أن… وأنت؟', 'I’m planning to… And you?', 'ahlan! ma khitatuk li-‘utlat nihayat al-usbu‘?'),
  ],
  airport: [
    opening('مرحبًا، كيف يمكنني مساعدتك؟', 'Hello, how can I help you?', 'مرحبًا، لديّ حجز باسم… هل يمكنك مساعدتي؟', 'Hello, I have a reservation under the name… Can you help me?', 'marhaban, kayfa yumkinuni musa‘adatuk?'),
    opening('صباح الخير. جواز السفر من فضلك. إلى أين الرحلة اليوم؟', 'Good morning. Your passport, please. Where is the trip to today?', 'تفضّل. رحلتي إلى…', 'Here you are. My flight is to…', 'sabah al-khayr. jawaz as-safar min fadlik. ila ayna ar-rihla al-yawm?'),
  ],
  restaurant: [
    opening('مساء الخير! هل اخترتم ما تريدون؟', 'Good evening! Have you chosen what you would like?', 'نعم، أريد… من فضلك', 'Yes, I would like… please', 'masa’ al-khayr! hal ikhtartum ma turidun?'),
    opening('أهلًا وسهلًا بكم. هل لديكم حجز؟', 'Welcome. Do you have a reservation?', 'نعم، طاولة لشخصين باسم…', 'Yes, a table for two under the name…', 'ahlan wa sahlan bikum. hal ladaykum hajz?'),
  ],
  customer_support: [
    opening('شكرًا لاتصالك. ما المشكلة التي تواجهك؟', 'Thank you for calling. What problem are you having?', 'مرحبًا، أتصل لأن…', 'Hello, I’m calling because…', 'shukran li-ttisalik. ma al-mushkila allati tuwajihuk?'),
    opening('خدمة العملاء، مرحبًا. بمَ يمكنني أن أخدمك؟', 'Customer service, hello. How can I be of service?', 'لديّ مشكلة في طلبي…', 'I have a problem with my order…', 'khidmat al-‘umala’, marhaban. bima yumkinuni an akhdimak?'),
  ],
  travel: [
    opening('مرحبًا، هل يمكنني مساعدتك في العثور على شيء؟', 'Hello, can I help you find something?', 'نعم، كيف أصل إلى…؟', 'Yes, how do I get to…?', 'marhaban, hal yumkinuni musa‘adatuk fi al-‘uthur ‘ala shay’?'),
    opening('أهلًا بك في الفندق. هل لديك حجز؟', 'Welcome to the hotel. Do you have a reservation?', 'نعم، حجزت غرفة باسم…', 'Yes, I booked a room under the name…', 'ahlan bika fi al-funduq. hal ladayka hajz?'),
  ],
  dating: [
    opening('مرحبًا! يسعدني أن نلتقي أخيرًا. كيف كان يومك؟', 'Hello! I’m glad we finally meet. How was your day?', 'وأنا أيضًا! كان يومًا جميلًا. وأنت؟', 'Me too! It was a lovely day. And you?', 'marhaban! yus‘iduni an naltaqiya akhiran. kayfa kana yawmuk?'),
    opening('أهلًا! هل كان الوصول إلى هنا سهلًا؟', 'Hi! Was it easy to get here?', 'نعم، كان سهلًا. المكان جميل!', 'Yes, it was easy. It’s a lovely place!', 'ahlan! hal kana al-wusul ila huna sahlan?'),
  ],
  difficult_conversation: [
    opening('طلبت أن نتحدّث. ما الأمر؟', 'You asked to talk. What is the matter?', 'شكرًا على وقتك. أودّ أن نتحدّث عن…', 'Thank you for your time. I would like us to talk about…', 'talabta an natahaddath. ma al-amr?'),
    opening('تفضّل، أنا أسمعك.', 'Go ahead, I’m listening.', 'هناك أمر يزعجني…', 'There is something bothering me…', 'tafaddal, ana asma‘uk.'),
  ],
  custom: [
    opening('نبدأ متى شئت. ما أوّل شيء ستقوله؟', 'We’ll start whenever you like. What is the first thing you will say?', 'مرحبًا، أودّ أن أتحدّث معك عن…', 'Hello, I would like to talk to you about…', 'nabda’ mata shi’t. ma awwal shay’ sataquluh?'),
  ],
};
