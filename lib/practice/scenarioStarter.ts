import type { DialectId } from '@/constants/languages';
import type { LaunchLanguage, ScenarioId } from '@/constants/scenarios';

export type ScenarioStarter = {
  starterTitle: string;
  starterPrompt: string;
  firstAssistantMessage: string;
  suggestedUserReply?: string;
  /** English help, for every path except Business English. */
  openerEnglish?: string;
  openerPinyin?: string;
  promptEnglish?: string;
  suggestedEnglish?: string;
};

/** Base starters keyed by scenario (English / path-agnostic defaults). */
const SCENARIO_STARTERS: Record<ScenarioId, ScenarioStarter> = {
  job_interview: {
    starterTitle: 'Start your interview',
    starterPrompt: "Introduce yourself and explain why you're interested in the role.",
    firstAssistantMessage:
      "Hi, I'm Karen, the hiring manager. Thanks for coming in today. Can you start by telling me a little about yourself?",
    suggestedUserReply:
      "Thank you for having me. I'm excited about this role because it aligns with my experience in…",
  },
  networking: {
    starterTitle: 'Start the conversation',
    starterPrompt: 'Say hello and introduce what you do.',
    firstAssistantMessage: 'Hi, great to meet you. What brings you to this event?',
    suggestedUserReply: "Hi! I'm [name]. I work in [field]. What about you?",
  },
  small_talk: {
    starterTitle: 'Break the ice',
    starterPrompt: 'Start with a simple friendly comment or question.',
    firstAssistantMessage: "Hey, how's your day going so far?",
    suggestedUserReply: 'Pretty good, thanks! How about yours?',
  },
  business_meeting: {
    starterTitle: 'Join the meeting',
    starterPrompt: 'Share your view or ask a clarifying question.',
    firstAssistantMessage: "Thanks everyone for joining. Let's start with a quick round of updates.",
    suggestedUserReply: 'From my side, the main priority this week is…',
  },
  customer_support: {
    starterTitle: 'Open the call',
    starterPrompt: 'Greet the client and confirm the purpose of the call.',
    firstAssistantMessage:
      "Thanks for joining. Can you give me a quick overview of what you'd like to discuss today?",
    suggestedUserReply: "Thanks for your time. I'm calling about…",
  },
  airport: {
    starterTitle: 'At the airport',
    starterPrompt: 'Ask for help or confirm your travel details.',
    firstAssistantMessage: 'Hello — how can I help you today?',
    suggestedUserReply: 'Hi, I have a reservation under [name]. Could you help me check in?',
  },
  restaurant: {
    starterTitle: 'At the restaurant',
    starterPrompt: 'Greet the server and place your order politely.',
    firstAssistantMessage: 'Good evening! Are you ready to order, or would you like a few more minutes?',
    suggestedUserReply: "I think we're ready. Could I get…",
  },
  travel: {
    starterTitle: 'On the road',
    starterPrompt: 'Ask for directions or confirm your booking.',
    firstAssistantMessage: 'Hi there — do you need help finding something?',
    suggestedUserReply: 'Yes, could you tell me how to get to…',
  },
  dating: {
    starterTitle: 'Start the chat',
    starterPrompt: 'Open with something warm and genuine.',
    firstAssistantMessage: "Hey! Nice to finally meet in person. How's your evening going?",
    suggestedUserReply: "Great to meet you too! It's been a long day, but I'm glad we could meet up.",
  },
  difficult_conversation: {
    starterTitle: 'Start the conversation',
    starterPrompt: 'Say what you want to talk about, calmly and without blame.',
    firstAssistantMessage: 'Hey, you said you wanted to talk. What’s going on?',
    suggestedUserReply: 'Thanks for making time. I’d like to talk about…',
  },
  custom: {
    starterTitle: 'Start your practice',
    starterPrompt: 'Say what you would say first in your situation.',
    firstAssistantMessage: 'I’m ready when you are. How would you start?',
    suggestedUserReply: 'Hi, I wanted to talk to you about…',
  },
};

/** Language-path overrides merged on top of scenario base + defaults. */
const STARTER_OVERRIDES: Partial<Record<`${ScenarioId}:${LaunchLanguage}`, Partial<ScenarioStarter>>> = {
  'small_talk:spanish': {
    starterTitle: 'Start in Spanish',
    starterPrompt: 'Say hello and ask how the other person is doing.',
    firstAssistantMessage: '¡Hola! ¿Cómo estás hoy?',
    suggestedUserReply: '¡Hola! Estoy bien, gracias. ¿Y tú?',
    openerEnglish: 'Hi! How are you today?',
    suggestedEnglish: 'Hi! I’m well, thanks. And you?',
  },
  'small_talk:mandarin': {
    starterTitle: 'Start in Mandarin',
    starterPrompt: 'Say hello and introduce yourself.',
    firstAssistantMessage: '你好！你叫什么名字？',
    suggestedUserReply: '你好！我叫…',
    openerEnglish: 'Hello! What’s your name?',
    openerPinyin: 'Nǐ hǎo! Nǐ jiào shénme míngzi?',
    suggestedEnglish: 'Hello! My name is…',
  },
  'job_interview:spanish': {
    starterTitle: 'Empieza la entrevista',
    starterPrompt: 'Preséntate y explica por qué te interesa el puesto.',
    firstAssistantMessage:
      'Hola, soy Karen, la responsable de contratación. ¿Puedes contarme un poco sobre ti?',
    suggestedUserReply: 'Muchas gracias por la oportunidad. Me interesa este puesto porque…',
    openerEnglish: 'Hi, I’m Karen, the hiring manager. Can you tell me a little about yourself?',
    suggestedEnglish: 'Thank you very much for the opportunity. I’m interested in this position because…',
  },
  'job_interview:mandarin': {
    starterTitle: '开始面试',
    starterPrompt: '介绍自己并说明为什么对这个职位感兴趣。',
    firstAssistantMessage: '你好，我是Karen，招聘经理。请先简单介绍一下你自己好吗？',
    suggestedUserReply: '谢谢您给我这个机会。我对这个职位很感兴趣，因为…',
    openerEnglish: 'Hello, I’m Karen, the hiring manager. Could you start by briefly introducing yourself?',
    openerPinyin: 'Nǐ hǎo, wǒ shì Karen, zhāopìn jīnglǐ. Qǐng xiān jiǎndān jièshào yíxià nǐ zìjǐ hǎo ma?',
    suggestedEnglish: 'Thank you for giving me this opportunity. I’m very interested in this position because…',
  },
  'networking:spanish': {
    starterTitle: 'Empieza la conversación',
    starterPrompt: 'Saluda y presenta a qué te dedicas.',
    firstAssistantMessage: '¡Hola! Encantado/a. ¿Qué te trae a este evento?',
    suggestedUserReply: '¡Hola! Soy… Trabajo en…',
    openerEnglish: 'Hi! Nice to meet you. What brings you to this event?',
    suggestedEnglish: 'Hi! I’m… I work in…',
  },
  'networking:mandarin': {
    starterTitle: '开始交流',
    starterPrompt: '打招呼并介绍你的工作。',
    firstAssistantMessage: '你好！很高兴认识你。是什么把你带到这个活动来的？',
    suggestedUserReply: '你好！我是…我在…工作。',
    openerEnglish: 'Hello! Nice to meet you. What brings you to this event?',
    openerPinyin: 'Nǐ hǎo! Hěn gāoxìng rènshi nǐ. Shì shénme bǎ nǐ dàidào zhège huódòng lái de?',
    suggestedEnglish: 'Hello! I’m… I work at…',
  },
  'customer_support:spanish': {
    starterTitle: 'Abre la llamada',
    starterPrompt: 'Saluda al cliente y confirma el motivo de la llamada.',
    firstAssistantMessage: 'Gracias por unirte. ¿Puedes darme un resumen de lo que te gustaría tratar hoy?',
    suggestedUserReply: 'Gracias por su tiempo. Llamo porque…',
    openerEnglish: 'Thanks for joining. Can you give me a summary of what you’d like to discuss today?',
    suggestedEnglish: 'Thank you for your time. I’m calling because…',
  },
  'customer_support:mandarin': {
    starterTitle: '开始通话',
    starterPrompt: '问候客户并确认通话目的。',
    firstAssistantMessage: '感谢参加。能简单说一下今天想讨论的内容吗？',
    suggestedUserReply: '谢谢。我打电话是想了解…',
    openerEnglish: 'Thanks for joining. Could you briefly say what you’d like to discuss today?',
    openerPinyin: 'Gǎnxiè cānjiā. Néng jiǎndān shuō yíxià jīntiān xiǎng tǎolùn de nèiróng ma?',
    suggestedEnglish: 'Thank you. I’m calling to find out about…',
  },
  'business_meeting:spanish': {
    starterTitle: 'Únete a la reunión',
    starterPrompt: 'Comparte tu opinión o haz una pregunta para aclarar.',
    firstAssistantMessage: 'Gracias a todos por venir. Empecemos con una ronda rápida de novedades.',
    suggestedUserReply: 'Por mi parte, la prioridad principal de esta semana es…',
    openerEnglish: 'Thank you all for coming. Let’s start with a quick round of updates.',
    suggestedEnglish: 'On my side, the main priority this week is…',
  },
  'business_meeting:mandarin': {
    starterTitle: '加入会议',
    starterPrompt: '分享你的看法或提出一个澄清的问题。',
    firstAssistantMessage: '感谢大家参加。我们先简单地轮流汇报一下最新进展吧。',
    suggestedUserReply: '我这边本周的主要重点是… (wǒ zhè biān běn zhōu de zhǔyào zhòngdiǎn shì…)',
    openerEnglish: 'Thank you all for joining. Let’s start by briefly taking turns to share the latest updates.',
    openerPinyin: 'Gǎnxiè dàjiā cānjiā. Wǒmen xiān jiǎndān de lúnliú huìbào yíxià zuìxīn jìnzhǎn ba.',
    suggestedEnglish: 'On my side, the main focus this week is…',
  },
  'airport:spanish': {
    starterTitle: 'En el aeropuerto',
    starterPrompt: 'Pide ayuda o confirma los datos de tu viaje.',
    firstAssistantMessage: 'Hola, ¿en qué puedo ayudarle hoy?',
    suggestedUserReply: 'Hola, tengo una reserva a nombre de… ¿Podría ayudarme a facturar?',
    openerEnglish: 'Hello, how can I help you today?',
    suggestedEnglish: 'Hello, I have a reservation under the name… Could you help me check in?',
  },
  'airport:mandarin': {
    starterTitle: '在机场',
    starterPrompt: '寻求帮助或确认你的出行信息。',
    firstAssistantMessage: '您好，今天有什么可以帮您的吗？',
    suggestedUserReply: '您好，我有一个预订，名字是… 能帮我办理登机吗？(néng bāng wǒ bànlǐ dēngjī ma?)',
    openerEnglish: 'Hello, is there anything I can help you with today?',
    openerPinyin: 'Nín hǎo, jīntiān yǒu shénme kěyǐ bāng nín de ma?',
    suggestedEnglish: 'Hello, I have a reservation under the name… Can you help me check in?',
  },
  'restaurant:spanish': {
    starterTitle: 'En el restaurante',
    starterPrompt: 'Saluda al camarero y pide con amabilidad.',
    firstAssistantMessage: '¡Buenas noches! ¿Ya están listos para pedir o necesitan unos minutos más?',
    suggestedUserReply: 'Creo que estamos listos. ¿Me podría traer…?',
    openerEnglish: 'Good evening! Are you ready to order, or do you need a few more minutes?',
    suggestedEnglish: 'I think we’re ready. Could you bring me…?',
  },
  'restaurant:mandarin': {
    starterTitle: '在餐厅',
    starterPrompt: '问候服务员并礼貌地点餐。',
    firstAssistantMessage: '晚上好！你们准备好点菜了吗，还是需要再看几分钟？',
    suggestedUserReply: '我们准备好了。请给我… (qǐng gěi wǒ…)',
    openerEnglish: 'Good evening! Are you ready to order, or do you need a few more minutes to look?',
    openerPinyin: 'Wǎnshang hǎo! Nǐmen zhǔnbèi hǎo diǎncài le ma, háishi xūyào zài kàn jǐ fēnzhōng?',
    suggestedEnglish: 'We’re ready. Please give me…',
  },
  'travel:spanish': {
    starterTitle: 'En el viaje',
    starterPrompt: 'Pide indicaciones o confirma tu reserva.',
    firstAssistantMessage: 'Hola, ¿necesita ayuda para encontrar algo?',
    suggestedUserReply: 'Sí, ¿me podría decir cómo llegar a…?',
    openerEnglish: 'Hello, do you need help finding something?',
    suggestedEnglish: 'Yes, could you tell me how to get to…?',
  },
  'travel:mandarin': {
    starterTitle: '在旅途中',
    starterPrompt: '询问方向或确认你的预订。',
    firstAssistantMessage: '你好，需要帮忙找什么地方吗？',
    suggestedUserReply: '是的，请问怎么去…？(qǐng wèn zěnme qù…?)',
    openerEnglish: 'Hello, do you need help finding a place?',
    openerPinyin: 'Nǐ hǎo, xūyào bāngmáng zhǎo shénme dìfang ma?',
    suggestedEnglish: 'Yes, how do I get to…?',
  },
  'dating:spanish': {
    starterTitle: 'Conócete con alguien',
    starterPrompt: 'Empieza con un saludo amable y una pregunta sencilla.',
    firstAssistantMessage: '¡Hola! Qué bueno conocerte. ¿Cómo va tu día?',
    suggestedUserReply: '¡Hola! Igualmente, encantado/a. Mi día va muy bien, gracias. ¿Y el tuyo?',
    openerEnglish: 'Hi! It’s great to meet you. How’s your day going?',
    suggestedEnglish: 'Hi! Likewise, nice to meet you. My day is going very well, thanks. And yours?',
  },
  'dating:mandarin': {
    starterTitle: '认识新朋友',
    starterPrompt: '用友好的问候和一个简单的问题开场。',
    firstAssistantMessage: '你好！很高兴认识你。今天过得怎么样？',
    suggestedUserReply: '你好！我也很高兴认识你。我今天过得很好，谢谢。你呢？(nǐ ne?)',
    openerEnglish: 'Hello! Nice to meet you. How has your day been?',
    openerPinyin: 'Nǐ hǎo! Hěn gāoxìng rènshi nǐ. Jīntiān guò de zěnmeyàng?',
    suggestedEnglish: 'Hello! Nice to meet you too. I’ve had a good day, thanks. And you?',
  },
  'difficult_conversation:spanish': {
    firstAssistantMessage: 'Hola, me dijiste que querías hablar. ¿Qué pasa?',
    suggestedUserReply: 'Gracias por tu tiempo. Quiero hablar de…',
    openerEnglish: 'Hi, you told me you wanted to talk. What’s going on?',
    suggestedEnglish: 'Thanks for your time. I want to talk about…',
  },
  'difficult_conversation:mandarin': {
    firstAssistantMessage: '你好，你说想和我谈谈。怎么了？',
    suggestedUserReply: '谢谢你抽时间。我想谈谈…',
    openerEnglish: 'Hi, you said you wanted to talk with me. What’s the matter?',
    openerPinyin: 'Nǐ hǎo, nǐ shuō xiǎng hé wǒ tántan. Zěnme le?',
    suggestedEnglish: 'Thanks for making time. I’d like to talk about…',
  },
  'custom:spanish': {
    firstAssistantMessage: 'Estoy listo cuando quieras. ¿Cómo empezarías?',
    suggestedUserReply: 'Hola, quería hablar contigo sobre…',
    openerEnglish: 'I’m ready whenever you like. How would you start?',
    suggestedEnglish: 'Hi, I wanted to talk to you about…',
  },
  'custom:mandarin': {
    firstAssistantMessage: '你准备好了我们就开始。你会怎么开口？',
    suggestedUserReply: '你好，我想和你谈谈…',
    openerEnglish: 'We’ll start when you’re ready. How would you begin?',
    openerPinyin: 'Nǐ zhǔnbèi hǎo le wǒmen jiù kāishǐ. Nǐ huì zěnme kāikǒu?',
    suggestedEnglish: 'Hello, I’d like to talk with you about…',
  },
  'job_interview:french': {
    firstAssistantMessage: 'Bonjour, je suis Karen, la responsable du recrutement. Pouvez-vous vous présenter en quelques mots ?',
    suggestedUserReply: 'Merci de me recevoir. Ce poste m’intéresse parce que…',
    openerEnglish: 'Hello, I’m Karen, the hiring manager. Can you introduce yourself in a few words?',
    suggestedEnglish: 'Thank you for having me. This position interests me because…',
  },
  'business_meeting:french': {
    firstAssistantMessage: 'Merci à tous d’être là. Commençons par un tour de table rapide.',
    suggestedUserReply: 'De mon côté, la priorité cette semaine, c’est…',
    openerEnglish: 'Thank you all for being here. Let’s start with a quick round of updates.',
    suggestedEnglish: 'On my side, the priority this week is…',
  },
  'networking:french': {
    firstAssistantMessage: 'Bonjour, enchantée ! Qu’est-ce qui vous amène à cet événement ?',
    suggestedUserReply: 'Bonjour ! Je m’appelle… Je travaille dans…',
    openerEnglish: 'Hello, nice to meet you! What brings you to this event?',
    suggestedEnglish: 'Hello! My name is… I work in…',
  },
  'small_talk:french': {
    firstAssistantMessage: 'Salut ! Comment se passe ta journée ?',
    suggestedUserReply: 'Ça va bien, merci ! Et toi ?',
    openerEnglish: 'Hi! How is your day going?',
    suggestedEnglish: 'It’s going well, thanks! And you?',
  },
  'airport:french': {
    firstAssistantMessage: 'Bonjour, comment puis-je vous aider ?',
    suggestedUserReply: 'Bonjour, j’ai une réservation au nom de… Pouvez-vous m’aider ?',
    openerEnglish: 'Hello, how can I help you?',
    suggestedEnglish: 'Hello, I have a reservation under the name… Can you help me?',
  },
  'restaurant:french': {
    firstAssistantMessage: 'Bonsoir ! Vous avez choisi, ou vous voulez encore quelques minutes ?',
    suggestedUserReply: 'Je crois que nous avons choisi. Je voudrais…',
    openerEnglish: 'Good evening! Have you decided, or would you like a few more minutes?',
    suggestedEnglish: 'I think we’ve decided. I would like…',
  },
  'customer_support:french': {
    firstAssistantMessage: 'Merci de votre appel. Pouvez-vous m’expliquer le problème ?',
    suggestedUserReply: 'Bonjour, j’appelle parce que…',
    openerEnglish: 'Thank you for your call. Can you explain the problem to me?',
    suggestedEnglish: 'Hello, I’m calling because…',
  },
  'travel:french': {
    firstAssistantMessage: 'Bonjour, vous cherchez quelque chose ?',
    suggestedUserReply: 'Oui, pouvez-vous me dire comment aller à… ?',
    openerEnglish: 'Hello, are you looking for something?',
    suggestedEnglish: 'Yes, can you tell me how to get to…?',
  },
  'dating:french': {
    firstAssistantMessage: 'Salut ! Ça me fait plaisir de te rencontrer enfin. Tu passes une bonne soirée ?',
    suggestedUserReply: 'Salut ! Moi aussi. Oui, et toi ?',
    openerEnglish: 'Hi! I’m glad to finally meet you. Are you having a good evening?',
    suggestedEnglish: 'Hi! Me too. Yes, and you?',
  },
  'difficult_conversation:french': {
    firstAssistantMessage: 'Tu voulais me parler. Qu’est-ce qui se passe ?',
    suggestedUserReply: 'Merci de prendre le temps. Je voudrais parler de…',
    openerEnglish: 'You wanted to talk to me. What’s going on?',
    suggestedEnglish: 'Thanks for taking the time. I’d like to talk about…',
  },
  'custom:french': {
    firstAssistantMessage: 'On commence quand tu veux. Que dirais-tu en premier ?',
    suggestedUserReply: 'Bonjour, je voulais te parler de…',
    openerEnglish: 'We’ll start whenever you like. What would you say first?',
    suggestedEnglish: 'Hello, I wanted to talk to you about…',
  },
  'job_interview:arabic': {
    firstAssistantMessage: 'مرحبا، أنا كارين، مديرة التوظيف. هل يمكنك أن تعرّف بنفسك؟',
    suggestedUserReply: 'شكرا لكم على هذه الفرصة. أنا مهتم بهذه الوظيفة لأن…',
    openerEnglish: 'Hello, I’m Karen, the hiring manager. Can you introduce yourself?',
    suggestedEnglish: 'Thank you for this opportunity. I’m interested in this job because…',
  },
  'business_meeting:arabic': {
    firstAssistantMessage: 'شكرا لحضوركم جميعا. لنبدأ بآخر المستجدات.',
    suggestedUserReply: 'من جهتي، الأولوية هذا الأسبوع هي…',
    openerEnglish: 'Thank you all for coming. Let’s start with the latest updates.',
    suggestedEnglish: 'On my side, the priority this week is…',
  },
  'networking:arabic': {
    firstAssistantMessage: 'مرحبا، تشرفنا! ما الذي أتى بك إلى هذا اللقاء؟',
    suggestedUserReply: 'مرحبا! اسمي… أعمل في…',
    openerEnglish: 'Hello, pleased to meet you! What brings you to this event?',
    suggestedEnglish: 'Hello! My name is… I work in…',
  },
  'small_talk:arabic': {
    firstAssistantMessage: 'مرحبا! كيف كان يومك؟',
    suggestedUserReply: 'مرحبا! كان يومي جيدا، شكرا. وأنت؟',
    openerEnglish: 'Hello! How was your day?',
    suggestedEnglish: 'Hello! My day was good, thanks. And yours?',
  },
  'airport:arabic': {
    firstAssistantMessage: 'مرحبا، كيف يمكنني مساعدتك؟',
    suggestedUserReply: 'مرحبا، لدي حجز باسم… هل يمكنك مساعدتي؟',
    openerEnglish: 'Hello, how can I help you?',
    suggestedEnglish: 'Hello, I have a reservation under the name… Can you help me?',
  },
  'restaurant:arabic': {
    firstAssistantMessage: 'مساء الخير! هل أنتم مستعدون للطلب؟',
    suggestedUserReply: 'نعم، أريد… من فضلك',
    openerEnglish: 'Good evening! Are you ready to order?',
    suggestedEnglish: 'Yes, I would like… please',
  },
  'customer_support:arabic': {
    firstAssistantMessage: 'شكرا لاتصالك. ما المشكلة التي تواجهها؟',
    suggestedUserReply: 'مرحبا، أتصل لأن…',
    openerEnglish: 'Thank you for calling. What problem are you having?',
    suggestedEnglish: 'Hello, I’m calling because…',
  },
  'travel:arabic': {
    firstAssistantMessage: 'مرحبا، هل تحتاج إلى مساعدة؟',
    suggestedUserReply: 'نعم، كيف أصل إلى…؟',
    openerEnglish: 'Hello, do you need help?',
    suggestedEnglish: 'Yes, how do I get to…?',
  },
  'dating:arabic': {
    firstAssistantMessage: 'مرحبا! سعيد بلقائك. كيف حالك اليوم؟',
    suggestedUserReply: 'مرحبا! أنا بخير، شكرا. وأنت؟',
    openerEnglish: 'Hello! Happy to meet you. How are you today?',
    suggestedEnglish: 'Hello! I’m fine, thanks. And you?',
  },
  'difficult_conversation:arabic': {
    firstAssistantMessage: 'مرحبا، قلت إنك تريد أن نتحدث. ما الأمر؟',
    suggestedUserReply: 'شكرا على وقتك. أريد أن أتحدث عن…',
    openerEnglish: 'Hello, you said you wanted us to talk. What is the matter?',
    suggestedEnglish: 'Thank you for your time. I want to talk about…',
  },
  'custom:arabic': {
    firstAssistantMessage: 'لنبدأ عندما تكون مستعدا. كيف تبدأ الحديث؟',
    suggestedUserReply: 'مرحبا، أريد أن أتحدث معك عن…',
    openerEnglish: 'Let’s start when you’re ready. How would you begin?',
    suggestedEnglish: 'Hello, I want to talk with you about…',
  },
};

/**
 * Arabic openings above are Modern Standard Arabic. The other dialects each get one greeting of their
 * own, so a practice never opens in a different dialect than the one on its label.
 */
const DIALECT_OPENINGS: Partial<Record<DialectId, Partial<ScenarioStarter>>> = {
  egyptian: {
    firstAssistantMessage: 'أهلا! إزيك النهارده؟',
    suggestedUserReply: 'الحمد لله، كويس. وإنت؟',
    openerEnglish: 'Hi! How are you today?',
    suggestedEnglish: 'Thank God, good. And you?',
  },
  levantine: {
    firstAssistantMessage: 'أهلا! كيفك اليوم؟',
    suggestedUserReply: 'الحمد لله، منيح. وإنت؟',
    openerEnglish: 'Hi! How are you today?',
    suggestedEnglish: 'Thank God, good. And you?',
  },
  gulf: {
    firstAssistantMessage: 'هلا! شلونك اليوم؟',
    suggestedUserReply: 'الحمد لله، زين. وإنت؟',
    openerEnglish: 'Hi! How are you today?',
    suggestedEnglish: 'Thank God, good. And you?',
  },
  moroccan: {
    firstAssistantMessage: 'السلام! لاباس عليك؟',
    suggestedUserReply: 'لاباس، الحمد لله. ونتا؟',
    openerEnglish: 'Hello! Are you well?',
    suggestedEnglish: 'I’m well, thank God. And you?',
  },
};

/** Other ways to open in English, so the same scenario doesn't always start with the same line. */
const OTHER_OPENINGS: Partial<Record<ScenarioId, string[]>> = {
  job_interview: [
    'Hello, I’m Karen, the hiring manager. What made you apply for this role?',
    'Hi, I’m Karen, the hiring manager. Let’s begin with your current work. What do you do?',
  ],
  business_meeting: ['Good morning. We have two decisions to make today. Would you like to begin?'],
  networking: ['Hi, I don’t think we’ve met. What do you do?'],
  small_talk: ['Hi! Do you have any plans for the weekend?', 'Hey, it’s good to see you. What have you been up to?'],
  customer_support: ['Hello, thanks for calling. What can I help you with?'],
  airport: ['Good morning. May I see your passport? Where are you flying today?'],
  restaurant: ['Welcome! Do you have a reservation?'],
  travel: ['Hello, welcome to the hotel. Are you checking in?'],
  dating: ['Hi, you found the place! Did you get here okay?'],
};

type StarterOptions = {
  /** Only for languages with dialects. */
  dialect?: DialectId;
  /** How often this scenario was opened before, to pick a different first line. */
  visit?: number;
};

export function getScenarioStarter(
  scenarioId: ScenarioId,
  language: LaunchLanguage,
  { dialect, visit = 0 }: StarterOptions = {},
): ScenarioStarter {
  const base = SCENARIO_STARTERS[scenarioId];
  const starter = {
    ...base,
    ...STARTER_OVERRIDES[`${scenarioId}:${language}`],
    ...(dialect ? DIALECT_OPENINGS[dialect] : undefined),
  };
  // The English instruction says the same thing, so it doubles as the help for a translated one.
  if (starter.openerEnglish) {
    return starter.starterPrompt === base.starterPrompt ? starter : { ...starter, promptEnglish: base.starterPrompt };
  }
  const openings = [base.firstAssistantMessage, ...(OTHER_OPENINGS[scenarioId] ?? [])];
  return { ...starter, firstAssistantMessage: openings[visit % openings.length]! };
}
