# Voxa: App Store drafts in French and Arabic

**Drafts. Do not use them yet.** Written by Claude; no fluent speaker has read them. They describe French and Arabic as switched on, which they are not in the App Store version. Before anyone enters them in App Store Connect:

1. A fluent reader approves the text and the app's own French or Arabic.
2. Baheem switches the language on for production, and the description matches that version.
3. Baheem approves the listing. The name stays “Voxa AI Speaking Practice” in both unless Baheem changes it.

Apple offers one Arabic listing, plus separate ones for French and French (Canada) ([Apple's list](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations/)). The French draft is for French only. In Canada, Apple would use French (Canada), which needs its own reading by someone from Québec.

`tests/store-listing.test.mjs` checks Apple's limits: name and subtitle 30 characters, promotional text 170, description 4,000 and keywords 100 bytes ([Apple's reference](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/)). An Arabic letter takes two bytes, so Arabic gets about half as many keywords.

The privacy, terms and support pages are in English only. Both descriptions say so.

## French

### Name

> Voxa AI Speaking Practice

### Subtitle

> Parlez avant le grand jour

### Promotional text

> Votre prochaine conversation commence ici. Préparez un entretien, une réunion ou un voyage en anglais, en français, en espagnol, en mandarin ou en arabe.

### Keywords

> anglais,entretien,oral,conversation,français,espagnol,arabe,mandarin,réunion,accent,langue

### Description

> Que répondriez-vous si un recruteur vous demandait de vous présenter ? Essayez votre réponse dans Voxa avant la vraie conversation.
>
> Choisissez une situation, écrivez ou dictez votre réponse, puis lisez les suggestions du coach. Écoutez une réponse, reformulez la vôtre et revenez à vos séances quand vous voulez.
>
> APPRENDRE L’ANGLAIS AVEC DES EXPLICATIONS EN FRANÇAIS
> Entraînez-vous en anglais professionnel pour un entretien, une réunion ou le service client. Les corrections sont expliquées en français.
>
> APPRENDRE UNE AUTRE LANGUE
> Français, arabe standard moderne, espagnol et mandarin. En français, vous vous entraînez à choisir entre « tu » et « vous » selon la personne.
>
> PRÉPARER UN MOMENT PRÉCIS
> Indiquez ce qui vous attend et sa date. Voxa vous propose quelques étapes pour vous préparer.
>
> VOXA PLUS
> Votre première séance avec le coach est gratuite, comme les leçons guidées et votre historique. Voxa Plus est un abonnement hebdomadaire, mensuel ou annuel qui vous permet de continuer, avec jusqu’à 60 réponses du coach et 40 lectures audio par jour.
>
> Le paiement est débité de votre compte Apple à la confirmation. L’abonnement se renouvelle automatiquement, sauf si vous l’annulez au moins 24 heures avant la fin de la période. Vous pouvez l’annuler à tout moment dans les réglages de votre compte Apple. Après un essai gratuit ou un premier tarif réduit, le prix habituel s’applique.
>
> Voxa est un outil d’entraînement, pas un test de langue certifié, et les réponses de l’IA peuvent être fausses.
>
> Conditions (en anglais) : https://voxxa.netlify.app/terms/
> Confidentialité (en anglais) : https://voxxa.netlify.app/privacy/

### Screenshot messages

> 1. Entraînez-vous avant le jour J
> 2. Choisissez une situation réelle
> 3. Une correction claire, expliquée en français
> 4. « Tu » ou « vous » ? Essayez les deux
> 5. Préparez ce qui vous attend
> 6. Retravaillez vos erreurs fréquentes

## Arabic

### Name

> Voxa AI Speaking Practice

### Subtitle

> تدرّب على الحديث قبل موعده

### Promotional text

> محادثتك القادمة تبدأ هنا. استعدّ لمقابلة عمل أو اجتماع أو رحلة بالإنجليزية أو العربية أو الفرنسية أو الإسبانية أو الصينية.

### Keywords

> إنجليزية,محادثة,مقابلة,عربية,فرنسية,لغات,نطق,اجتماع

### Description

> ماذا ستقول إذا طُلب منك في مقابلة عمل أن تعرّف بنفسك؟ جرّب إجابتك في Voxa قبل المحادثة الحقيقية.
>
> اختر موقفًا، واكتب ردّك أو أملِه بصوتك، ثم اقرأ اقتراحات المدرّب. استمع إلى الرد، وجرّب صياغة أخرى، وارجع إلى جلساتك السابقة متى أردت.
>
> تعلّم الإنجليزية بشرح عربي
> تدرّب على إنجليزية العمل للمقابلات والاجتماعات وخدمة العملاء، مع شرح التصحيحات بالعربية.
>
> تعلّم لغة أخرى
> العربية الفصحى الحديثة والفرنسية والإسبانية والصينية (الماندرين).
>
> استعدّ لموعد محدد
> أخبر Voxa بما ينتظرك وبتاريخه، لتحصل على خطوات قصيرة للاستعداد.
>
> VOXA PLUS
> جلستك الأولى مع المدرّب مجانية، وكذلك الدروس الموجّهة وسجلّ جلساتك. Voxa Plus اشتراك أسبوعي أو شهري أو سنوي يتيح لك مواصلة التدريب، بما يصل إلى 60 ردًا من المدرّب و40 تشغيلًا صوتيًا في اليوم.
>
> يُخصم المبلغ من حسابك لدى Apple عند التأكيد. يتجدد الاشتراك تلقائيًا ما لم يُلغَ قبل نهاية الفترة بمدة 24 ساعة على الأقل. يمكن الإلغاء في أي وقت من إعدادات حسابك لدى Apple. بعد التجربة المجانية أو السعر الأول المخفّض، يُطبّق السعر المعتاد.
>
> Voxa أداة للتدريب وليست اختبار لغة معتمدًا، وقد تكون ردود الذكاء الاصطناعي خاطئة.
>
> الشروط (بالإنجليزية): https://voxxa.netlify.app/terms/
> الخصوصية (بالإنجليزية): https://voxxa.netlify.app/privacy/

### Screenshot messages

> 1. تدرّب قبل الموعد المهم
> 2. اختر موقفًا من الحياة
> 3. تصحيح واضح بشرح عربي
> 4. اقرأ العربية مع التشكيل أو من دونه
> 5. استعدّ لما ينتظرك
> 6. راجع أخطاءك المتكررة

## Screenshots

Take them from the release build on an iPhone, with the phone set to that language, never from the browser captures. Arabic screenshots must show the right-to-left layout. Use a made-up account with no real conversation in it.
