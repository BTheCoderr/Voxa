import type { LessonNode } from '../lib/lessons/types';

/**
 * French (France) and Modern Standard Arabic lessons. Every level has its own grammar, phrases and scenes.
 * The words come from the French and Arabic lesson text in `lib/i18n/lessons.ts` when someone wants them explained
 * in French or Arabic. Not yet checked by a fluent teacher.
 */

export const FRENCH_BEGINNER: LessonNode[] = [
  {
    id: 'fr_greetings',
    title: 'Greetings',
    subtitle: 'Say hello the way people really do',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: '“Bonjour” works with everyone until evening, then “Bonsoir”. “Salut” is only for people you know.' },
      { id: '2', text: '“Comment allez-vous ?” is formal. “Ça va ?” is casual. Match the form the other person uses.' },
      { id: '3', text: 'Say “Bonjour” before anything else in a shop or an office. Starting with your question can seem rude.' },
    ],
    phrases: [
      { text: 'Bonjour ! Comment allez-vous ?', means: 'Hello! How are you? (formal)' },
      { text: 'Salut, ça va ?', means: 'Hi, how’s it going? (casual)' },
      { text: 'Ça va bien, merci. Et vous ?', means: 'I’m well, thank you. And you? (formal)' },
      { text: 'Au revoir, bonne journée !', means: 'Goodbye, have a good day!' },
    ],
  },
  {
    id: 'fr_introductions',
    title: 'Introductions',
    subtitle: 'Say who you are and what you do',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '“Je m’appelle…” means “My name is…”. After it, say “Enchanté” if you are a man or “Enchantée” if you are a woman. They sound the same.' },
      { id: '2', text: 'Jobs need no article: “Je suis infirmière” (I’m a nurse), not “Je suis une infirmière”.' },
      { id: '3', text: 'Many jobs change with the person: “vendeur” or “vendeuse”, “étudiant” or “étudiante”.' },
    ],
    phrases: [
      { text: 'Je m’appelle Sofia et j’habite à Lyon.', means: 'My name is Sofia and I live in Lyon.' },
      { text: 'Je travaille dans un hôtel.', means: 'I work in a hotel.' },
      { text: 'Et vous, que faites-vous dans la vie ?', means: 'And you, what do you do for a living?' },
      { text: 'Enchanté de faire votre connaissance.', means: 'Pleased to meet you.' },
    ],
  },
  {
    id: 'fr_ordering_coffee',
    title: 'At the Café',
    subtitle: 'Order politely',
    order: 3,
    scenarioId: 'restaurant',
    lecture: [
      { id: '1', text: 'Say “Bonjour” first, then “Je voudrais…”. “Je veux” (I want) sounds blunt with a stranger.' },
      { id: '2', text: '“S’il vous plaît” goes with “vous”. With a friend it becomes “s’il te plaît”.' },
      { id: '3', text: '“Un café” is a small espresso. Ask for “un café allongé” if you want a longer one.' },
    ],
    phrases: [
      { text: 'Bonjour, je voudrais un café, s’il vous plaît.', means: 'Hello, I would like a coffee, please.' },
      { text: 'Je vais prendre un croissant aussi.', means: 'I’ll have a croissant too.' },
      { text: 'C’est pour emporter.', means: 'It’s to take away.' },
      { text: 'L’addition, s’il vous plaît.', means: 'The bill, please.' },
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
      { id: '2', text: 'When you aren’t sure, start with “vous”. Let the other person suggest “tu”.' },
      { id: '3', text: 'Everything around it changes too: “ton”, “ta” and “tes” become “votre” and “vos”.' },
    ],
    phrases: [
      { text: 'Tu peux m’aider ?', means: 'Can you help me? (casual)' },
      { text: 'Pouvez-vous m’aider ?', means: 'Can you help me? (formal)' },
      { text: 'On peut se tutoyer ?', means: 'Can we use “tu” with each other?' },
      { text: 'Avec plaisir, tu peux me dire « tu ».', means: 'Of course, you can call me “tu”.' },
    ],
  },
  {
    id: 'fr_travel_basics',
    title: 'Travel Basics',
    subtitle: 'Ask for help on the way',
    order: 5,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: 'Start with “Excusez-moi” or “Pardon” before you ask a stranger something.' },
      { id: '2', text: '“À droite” is to the right and “tout droit” is straight on. The final t of “droit” is silent, so listen for “-te”.' },
      { id: '3', text: 'If it’s too fast, ask for a repeat. People will slow down when you use “plus lentement”.' },
    ],
    phrases: [
      { text: 'Excusez-moi, où est la gare ?', means: 'Excuse me, where is the station?' },
      { text: 'J’ai une réservation au nom de Martin.', means: 'I have a reservation under the name Martin.' },
      { text: 'C’est loin d’ici ?', means: 'Is it far from here?' },
      { text: 'Pouvez-vous répéter plus lentement, s’il vous plaît ?', means: 'Can you repeat that more slowly, please?' },
    ],
  },
];

export const FRENCH_INTERMEDIATE: LessonNode[] = [
  {
    id: 'fr_int_telling_a_story',
    title: 'Telling a Story',
    subtitle: 'What happened, and what it was like',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: 'Use the passé composé for what happened: “J’ai raté le train.” Use the imparfait for the scene: “Il pleuvait.”' },
      { id: '2', text: 'A few verbs of movement take “être”: “Je suis arrivé”, “Elle est partie”. The ending then agrees with the person.' },
      { id: '3', text: 'Link the steps with “d’abord”, “ensuite”, “du coup” and “finalement”. “Du coup” is for relaxed talk.' },
    ],
    phrases: [
      { text: 'J’attendais le bus quand il a commencé à pleuvoir.', means: 'I was waiting for the bus when it started to rain.' },
      { text: 'Je suis arrivé en retard, du coup j’ai raté le début.', means: 'I arrived late, so I missed the beginning.' },
      { text: 'Au début, je ne connaissais personne.', means: 'At first, I didn’t know anyone.' },
      { text: 'Finalement, tout s’est bien passé.', means: 'In the end, everything went well.' },
    ],
  },
  {
    id: 'fr_int_opinions',
    title: 'Giving Your Opinion',
    subtitle: 'Say what you think and why',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '“Je trouve que…” and “à mon avis” sound softer than “je pense que…” repeated again and again.' },
      { id: '2', text: 'After “je ne pense pas que”, French uses the subjunctive: “Je ne pense pas que ce soit possible.”' },
      { id: '3', text: 'Give your reason with “parce que” or “comme”. “Comme” goes first: “Comme il est tard, on y va.”' },
    ],
    phrases: [
      { text: 'À mon avis, c’est une bonne idée.', means: 'In my opinion, it’s a good idea.' },
      { text: 'Je trouve que c’est un peu cher pour ce que c’est.', means: 'I think it’s a bit expensive for what it is.' },
      { text: 'Je ne pense pas que ce soit une priorité.', means: 'I don’t think it’s a priority.' },
      { text: 'Ça dépend : qu’est-ce que vous en pensez ?', means: 'It depends. What do you think about it?' },
    ],
  },
  {
    id: 'fr_int_phone_calls',
    title: 'On the Phone',
    subtitle: 'Open, check and close a call',
    order: 3,
    scenarioId: 'customer_support',
    lecture: [
      { id: '1', text: 'People answer “Allô ?”. Say who you are with “Bonjour, c’est…” or, at work, “Bonjour, … à l’appareil”.' },
      { id: '2', text: 'To say why you call, use “J’appelle au sujet de…” or “Je vous appelle pour…”.' },
      { id: '3', text: 'French phone numbers are said in pairs: 06 12 34 is “zéro six, douze, trente-quatre”.' },
    ],
    phrases: [
      { text: 'Bonjour, je vous appelle au sujet de ma commande.', means: 'Hello, I’m calling about my order.' },
      { text: 'Je vous entends mal, pouvez-vous parler plus fort ?', means: 'I can’t hear you well. Can you speak up?' },
      { text: 'Si j’ai bien compris, vous me rappelez demain.', means: 'If I understood correctly, you’ll call me back tomorrow.' },
      { text: 'Je vous laisse mon numéro.', means: 'I’ll leave you my number.' },
    ],
  },
  {
    id: 'fr_int_polite_requests',
    title: 'Polite Requests',
    subtitle: 'Soften what you ask with the conditional',
    order: 4,
    scenarioId: 'business_meeting',
    lecture: [
      { id: '1', text: 'The conditional makes a request softer: “pouvez-vous” becomes “pourriez-vous”.' },
      { id: '2', text: '“Est-ce que ça vous dérange si…” is followed by the present: “…si j’ouvre la fenêtre ?”' },
      { id: '3', text: '“Il faudrait” and “il vaudrait mieux” suggest something without giving an order.' },
    ],
    phrases: [
      { text: 'Pourriez-vous m’envoyer le document avant midi ?', means: 'Could you send me the document before noon?' },
      { text: 'Est-ce que ça vous dérange si on décale la réunion ?', means: 'Do you mind if we move the meeting?' },
      { text: 'J’aurais besoin d’un peu plus de temps.', means: 'I would need a little more time.' },
      { text: 'Il vaudrait mieux en parler avec toute l’équipe.', means: 'It would be better to talk about it with the whole team.' },
    ],
  },
  {
    id: 'fr_int_solving_problems',
    title: 'Solving a Problem',
    subtitle: 'Explain what is wrong and ask for a fix',
    order: 5,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: '“Il y a un problème avec…” and “…ne marche pas” cover most situations.' },
      { id: '2', text: '“Il manque” means something is missing: “Il manque une serviette.” The verb stays with “il”.' },
      { id: '3', text: 'Ask for the fix as a question: “Serait-il possible de…” is firm and still polite.' },
    ],
    phrases: [
      { text: 'Excusez-moi, la climatisation ne marche pas.', means: 'Excuse me, the air conditioning isn’t working.' },
      { text: 'Il manque une valise.', means: 'A suitcase is missing.' },
      { text: 'Serait-il possible de changer de chambre ?', means: 'Would it be possible to change rooms?' },
      { text: 'Dans combien de temps pensez-vous que ce sera réglé ?', means: 'How soon do you think it will be fixed?' },
    ],
  },
];

export const FRENCH_ADVANCED: LessonNode[] = [
  {
    id: 'fr_adv_nuance',
    title: 'Adding Nuance',
    subtitle: 'Concede a point and keep your own',
    order: 1,
    scenarioId: 'difficult_conversation',
    lecture: [
      { id: '1', text: '“Certes…, mais…” accepts a point before limiting it. It is formal. In conversation, “c’est vrai que…, mais…” does the same.' },
      { id: '2', text: '“Bien que” takes the subjunctive: “bien que ce soit difficile”. “Même si” takes the indicative: “même si c’est difficile”.' },
      { id: '3', text: '“Quand même” adds “all the same” and usually comes after the verb: “C’est quand même mieux.”' },
    ],
    phrases: [
      { text: 'C’est vrai que le délai est court, mais c’est faisable.', means: 'It’s true that the deadline is short, but it’s doable.' },
      { text: 'Bien que je comprenne votre position, je ne la partage pas.', means: 'Although I understand your position, I don’t share it.' },
      { text: 'Je ne dis pas que c’est faux, je dis que c’est incomplet.', means: 'I’m not saying it’s wrong, I’m saying it’s incomplete.' },
      { text: 'Il n’en reste pas moins que le problème existe.', means: 'The fact remains that the problem exists.' },
    ],
  },
  {
    id: 'fr_adv_diplomatic_disagreement',
    title: 'Diplomatic Disagreement',
    subtitle: 'Object without closing the door',
    order: 2,
    scenarioId: 'business_meeting',
    lecture: [
      { id: '1', text: 'Start from what you share: “Je vous rejoins sur…”. Then turn with “en revanche”.' },
      { id: '2', text: '“Je me demande si…” turns an objection into a question. Colleagues can answer it without losing face.' },
      { id: '3', text: '“Sauf erreur de ma part” signals that you checked, and leaves room to be corrected.' },
    ],
    phrases: [
      { text: 'Je vous rejoins sur l’objectif, en revanche la méthode me pose question.', means: 'I agree with you on the goal, but I have doubts about the method.' },
      { text: 'Je me demande si nous ne sous-estimons pas les coûts.', means: 'I wonder whether we are underestimating the costs.' },
      { text: 'Sauf erreur de ma part, ce point n’a pas été validé.', means: 'Unless I’m mistaken, this point hasn’t been approved.' },
      { text: 'Et si on prenait le problème autrement ?', means: 'What if we looked at the problem differently?' },
    ],
  },
  {
    id: 'fr_adv_hypotheses',
    title: 'Hypotheses and Regrets',
    subtitle: 'Talk about what could have been',
    order: 3,
    scenarioId: 'job_interview',
    lecture: [
      { id: '1', text: 'Never put the conditional right after “si”: “si j’avais”, not “si j’aurais”.' },
      { id: '2', text: 'For the past: “si” + plus-que-parfait, then conditionnel passé: “Si j’avais su, je serais venu.”' },
      { id: '3', text: 'In an interview, follow a regret with what you learned: “Avec le recul, …”.' },
    ],
    phrases: [
      { text: 'Si c’était à refaire, je m’y prendrais autrement.', means: 'If I had to do it again, I would go about it differently.' },
      { text: 'Si j’avais été prévenu plus tôt, j’aurais pu m’organiser.', means: 'If I had been told earlier, I could have planned for it.' },
      { text: 'Avec le recul, j’aurais dû demander de l’aide.', means: 'Looking back, I should have asked for help.' },
      { text: 'À supposer que le budget soit accepté, on commencerait quand ?', means: 'Supposing the budget is approved, when would we start?' },
    ],
  },
  {
    id: 'fr_adv_registers',
    title: 'Switching Registers',
    subtitle: 'From very casual to very formal',
    order: 4,
    scenarioId: 'dating',
    lecture: [
      { id: '1', text: 'In relaxed speech, “ne” often disappears: “Je sais pas.” Keep it in writing and in formal talk.' },
      { id: '2', text: '“On” replaces “nous” in most conversations, with a verb in the “il” form: “On y va.”' },
      { id: '3', text: 'Inversion (“Souhaitez-vous…”) is the most formal question, “est-ce que” is neutral, and a rising tone is the most casual.' },
    ],
    phrases: [
      { text: 'T’as envie de sortir ce soir ?', means: 'Do you feel like going out tonight? (very casual)' },
      { text: 'Est-ce que tu veux sortir ce soir ?', means: 'Do you want to go out tonight? (neutral)' },
      { text: 'Souhaiteriez-vous vous joindre à nous ce soir ?', means: 'Would you like to join us this evening? (formal)' },
      { text: 'On se tient au courant ?', means: 'Shall we keep each other posted? (casual)' },
    ],
  },
  {
    id: 'fr_adv_negotiating',
    title: 'Negotiating',
    subtitle: 'Name what you want and stay courteous',
    order: 5,
    scenarioId: 'job_interview',
    lecture: [
      { id: '1', text: 'Give a range, not a single figure: “une fourchette de… à…”. In France, say whether it is “brut” (before tax and charges).' },
      { id: '2', text: '“Dans la mesure où…” gives a reason without sounding like a complaint.' },
      { id: '3', text: '“Seriez-vous prêt à…” and “Quelle est votre marge de manœuvre ?” keep the talk open after a first no.' },
    ],
    phrases: [
      { text: 'Je me situe dans une fourchette de 38 000 à 42 000 euros brut par an.', means: 'I’m looking at a range of 38,000 to 42,000 euros a year before deductions.' },
      { text: 'Dans la mesure où le poste a évolué, il me semble juste d’en reparler.', means: 'Since the job has changed, it seems fair to me to discuss it again.' },
      { text: 'Seriez-vous prêt à revoir ce point dans six mois ?', means: 'Would you be willing to review this point in six months?' },
      { text: 'Quelle est votre marge de manœuvre ?', means: 'How much flexibility do you have?' },
    ],
  },
];

export const ARABIC_BEGINNER: LessonNode[] = [
  {
    id: 'ar_greetings',
    title: 'Greetings',
    subtitle: 'Say hello and answer politely',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: '“مرحبا” (marhaban) means “Hello”. “السلام عليكم” (as-salamu alaykum) is a common greeting, answered with “وعليكم السلام” (wa alaykum as-salam).' },
      { id: '2', text: 'Arabic is read from right to left. Numbers inside a sentence still read from left to right.' },
      { id: '3', text: 'The small marks above and below the letters are short vowels. Books for learners show them, and most other texts leave them out.' },
    ],
    phrases: [
      {
        text: 'مَرْحَبًا! كَيْفَ حَالُكَ؟',
        roman: 'marhaban! kayfa haluka?',
        means: 'Hello! How are you? (to a man)',
      },
      {
        text: 'كَيْفَ حَالُكِ؟',
        roman: 'kayfa haluki?',
        means: 'How are you? (to a woman)',
      },
      {
        text: 'بِخَيْرٍ، شُكْرًا. وَأَنْتَ؟',
        roman: 'bi-khayr, shukran. wa anta?',
        means: 'Fine, thank you. And you? (to a man)',
      },
      {
        text: 'مَعَ السَّلَامَة.',
        roman: 'ma‘a as-salama.',
        means: 'Goodbye.',
      },
    ],
  },
  {
    id: 'ar_introductions',
    title: 'Introductions',
    subtitle: 'Share your name and where you’re from',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: 'There is no word for “am” or “is” in the present: “أنا طالب” (ana talib) is literally “I student”.' },
      { id: '2', text: 'Women add “ة” (-a) to most jobs and nationalities: “طالب” becomes “طالبة” (taliba).' },
      { id: '3', text: 'The ending “ـي” (-i) means “my”: “اسم” (ism) is “name”, “اسمي” (ismi) is “my name”.' },
    ],
    phrases: [
      {
        text: 'اِسْمِي سَارَة.',
        roman: 'ismi Sara.',
        means: 'My name is Sara.',
      },
      {
        text: 'أَنَا مِنْ كَنَدَا.',
        roman: 'ana min Kanada.',
        means: 'I’m from Canada.',
      },
      {
        text: 'أَعْمَلُ فِي فُنْدُق.',
        roman: 'a‘malu fi funduq.',
        means: 'I work in a hotel.',
      },
      {
        text: 'تَشَرَّفْنَا.',
        roman: 'tasharrafna.',
        means: 'Pleased to meet you.',
      },
    ],
  },
  {
    id: 'ar_ordering',
    title: 'At the Restaurant',
    subtitle: 'Order politely',
    order: 3,
    scenarioId: 'restaurant',
    lecture: [
      { id: '1', text: '“أريد” (uridu) means “I want” and is polite once you add “من فضلك” (min fadlika).' },
      { id: '2', text: '“من فضلك” changes at the end: min fadlika to a man, min fadliki to a woman, min fadlikum to a group.' },
      { id: '3', text: '“بدون” (bidun) means “without”. Use it for anything you can’t or don’t want to eat.' },
    ],
    phrases: [
      {
        text: 'أُرِيدُ قَهْوَةً، مِنْ فَضْلِكَ.',
        roman: 'uridu qahwatan, min fadlika.',
        means: 'I would like a coffee, please. (to a man)',
      },
      {
        text: 'بِدُونِ سُكَّر.',
        roman: 'bidun sukkar.',
        means: 'Without sugar.',
      },
      {
        text: 'بِمَاذَا تَنْصَحُنِي؟',
        roman: 'bi-madha tansahuni?',
        means: 'What do you recommend? (to a man)',
      },
      {
        text: 'الْحِسَاب، مِنْ فَضْلِكَ.',
        roman: 'al-hisab, min fadlika.',
        means: 'The bill, please. (to a man)',
      },
    ],
  },
  {
    id: 'ar_travel_basics',
    title: 'Travel Basics',
    subtitle: 'Ask for help on the way',
    order: 4,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: '“أين” (ayna) means “where” and comes first: “أين المحطة؟” There is no word for “is”.' },
      { id: '2', text: '“هل” (hal) at the start turns a statement into a yes or no question.' },
      { id: '3', text: 'Before letters such as ش, س and ن, the “l” of “ال” is not said: “الشارع” is ash-shari‘.' },
    ],
    phrases: [
      {
        text: 'عَفْوًا، أَيْنَ الْمَحَطَّة؟',
        roman: '‘afwan, ayna al-mahatta?',
        means: 'Excuse me, where is the station?',
      },
      {
        text: 'لَدَيَّ حَجْزٌ بِاسْمِ مَارْتِن.',
        roman: 'ladayya hajzun bi-smi Martin.',
        means: 'I have a reservation under the name Martin.',
      },
      {
        text: 'هَلْ هُوَ بَعِيدٌ مِنْ هُنَا؟',
        roman: 'hal huwa ba‘idun min huna?',
        means: 'Is it far from here?',
      },
      {
        text: 'لَمْ أَفْهَمْ. هَلْ يُمْكِنُكَ أَنْ تُعِيدَ؟',
        roman: 'lam afham. hal yumkinuka an tu‘ida?',
        means: 'I didn’t understand. Can you repeat that? (to a man)',
      },
    ],
  },
  {
    id: 'ar_who_you_speak_to',
    title: 'Who You Speak To',
    subtitle: 'A man, a woman or a group',
    order: 5,
    scenarioId: 'customer_support',
    lecture: [
      { id: '1', text: '“You” has several forms: “أنتَ” (anta) to a man, “أنتِ” (anti) to a woman, “أنتم” (antum) to a group.' },
      { id: '2', text: 'The plural is also a respectful way to speak to one person, for example in an office.' },
      { id: '3', text: 'Verbs change too: “تريد” (turidu) to a man, “تريدين” (turidina) to a woman, “تريدون” (turiduna) to a group.' },
    ],
    phrases: [
      {
        text: 'هَلْ تُرِيدُ مُسَاعَدَة؟',
        roman: 'hal turidu musa‘ada?',
        means: 'Do you want help? (to a man)',
      },
      {
        text: 'هَلْ تُرِيدِينَ مُسَاعَدَة؟',
        roman: 'hal turidina musa‘ada?',
        means: 'Do you want help? (to a woman)',
      },
      {
        text: 'كَيْفَ يُمْكِنُنِي مُسَاعَدَتُكُمْ؟',
        roman: 'kayfa yumkinuni musa‘adatukum?',
        means: 'How can I help you? (respectful, or to a group)',
      },
      {
        text: 'شُكْرًا لَكُمْ.',
        roman: 'shukran lakum.',
        means: 'Thank you. (respectful, or to a group)',
      },
    ],
  },
];

export const ARABIC_INTERMEDIATE: LessonNode[] = [
  {
    id: 'ar_int_telling_a_story',
    title: 'Telling a Story',
    subtitle: 'Say what happened and what didn’t',
    order: 1,
    scenarioId: 'small_talk',
    lecture: [
      { id: '1', text: 'The past is built with endings: “ذهبتُ” (dhahabtu) I went, “ذهبتَ” (dhahabta) you went, “ذهبتْ” (dhahabat) she went.' },
      { id: '2', text: 'To say something did not happen, use “لم” (lam) with the present form: “لم أذهب” (lam adhhab), I didn’t go.' },
      { id: '3', text: '“كنتُ” (kuntu) with a present verb describes what was going on: “كنتُ أنتظر”, I was waiting.' },
    ],
    phrases: [
      {
        text: 'كُنْتُ أَنْتَظِرُ الْحَافِلَةَ عِنْدَمَا بَدَأَ الْمَطَر.',
        roman: 'kuntu antaziru al-hafila ‘indama bada’a al-matar.',
        means: 'I was waiting for the bus when the rain started.',
      },
      {
        text: 'وَصَلْتُ مُتَأَخِّرًا، فَلَمْ أَرَ الْبِدَايَة.',
        roman: 'wasaltu muta’akhkhiran, fa-lam ara al-bidaya.',
        means: 'I arrived late, so I didn’t see the beginning. (said by a man)',
      },
      {
        text: 'فِي الْبِدَايَةِ لَمْ أَكُنْ أَعْرِفُ أَحَدًا.',
        roman: 'fi al-bidaya lam akun a‘rifu ahadan.',
        means: 'At first, I didn’t know anyone.',
      },
      {
        text: 'وَفِي النِّهَايَةِ كَانَ كُلُّ شَيْءٍ عَلَى مَا يُرَام.',
        roman: 'wa fi an-nihaya kana kullu shay’in ‘ala ma yuram.',
        means: 'And in the end, everything was fine.',
      },
    ],
  },
  {
    id: 'ar_int_opinions',
    title: 'Giving Your Opinion',
    subtitle: 'Say what you think and why',
    order: 2,
    scenarioId: 'networking',
    lecture: [
      { id: '1', text: '“أعتقد أنّ” (a‘taqidu anna) and “أرى أنّ” (ara anna) mean “I think that”. A noun or pronoun follows, not a verb.' },
      { id: '2', text: 'Give a reason with “لأنّ” (li’anna). It works the same way: “لأنّه مهم”, because it is important.' },
      { id: '3', text: '“في رأيي” (fi ra’yi), “in my opinion”, can go at the start or at the end.' },
    ],
    phrases: [
      {
        text: 'فِي رَأْيِي، هٰذِهِ فِكْرَةٌ جَيِّدَة.',
        roman: 'fi ra’yi, hadhihi fikratun jayyida.',
        means: 'In my opinion, this is a good idea.',
      },
      {
        text: 'أَعْتَقِدُ أَنَّ السِّعْرَ مُرْتَفِعٌ قَلِيلًا.',
        roman: 'a‘taqidu anna as-si‘ra murtafi‘un qalilan.',
        means: 'I think the price is a little high.',
      },
      {
        text: 'لَا أَتَّفِقُ مَعَ هٰذَا الرَّأْيِ تَمَامًا.',
        roman: 'la attafiqu ma‘a hadha ar-ra’yi tamaman.',
        means: 'I don’t completely agree with this opinion.',
      },
      {
        text: 'مَا رَأْيُكُمْ فِي هٰذَا؟',
        roman: 'ma ra’yukum fi hadha?',
        means: 'What do you think about this? (respectful, or to a group)',
      },
    ],
  },
  {
    id: 'ar_int_making_plans',
    title: 'Making Plans',
    subtitle: 'Talk about the future',
    order: 3,
    scenarioId: 'travel',
    lecture: [
      { id: '1', text: 'Put “سـ” (sa-) on the present verb for the future: “سأسافر” (sa-usafiru), I will travel. “سوف” (sawfa) does the same as a separate word.' },
      { id: '2', text: 'For “will not”, use “لن” (lan): “لن أتأخر” (lan ata’akhkhara), I won’t be late.' },
      { id: '3', text: 'After “أن” (an) comes a verb: “أودّ أن أزور…” (awaddu an azura), I would like to visit…' },
    ],
    phrases: [
      {
        text: 'سَأُسَافِرُ إِلَى عَمَّانَ الشَّهْرَ الْقَادِم.',
        roman: 'sa-usafiru ila ‘Amman ash-shahr al-qadim.',
        means: 'I’m going to travel to Amman next month.',
      },
      {
        text: 'أَوَدُّ أَنْ أَزُورَ الْمَدِينَةَ الْقَدِيمَة.',
        roman: 'awaddu an azura al-madina al-qadima.',
        means: 'I would like to visit the old city.',
      },
      {
        text: 'هَلْ نَلْتَقِي السَّاعَةَ السَّابِعَة؟',
        roman: 'hal naltaqi as-sa‘a as-sabi‘a?',
        means: 'Shall we meet at seven o’clock?',
      },
      {
        text: 'لَنْ أَتَأَخَّر.',
        roman: 'lan ata’akhkhar.',
        means: 'I won’t be late.',
      },
    ],
  },
  {
    id: 'ar_int_phone_calls',
    title: 'On the Phone',
    subtitle: 'Open, check and close a call',
    order: 4,
    scenarioId: 'customer_support',
    lecture: [
      { id: '1', text: 'Say who you are with “معك…” (ma‘aka…), literally “with you is…”.' },
      { id: '2', text: '“بخصوص” (bi-khusus) introduces the reason for your call: “أتصل بخصوص…”, I’m calling about…' },
      { id: '3', text: 'Repeat what you heard with “إذن” (idhan), “so”, and let the other person correct you.' },
    ],
    phrases: [
      {
        text: 'مَرْحَبًا، أَتَّصِلُ بِخُصُوصِ طَلَبِي.',
        roman: 'marhaban, attasilu bi-khususi talabi.',
        means: 'Hello, I’m calling about my order.',
      },
      {
        text: 'الصَّوْتُ غَيْرُ وَاضِح. هَلْ تَسْمَعُنِي؟',
        roman: 'as-sawtu ghayru wadih. hal tasma‘uni?',
        means: 'The sound isn’t clear. Can you hear me? (to a man)',
      },
      {
        text: 'إِذَنْ، سَتَتَّصِلُونَ بِي غَدًا؟',
        roman: 'idhan, sa-tattasiluna bi ghadan?',
        means: 'So, you’ll call me tomorrow? (respectful, or to a group)',
      },
      {
        text: 'شُكْرًا عَلَى وَقْتِكُمْ.',
        roman: 'shukran ‘ala waqtikum.',
        means: 'Thank you for your time. (respectful, or to a group)',
      },
    ],
  },
  {
    id: 'ar_int_solving_problems',
    title: 'Solving a Problem',
    subtitle: 'Explain what is wrong and ask for a fix',
    order: 5,
    scenarioId: 'airport',
    lecture: [
      { id: '1', text: '“لا يعمل” (la ya‘mal) means “doesn’t work”. With a feminine noun it becomes “لا تعمل” (la ta‘mal).' },
      { id: '2', text: '“لم… بعد” (lam… ba‘d) means “not yet”: “لم تصل حقيبتي بعد”, my bag hasn’t arrived yet.' },
      { id: '3', text: '“هل من الممكن أن…” (hal min al-mumkin an…), “is it possible to…”, asks for a fix politely and suits a man or a woman.' },
    ],
    phrases: [
      {
        text: 'لَمْ تَصِلْ حَقِيبَتِي بَعْد.',
        roman: 'lam tasil haqibati ba‘d.',
        means: 'My bag hasn’t arrived yet.',
      },
      {
        text: 'هُنَاكَ مُشْكِلَةٌ فِي الْغُرْفَة.',
        roman: 'hunaka mushkilatun fi al-ghurfa.',
        means: 'There is a problem with the room.',
      },
      {
        text: 'هَلْ مِنَ الْمُمْكِنِ أَنْ أُغَيِّرَ الرِّحْلَة؟',
        roman: 'hal min al-mumkin an ughayyira ar-rihla?',
        means: 'Is it possible to change my flight?',
      },
      {
        text: 'مَتَى سَتُحَلُّ الْمُشْكِلَة؟',
        roman: 'mata sa-tuhallu al-mushkila?',
        means: 'When will the problem be solved?',
      },
    ],
  },
];

export const ARABIC_ADVANCED: LessonNode[] = [
  {
    id: 'ar_adv_nuance',
    title: 'Adding Nuance',
    subtitle: 'Concede a point and keep your own',
    order: 1,
    scenarioId: 'difficult_conversation',
    lecture: [
      { id: '1', text: '“على الرغم من” (‘ala ar-raghmi min), “despite”, is followed by a noun. Balance it later with “فإنّ” or “إلا أنّ”.' },
      { id: '2', text: '“صحيح أنّ… لكنّ…” (sahihun anna… lakinna…) accepts a point and then limits it.' },
      { id: '3', text: '“قد” (qad) before a present verb means “may”: “قد يكون صعبًا”, it may be difficult. Before a past verb it stresses that something is done.' },
    ],
    phrases: [
      {
        text: 'صَحِيحٌ أَنَّ الْوَقْتَ قَصِير، لٰكِنَّ الْأَمْرَ مُمْكِن.',
        roman: 'sahihun anna al-waqta qasir, lakinna al-amra mumkin.',
        means: 'It’s true that time is short, but it’s possible.',
      },
      {
        text: 'عَلَى الرَّغْمِ مِنْ صُعُوبَةِ الْمَوْقِف، فَإِنَّنِي أَتَفَهَّمُ قَرَارَكُمْ.',
        roman: '‘ala ar-raghmi min su‘ubati al-mawqif, fa-innani atafahhamu qararakum.',
        means: 'Despite the difficulty of the situation, I understand your decision. (respectful, or to a group)',
      },
      {
        text: 'لَا أَقُولُ إِنَّ هٰذَا خَطَأ، بَلْ أَقُولُ إِنَّهُ نَاقِص.',
        roman: 'la aqulu inna hadha khata’, bal aqulu innahu naqis.',
        means: 'I’m not saying this is wrong, I’m saying it’s incomplete.',
      },
      {
        text: 'قَدْ نَخْتَلِفُ فِي التَّفَاصِيل، لٰكِنَّنَا نَتَّفِقُ عَلَى الْهَدَف.',
        roman: 'qad nakhtalifu fi at-tafasil, lakinnana nattafiqu ‘ala al-hadaf.',
        means: 'We may differ on the details, but we agree on the goal.',
      },
    ],
  },
  {
    id: 'ar_adv_diplomatic_disagreement',
    title: 'Diplomatic Disagreement',
    subtitle: 'Object without closing the door',
    order: 2,
    scenarioId: 'business_meeting',
    lecture: [
      { id: '1', text: 'Open with respect: “مع احترامي لرأيكم” (ma‘a ihtirami li-ra’yikum). Used alone it can sound sharp, so follow it with a reason.' },
      { id: '2', text: '“لديّ تحفّظ على…” (ladayya tahaffuzun ‘ala…), “I have a reservation about…”, objects to an idea and not to a person.' },
      { id: '3', text: '“ماذا لو…” (madha law…), “what if…”, turns an objection into a proposal.' },
    ],
    phrases: [
      {
        text: 'مَعَ احْتِرَامِي لِرَأْيِكُمْ، أَرَى الْأَمْرَ بِشَكْلٍ مُخْتَلِف.',
        roman: 'ma‘a ihtirami li-ra’yikum, ara al-amra bi-shaklin mukhtalif.',
        means: 'With respect for your opinion, I see it differently.',
      },
      {
        text: 'لَدَيَّ تَحَفُّظٌ عَلَى الْمِيزَانِيَّة، لَا عَلَى الْفِكْرَة.',
        roman: 'ladayya tahaffuzun ‘ala al-mizaniyya, la ‘ala al-fikra.',
        means: 'I have a reservation about the budget, not about the idea.',
      },
      {
        text: 'مَاذَا لَوْ أَجَّلْنَا الْقَرَارَ أُسْبُوعًا؟',
        roman: 'madha law ajjalna al-qarara usbu‘an?',
        means: 'What if we postponed the decision by a week?',
      },
      {
        text: 'هَلْ يُمْكِنُ أَنْ نَعُودَ إِلَى النُّقْطَةِ السَّابِقَة؟',
        roman: 'hal yumkinu an na‘uda ila an-nuqta as-sabiqa?',
        means: 'Could we go back to the previous point?',
      },
    ],
  },
  {
    id: 'ar_adv_conditions',
    title: 'Conditions and Regrets',
    subtitle: 'If it happens, and if it had happened',
    order: 3,
    scenarioId: 'job_interview',
    lecture: [
      { id: '1', text: '“إذا” (idha) is for things that may well happen and takes a past form with a future meaning: “إذا وصلتَ مبكرًا…”' },
      { id: '2', text: '“لو” (law) is for what is not true or did not happen. The result often starts with “لَـ” (la-): “لو عرفتُ لَجئتُ”.' },
      { id: '3', text: '“كان ينبغي أن” (kana yanbaghi an) means “should have”. In an interview, add what you learned.' },
    ],
    phrases: [
      {
        text: 'لَوْ عَرَفْتُ ذٰلِكَ مُبَكِّرًا لَغَيَّرْتُ الْخُطَّة.',
        roman: 'law ‘araftu dhalika mubakkiran la-ghayyartu al-khutta.',
        means: 'If I had known that earlier, I would have changed the plan.',
      },
      {
        text: 'كَانَ يَنْبَغِي أَنْ أَطْلُبَ الْمُسَاعَدَة.',
        roman: 'kana yanbaghi an atluba al-musa‘ada.',
        means: 'I should have asked for help.',
      },
      {
        text: 'إِذَا حَصَلْتُ عَلَى هٰذِهِ الْوَظِيفَة، فَسَأَبْدَأُ بِفَهْمِ الْفَرِيق.',
        roman: 'idha hasaltu ‘ala hadhihi al-wazifa, fa-sa-abda’u bi-fahmi al-fariq.',
        means: 'If I get this job, I will start by understanding the team.',
      },
      {
        text: 'تَعَلَّمْتُ مِنْ هٰذِهِ التَّجْرِبَةِ أَلَّا أَتَسَرَّع.',
        roman: 'ta‘allamtu min hadhihi at-tajriba alla atasarra‘.',
        means: 'I learned from this experience not to rush.',
      },
    ],
  },
  {
    id: 'ar_adv_presenting',
    title: 'Presenting Clearly',
    subtitle: 'Guide listeners from point to point',
    order: 4,
    scenarioId: 'business_meeting',
    lecture: [
      { id: '1', text: 'Order your points with “أولًا” (awwalan), “ثانيًا” (thaniyan) and “أخيرًا” (akhiran).' },
      { id: '2', text: '“بالإضافة إلى ذلك” (bil-idafa ila dhalik) adds a point. “في المقابل” (fi al-muqabil) sets two points against each other.' },
      { id: '3', text: '“تجدر الإشارة إلى أنّ” (tajduru al-ishara ila anna), “it is worth noting that”, is formal and best used once.' },
    ],
    phrases: [
      {
        text: 'سَأَتَحَدَّثُ الْيَوْمَ عَنْ ثَلَاثِ نِقَاط.',
        roman: 'sa-atahaddathu al-yawma ‘an thalathi niqat.',
        means: 'Today I will talk about three points.',
      },
      {
        text: 'أَوَّلًا، لِنَنْظُرْ إِلَى النَّتَائِج.',
        roman: 'awwalan, li-nanzur ila an-nata’ij.',
        means: 'First, let’s look at the results.',
      },
      {
        text: 'تَجْدُرُ الْإِشَارَةُ إِلَى أَنَّ الْأَرْقَامَ أَوَّلِيَّة.',
        roman: 'tajduru al-ishara ila anna al-arqama awwaliyya.',
        means: 'It is worth noting that the figures are preliminary.',
      },
      {
        text: 'بِاخْتِصَار، نَحْتَاجُ إِلَى قَرَارٍ هٰذَا الْأُسْبُوع.',
        roman: 'bi-khtisar, nahtaju ila qararin hadha al-usbu‘.',
        means: 'In short, we need a decision this week.',
      },
    ],
  },
  {
    id: 'ar_adv_formal_requests',
    title: 'Formal Requests',
    subtitle: 'Ask for something with real courtesy',
    order: 5,
    scenarioId: 'job_interview',
    lecture: [
      { id: '1', text: '“أودّ أن” (awaddu an) and “أرغب في” (arghabu fi) are softer than “أريد” (uridu). A verb follows the first and a noun follows the second.' },
      { id: '2', text: '“حضرتك” (hadratuka, or hadratuki to a woman) is a respectful “you” for one person.' },
      { id: '3', text: '“هل هناك مجال لـ…” (hal hunaka majalun li-…), “is there room to…”, keeps a negotiation open.' },
    ],
    phrases: [
      {
        text: 'أَوَدُّ أَنْ أُنَاقِشَ تَفَاصِيلَ الْعَرْض.',
        roman: 'awaddu an unaqisha tafasila al-‘ard.',
        means: 'I would like to discuss the details of the offer.',
      },
      {
        text: 'هَلْ هُنَاكَ مَجَالٌ لِمُرَاجَعَةِ الرَّاتِب؟',
        roman: 'hal hunaka majalun li-muraja‘ati ar-ratib?',
        means: 'Is there room to review the salary?',
      },
      {
        text: 'أَرْجُو مِنْكُمْ إِرْسَالَ التَّفَاصِيلِ كِتَابَةً.',
        roman: 'arju minkum irsala at-tafasili kitabatan.',
        means: 'I would ask you to send the details in writing. (respectful, or to a group)',
      },
      {
        text: 'أَحْتَاجُ إِلَى بَعْضِ الْوَقْتِ لِلتَّفْكِير، إِذَا سَمَحْتُمْ.',
        roman: 'ahtaju ila ba‘di al-waqti lit-tafkir, idha samahtum.',
        means: 'I need some time to think, if you don’t mind. (respectful, or to a group)',
      },
    ],
  },
];
