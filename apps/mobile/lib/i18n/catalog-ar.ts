import type { FardKey, FardStatus } from '@good-heart/core';

/**
 * Arabic interface copy. Follows `handoff/qalb-saleem-design/README.md`:
 * the product is «قلب سليم», touch entry is «يدوي», the voice recap is
 * «ملخص اليوم» and the scorecard is «بطاقة اليوم» (the handoff's naming clash
 * resolved as it suggests), and circles are «مجموعات».
 */
export const catalogAr = {
  brand: 'قلب سليم',
  today: 'اليوم',
  journey: 'الرحلة',
  profile: 'الملف الشخصي',
  profileTab: 'الملف',
  review: 'المراجعة',
  record: 'التسجيل',
  history: 'السجل',
  manualCheck: 'تسجيل يدوي',
  scorecard: 'بطاقة اليوم',
  voiceRecap: 'ملخص اليوم',
  quickCheck: 'تسجيل سريع',
  leaderboard: 'لوحة المتصدرين',
  groups: 'المجموعات',
  signIn: 'تسجيل الدخول',
  signUp: 'إنشاء حساب',
  email: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  name: 'الاسم',
  signOut: 'تسجيل الخروج',
  loading: 'جارٍ التحميل…',
  retry: 'إعادة المحاولة',
  back: 'رجوع',
  cancel: 'إلغاء',
  close: 'إغلاق',
  backToToday: 'العودة إلى اليوم',
  saveFailed: 'تعذّر حفظ السجل. حاول مرة أخرى.',
  loadFailed: 'تعذّر تحميل يومك. اسحب للتحديث أو حاول مرة أخرى.',
  dayLocked: 'خُتم سجل هذا اليوم عند منتصف الليل ولا يمكن تعديله.',
  /** Offline outbox: local durable queue awaiting reconnect. */
  offlineQueued: 'حُفظ السجل على الجهاز. سيُزامَن عند عودة الاتصال.',
  offlinePending: (n: number) =>
    n === 1 ? 'تعديل واحد بانتظار المزامنة' : `${n} تعديلات بانتظار المزامنة`,
  dayLockedRejected:
    'وصل التعديل بعد منتصف الليل فرفضه الخادم. السجل المحلي ما زال عندك للمراجعة.',
  dismissRejected: 'فهمت، احذف التعديلات المرفوضة',
  closesAtMidnight: 'يُغلق سجل اليوم عند منتصف الليل، ثم يُختم للأبد',
  ofCeiling: 'من الحد اليومي',
  ofDailyCeiling: (ceiling: number, percent: number) =>
    `من ${ceiling} · ${percent}%`,
  pointsUnit: 'نقطة',
  level: 'المستوى',
  stage: 'المرحلة',
  steps: 'خطوات',
  lifetimeDays: 'أيام نشطة',
  journeyEmpty: 'لا توجد خطوات بعد. سجّل يومك لتبدأ الرحلة.',
  journeyEmptyBody: 'كل صلاة وورد وذكر يضيف خطوات إلى مستواك.',
  trackPrayer: 'صلاة',
  trackQuran: 'قرآن',
  trackRemembrance: 'ذكر',
  trackLevel: (n: number) => `مستوى المسار ${n}`,
  stepsToNext: (n: number) =>
    n === 0 ? 'وصلت إلى أعلى مستوى' : `باقي ${n} خطوة للمستوى التالي`,
  xpEarned: (n: number) => (n === 1 ? 'خطوة واحدة اليوم' : `+${n} خطوات اليوم`),
  levelUpBanner: (from: number, to: number) =>
    `ارتقيت من المستوى ${from} إلى ${to}`,
  sealedScorecard: 'بطاقة اليوم المختوم',
  sealedScorecardSub: 'هذا الملخص نهائي بعد ختم منتصف الليل.',
  streakGoalName: (n: number) => `سلسلة ${n} يومًا`,
  noAwardsYet: 'لم تُسجَّل نقاط بعد لهذا اليوم.',
  firstDayHint: 'اضغط على كل صلاة بعد أن تصليها.',
  openDayHint: 'لم تُسجَّل صلوات بعد. ابدأ بأي صلاة.',
  noSession: 'سجّل دخولك لعرض يومك.',
  haveAccount: 'لديك حساب؟',
  needAccount: 'ليس لديك حساب؟',
  passwordHint: 'ثمانية أحرف على الأقل',
  missedBadge: (count: number) =>
    count === 1 ? 'صلاة فائتة واحدة' : `${count} صلوات فائتة`,

  // Locale switch
  soundTitle: 'أصوات الاحتفال',
  soundHint: 'تُسمع عند الشارات والإنجازات. الهاتف على الصامت يبقى صامتًا.',
  soundModes: {
    dhikr: 'ذكر',
    nature: 'طبيعة',
    off: 'بلا صوت',
  },
  soundModeHints: {
    dhikr: 'قطرات وأوراق، ثم «ما شاء الله» أو «الحمد لله» بصوت بشري.',
    nature: 'قطرات ماء وحفيف أوراق وريح، بلا نغمات موسيقية.',
    off: 'الاهتزاز فقط.',
  },
  soundCredits: 'مصادر الأصوات',
  creditsSub:
    'أصوات الذكر تسجيلات بشرية حقيقية من ويكيميديا كومنز (Lingua Libre). جزى الله أصحابها خيرًا.',
  creditsDhikr: 'أصوات الذكر',
  creditsNature: 'أصوات الطبيعة',
  creditsNatureBody:
    'قطرات الماء وحفيف الأوراق والريح مولّدة داخل التطبيق، بلا نغمات موسيقية ولا تسجيلات.',
  creditsSpeaker: (name: string) => `بصوت ${name}`,
  creditsLicense: (license: string) => `الترخيص: ${license}`,
  creditsEdited: 'قصصنا الصمت ووحّدنا مستوى الصوت.',
  creditsSource: 'المصدر',
  about: 'عن التطبيق',
  aboutVersion: (version: string) => `الإصدار ${version}`,
  aboutBody:
    'سجل يومي لمحاسبة النفس: الصلوات الخمس والقرآن والأذكار. مجاني، ويعمل دون إنترنت ودون حساب.',
  aboutPrivacyTitle: 'خصوصيتك',
  aboutPrivacyBody:
    'سجلك محفوظ على هاتفك، ولا يرسله التطبيق إلى أي مكان. النسخ الاحتياطية تُحفظ حيث تختار أنت.',
  aboutOpenTitle: 'مفتوح المصدر',
  aboutOpenBody:
    'التطبيق برخصة GPL-3.0: لك أن تستخدمه وتدرسه وتعدّله وتشاركه، وتبقى النسخ التي تُنشر منه مفتوحة بالرخصة نفسها.',
  aboutLinks: {
    website: 'موقع التطبيق',
    source: 'الشيفرة المصدرية',
    issues: 'أبلغ عن مشكلة',
    license: 'نص الرخصة',
  },
  aboutLinksHint: 'تفتح الروابط في المتصفح وتحتاج إلى إنترنت.',
  language: 'اللغة',
  languageAr: 'العربية',
  languageEn: 'English',
  languageHint:
    'العربية الافتراضية مع اتجاه من اليمين لليسار. الإنجليزية للواجهة فقط.',
  languageRestart: 'أعد فتح التطبيق لتطبيق اتجاه الواجهة بالكامل.',

  // Your data on this phone: backup, restore and erase
  accountData: 'بياناتك',
  accountDataHint:
    'كل سجلك محفوظ على هذا الجهاز فقط. احفظ نسخة في ملف، أو استعدها، أو امسح كل شيء.',
  backupFolderTitle: 'نسخة في مجلد على هاتفك',
  backupFolderChoose: 'احتفظ بنسخة في مجلد',
  backupFolderChooseAgain: 'اختر المجلد مرة أخرى',
  backupFolderLast: (time: string) => `آخر حفظ: ${time}`,
  backupFolderError: 'تعذّر الحفظ في المجلد. ربما حُذف المجلد أو أُلغي الإذن.',
  backupNudgeTitle: 'هل تحتفظ بنسخة آمنة من تقدّمك؟',
  backupNudgeChoose: 'اختر مجلدًا',
  backupNudgeLater: 'ليس الآن',
  restoreOfferTitle: 'هل تستعيد بياناتك من تثبيت سابق؟',
  restoreOfferPick: 'اختر مجلد النسخ',
  restoreOfferNone: 'لم نجد نسخة صالحة في هذا المجلد.',
  folderHasBackup: 'في هذا المجلد نسخة أحدث أو أكبر من بيانات هاتفك.',
  folderRestoreIt: 'استعد هذه النسخة',
  folderKeepPhone: 'احتفظ ببيانات الهاتف واستبدل نسخة المجلد',
  backupFolderChange: 'غيّر المجلد',
  backupFolderStop: 'أوقف النسخ في المجلد',
  backupFolderStopped: 'توقّف النسخ. ملفات المجلد باقية كما هي.',
  backupSaveNow: 'احفظ نسخة الآن',
  backupIosNote:
    'تبقى النسخة بعد حذف التطبيق فقط إذا حفظتها خارجه، مثل iCloud Drive أو تطبيق آخر.',
  eraseKeepsFolder: 'لن يُحذف مجلد النسخ. احذفه بنفسك إن أردت.',
  backupExport: 'حفظ نسخة في ملف',
  backupExportBusy: 'جارٍ تحضير الملف…',
  backupExportDone: 'تم تحضير ملف النسخة.',
  backupExportFailed: 'تعذّر حفظ النسخة. حاول مرة أخرى.',
  backupExemptionsNote: 'يحتوي الملف على أيام الإعفاء',
  backupImport: 'استعادة من ملف',
  backupImportSummary: (first: string, last: string, days: number) =>
    `الملف فيه ${days} يومًا، من ${first} إلى ${last}. الاستعادة تستبدل كل ما على هذا الجهاز.`,
  backupImportEmpty:
    'الملف لا يحتوي على أيام. الاستعادة تستبدل كل ما على هذا الجهاز.',
  backupImportConfirm: 'استبدل بياناتي بهذا الملف',
  backupImportCancel: 'إلغاء',
  backupImportBusy: 'جارٍ الاستعادة…',
  backupImportDone: 'تمت الاستعادة.',
  backupImportFailed: 'تعذّرت الاستعادة، وبقيت بياناتك كما كانت.',
  backupInvalid: 'هذا ليس ملف نسخة من قلب سليم.',
  backupNewer: 'هذا الملف من إصدار أحدث من التطبيق. حدّث التطبيق ثم حاول.',
  eraseAccount: 'مسح كل البيانات',
  eraseAccountHint:
    'يمسح سجل العبادة والإعفاءات من هذا الجهاز. لا يمكن التراجع إلا من ملف نسخة.',
  eraseAccountConfirmLabel: 'اكتب DELETE للتأكيد',
  eraseAccountConfirmToken: 'DELETE',
  eraseAccountCta: 'امسح كل شيء',
  eraseAccountBusy: 'جارٍ المسح…',
  eraseAccountFailed: 'تعذّر المسح. حاول مرة أخرى.',
  eraseAccountCancel: 'إبقاء البيانات',

  // Prayer times (informational)
  prayerTimes: 'مواقيت الصلاة',
  prayerTimesHint: 'للمعرفة فقط · لا تؤثر على التسجيل أو النقاط',
  prayerTimesCached: 'من الذاكرة المحلية',
  prayerTimesFallback: 'محسوبة على الجهاز',
  prayerTimesUseLocation: 'استخدم موقعي',
  prayerTimesLocationDenied: 'الموقع غير مفعّل · فعّله من إعدادات الجهاز',
  prayerTimesDefaultLoc: 'القاهرة (افتراضي)',
  prayerTimesDeviceLoc: 'موقع الجهاز',
  sunrise: 'الشروق',

  // Auth
  welcomeBack: 'مرحبًا بعودتك',
  signInLead: 'سجّل دخولك لتكمل يومك وتحافظ على سلاسلك.',
  rememberMe: 'تذكّرني',
  createAccount: 'أنشئ حسابًا',
  createYourAccount: 'أنشئ حسابك',
  signUpLead: 'حساب واحد يحفظ سجلك وسلاسلك على كل أجهزتك.',
  signUpCta: 'إنشاء الحساب',
  signInLink: 'سجّل الدخول',
  namePlaceholder: 'مثل: أحمد محمد',
  passwordPlaceholder: '8 أحرف على الأقل',
  showPassword: 'إظهار كلمة المرور',
  hidePassword: 'إخفاء كلمة المرور',
  passwordStrength: 'قوة كلمة المرور:',
  strengthLabels: ['–', 'ضعيفة', 'مقبولة', 'جيدة', 'قوية'] as const,
  terms:
    'أوافق على الشروط وسياسة الخصوصية. سجلك خاص بك ولا يُشارك تفصيله مع أحد.',
  stepOf: (step: number, of: number) => `الخطوة ${step} من ${of}`,
  signInFailed: 'تعذّر تسجيل الدخول.',
  signUpFailed: 'تعذّر إنشاء الحساب.',

  // Onboarding
  startVoice: 'ابدأ التسجيل الصوتي',
  manualInstead: 'سجّل يدويًا بدلًا من ذلك',

  // Today
  prayers: 'الصلوات',
  fivePrayers: 'الصلوات الخمس',
  perfectDay: 'اليوم الكامل',
  perfectDayStreak: 'سلسلة اليوم الكامل',
  quranLevel: 'مستوى القرآن',
  endedToday: 'انتهت اليوم',
  longest: 'أطول سلسلة',
  editEntry: 'تعديل التسجيل',
  logManually: 'سجّل يدويًا',
  logByVoice: 'سجّل بصوتك',
  reachNext: (n: number) => `أكمل اليوم لتصل إلى ${n}`,
  keptToday: 'أكملت اليوم. استمر غدًا.',
  last7Days: 'آخر 7 أيام',
  soFar: 'حتى الآن',
  yesterday: 'أمس',
  recapCardBody: 'قل ما فعلت اليوم في دقيقة: السنن، الوتر، القرآن.',
  startRecap: 'ابدأ ملخص اليوم',
  quickSetHint: 'اختر حالة الصلاة، أو سجّلها بصوتك أو يدويًا.',
  notLoggedYet: 'لم تُسجَّل بعد',

  // Quick check and voice
  quickCheckHint: (prayer: string) =>
    `اضغط وقل كيف صلّيت، مثل: «صليت ${prayer} جماعة والسنة»`,
  tapToTalk: 'اضغط للتحدث',
  recording: 'جارٍ التسجيل',
  listening: 'جارٍ الاستماع…',
  pausedTapToContinue: 'متوقف · اضغط للمتابعة',
  tapMicToStart: 'اضغط على الميكروفون وابدأ الكلام',
  heardReview: 'تم · راجع ما فهمناه',
  startRecording: 'ابدأ التسجيل',
  stopRecording: 'أوقف التسجيل',
  reviewEntry: 'راجع التسجيل',
  recapSubtitle: 'قل ما فعلت اليوم بكلماتك',
  whatToSay: 'ماذا أقول؟',
  whatToSayBody:
    'اذكر الصلوات وكيف صليتها، والسنن، والوتر، وكم صفحة قرأت. لا داعي للترتيب.',
  finishRecording: 'أنهِ التسجيل وراجع ما استخرجه التطبيق',
  typeInstead: 'أو اكتب ما فعلت',
  typePlaceholder: 'مثل: صليت الظهر جماعة والسنتين، وقرأت خمس صفحات…',
  speechUnavailable:
    'التعرّف على الكلام غير متاح على هذا الجهاز. اكتب ما فعلت، وسنستخرج الأعمال بالطريقة نفسها.',
  speechFailed: 'تعذّر التعرّف على الكلام. حاول مرة أخرى أو اكتب ما فعلت.',
  speechPermissionDenied:
    'لم يُسمح بالميكروفون. يمكنك كتابة ملخصك يدويًا بالطريقة نفسها.',
  /** Shown when FEATURE_VOICE is off (cut flag). */
  voiceCutOff:
    'التسجيل الصوتي غير مفعّل الآن. سجّل أعمال اليوم يدويًا كالمعتاد.',

  // Review (tally)
  reviewTitle: 'مراجعة التسجيل',
  whatYouSaid: 'ما قلته',
  transcriptTag: 'نص مكتوب',
  extracted: 'ما استخرجه التطبيق',
  actsCount: (n: number) => (n === 1 ? 'عمل واحد' : `${n} أعمال`),
  checkThis: 'تحقّق',
  excluded: 'مستبعد',
  tapToExclude: 'اضغط على أي عمل لاستبعاده قبل الاعتماد.',
  joinsTotal: (delta: string, before: number, after: number) =>
    `تُضاف ${delta} إلى ${before} نقطة سجّلتها اليوم، فيصبح مجموع اليوم ${after}.`,
  entryTotal: 'مجموع هذا التسجيل',
  approveEntry: 'اعتمد السجل واعرض بطاقة اليوم',
  nothingToReview: 'لا يوجد تسجيل لمراجعته',
  nothingToReviewBody: 'سجّل ملخص يومك بصوتك أو اكتبه، ثم راجع ما فهمناه هنا.',
  nothingUnderstood:
    'لم نتعرّف على أعمال في هذا التسجيل. جرّب صياغة أخرى أو سجّل يدويًا.',

  // Manual check
  manualSubtitle: 'سجّل تفاصيل يومك يدويًا. النقاط نفسها في التسجيل الصوتي.',
  dayCompletion: 'اكتمال اليوم',
  actsLogged: (done: number, total: number, points: number, ceiling: number) =>
    `${done} من ${total} عملًا مسجّلًا · ${points} من ${ceiling} نقطة`,
  nightSection: 'قيام الليل والوتر',
  nightNote:
    'تُحتسب النقاط كاملة عند التخطيط للعمل مسبقًا، وبقيمة أقل إذا أُنجز من دون تخطيط. وإذا خطّطت له ولم تُنجزه تُخصم نقاط.',
  quranSection: 'القرآن والصيام',
  quranToday: 'صفحات القرآن',
  quranRule: '+1 لكل صفحة، حتى 20 صفحة في اليوم',
  addPage: 'أضف صفحة',
  removePage: 'أنقص صفحة',
  hifz: 'حفظ نصف صفحة',
  kahf: 'سورة الكهف',
  fasting: 'صيام نافلة',
  fastingHint: 'صيام التطوع اليوم',
  qadaSection: 'قضاء الفوائت',
  qadaHint: 'صلوات فائتة سابقة قضيتها اليوم، حتى 5',
  addQada: 'أضف صلاة مقضية',
  removeQada: 'أنقص صلاة مقضية',
  miscSection: 'أذكار متنوعة',
  perItem: '+1 لكل عنصر',
  manualNote:
    'الإضافات تُحتسب فقط إذا لم تفتك الصلاة. يمكنك تعديل السجل حتى منتصف الليل.',
  ofPoints: (ceiling: number) => `من ${ceiling} نقطة`,
  saveDay: 'احفظ سجل اليوم',
  saved: 'حُفظ السجل.',
  unsaved: 'تغييرات لم تُحفظ بعد',

  // Scorecard
  approvedAt: (time: string) => `اعتُمد ${time}`,
  lifetimePoints: 'إجمالي النقاط',
  vsYesterday: 'عن أمس',
  pointsToday: 'النقاط المكتسبة اليوم',
  itemsCount: (n: number) => (n === 1 ? 'بند واحد' : `${n} بنود`),
  total: 'المجموع',
  fardGross: 'الصلوات الخمس',
  sunnahAndAdhkar: 'السنن والأذكار',
  nawafil: 'النوافل',
  quran: 'القرآن',
  misc: 'أذكار متنوعة',
  fastingPart: 'الصيام',
  qadaPart: 'قضاء الفوائت',
  deduction: 'خصم',
  perfectBadge: 'شارة اليوم الكامل',
  earnedToday: 'فُتحت اليوم',
  notEarnedToday: 'لم تُفتح اليوم',
  jamaahPrayers: 'صلوات جماعة',
  sunnahAndAdhkarDone: 'السنن والأذكار',
  streaksAfterToday: 'السلاسل بعد اليوم',
  ended: 'انتهت',
  nextMilestone: (days: string, name: string) =>
    `باقي ${days} على إنجاز «${name}».`,

  // Profile
  memberSince: (month: string) => `عضو منذ ${month}`,
  dailyStreak: 'السلسلة اليومية',
  longestShort: (n: number) => `الأطول ${n}`,
  streakUnits: {
    perfect: 'أيام متتالية',
    five: 'يومًا متتاليًا',
    quran: (level: number) => `يومًا على المستوى ${level}`,
  },
  streakTotals: {
    perfect: 'يومًا كاملًا إجمالًا',
    five: 'يومًا بالخمس إجمالًا',
    quran: 'يومًا بالورد إجمالًا',
  },
  howStreaksWork: 'كيف تعمل السلاسل؟',
  howStreaks: [
    'اليوم الكامل: الخمس جماعة مع السنن والأذكار.',
    'الصلوات الخمس: تنقطع إذا فاتتك صلاة واحدة.',
    'القرآن: تستمر ما دمت تقرأ ورد مستواك الحالي.',
  ],
  quranLadder: 'سلّم القرآن',
  quranKhatmLadder: 'سلّم الجزء والختم',
  quranKhatmLadderSub: 'من الجزء إلى الختمة · حسب صفحاتك المسجّلة',
  juz1Title: 'إتمام الجزء الأول',
  juz1Desc: 'أنهِ قراءة جزء كامل',
  khatm1Title: 'الختمة الأولى',
  khatm1Desc: 'أتمّ قراءة القرآن كاملًا',
  khatm2Title: 'الختمة الثانية',
  khatm2Desc: 'أتمّ الختمة الثانية',
  streak50Title: (n: number) => `سلسلة ${n} يومًا`,
  streak50Desc: (n: number) => `حافظ على سلسلة القرآن ${n} يومًا`,
  pagesRemaining: (n: string) => `باقي ${n}`,
  done: 'تم',
  nextLevel: 'التالي',
  locked: 'مقفل',
  achievements: 'إنجازاتي',
  allAchievements: 'كل الإنجازات',
  badgesOpen: (n: number, of: number) =>
    `${n === 1 ? 'شارة واحدة مفتوحة' : n === 2 ? 'شارتان مفتوحتان' : `${n} شارات مفتوحة`} من ${of}`,
  progress: 'التقدم',
  loggedDays: 'يومًا مسجّلًا',
  quranPagesKpi: 'صفحة قرآن',
  streakRule:
    'تنتهي السلسلة إذا فات يوم. لا يوجد إيقاف مؤقت أو استثناءات، ولا تعود بعد انتهائها.',

  // Leaderboard
  leaderboardSubtitle: 'مجموع النقاط · يُحدَّث كل ليلة',
  global: 'عام',
  leaders: 'المتصدرون',
  participants: (n: number) => (n === 1 ? 'مشارك واحد' : `${n} مشاركًا`),
  you: '(أنت)',
  todayPointsByline: (level: number, points: string) =>
    `المستوى ${level} · ${points} أمس`,
  gapToNext: (gap: number, name: string, rank: number) =>
    `تحتاج إلى ${gap} ${gap === 1 ? 'نقطة' : 'نقاط'} لتتجاوز ${name} وتصعد إلى المركز ${rank}.`,
  pageOf: (page: number, of: number) => `صفحة ${page} من ${of}`,
  prevPage: 'الصفحة السابقة',
  nextPage: 'الصفحة التالية',
  leaderboardNote:
    'الترتيب حسب مجموع النقاط حتى أمس. الأسماء مختصرة، ولا يرى غيرك تفاصيل يومك.',
  hiddenFromBoard: 'أنت غير ظاهر في لوحة المتصدرين',
  hiddenFromBoardBody:
    'يظهر اسمك المختصر ومجموع نقاطك فقط. يمكنك الإخفاء متى شئت.',
  showMe: 'أظهرني في الترتيب',
  emptyBoard: 'لا يوجد مشاركون بعد.',

  // Groups
  groupsSubtitle: 'مجموعات صغيرة، والانضمام بموافقة المالك',
  active: 'نشِطة',
  quiet: 'قليلة النشاط',
  members: (n: number) =>
    n === 1
      ? 'عضو واحد'
      : n === 2
        ? 'عضوان'
        : n <= 10
          ? `${n} أعضاء`
          : `${n} عضوًا`,
  thisWeek: 'هذا الأسبوع',
  circleLeaders: 'متصدّرو المجموعة',
  circleStandings: 'ترتيب المجموعة',
  circleStandingsSub: 'مجموع النقاط حتى أمس · أسماء مختصرة',
  openCircle: 'عرض الترتيب',
  yesterdayPoints: (p: string) => `${p} أمس`,
  showMoreMembers: (n: number) => `عرض المزيد من الأعضاء (${n})`,
  hide: 'إخفاء',
  groupOptions: 'خيارات المجموعة',
  joinOrCreate: 'انضم إلى مجموعة أو أنشئ مجموعة',
  joinOrCreateSub: 'ابحث باسم المجموعة واطلب الانضمام، أو أنشئ مجموعتك',
  searchGroups: 'ابحث باسم المجموعة',
  requestJoin: 'اطلب الانضمام',
  requested: 'طُلب',
  declined: 'مرفوض',
  member: 'عضو',
  createGroup: 'أنشئ مجموعة',
  newGroupName: 'اسم المجموعة الجديدة',
  pendingRequests: (n: number) =>
    n === 1 ? 'طلب انضمام واحد' : `${n} طلبات انضمام`,
  approve: 'قبول',
  reject: 'رفض',
  requestActionFailed: 'تعذّر تنفيذ الطلب. حاول مرة أخرى.',
  leaveGroup: 'غادر المجموعة',
  groupsNote:
    'تُظهر المجموعة إجمالي النقاط ونقاط أمس فقط، ولا تُظهر تفاصيل صلاة أي عضو.',
  noGroups: 'لست في أي مجموعة بعد.',
  noResults: 'لا توجد مجموعات بهذا الاسم.',
  nameTaken: 'هذا الاسم مستخدم. اختر اسمًا آخر.',
  circleLoadFailed: 'تعذّر تحميل المجموعة.',

  // Circle goals + khatm (Depth; hidden when FEATURE_CIRCLE_GOALS is off)
  groupGoalOf: (current: number, target: number) => `${current} من ${target}`,
  groupGoalDone: 'تم الهدف',
  setGroupGoal: 'ضع هدفًا للأسبوع',
  setJamaahGoal: 'هدف صلاة جماعة',
  setDaysGoal: 'تحدّي 7 أيام',
  goalCreateFailed: 'تعذّر إنشاء الهدف.',
  khatmClaims: 'مطالبة الختمة',
  khatmClaimsSub: 'أكمل المصحف ثم طالب مكافأة الخطوات',
  khatmClaimCta: (n: number) => `طالب الختمة ${n}`,
  khatmClaimed: (n: number) => `خُتمت الختمة ${n}`,
  khatmClaimFailed: 'تعذّر مطالبة الختمة.',
  khatmXp: (xp: number) => `+${xp} خطوة`,

  // Garden (Depth; hidden when FEATURE_GARDEN is off)
  garden: 'الحديقة',
  gardenSubtitle: 'حديقتك تنمو مع أيامك النشطة، ومزاجها يعكس أسبوعك',
  gardenEntry: 'حديقتك',
  gardenEntrySub: 'مرحلة النمو · مزاج الأسبوع',
  gardenMoodThriving: 'مزدهرة',
  gardenMoodCalm: 'هادئة',
  gardenMoodWilting: 'ذابلة',
  gardenMoodResting: 'في راحة',
  gardenVitality: 'الحيوية',
  gardenStages: 'مراحل النمو',
  gardenStagesHint: 'تسع مراحل · ثلاث حالات مزاج',
  gardenWeekAvg: 'متوسط الأسبوع',
  gardenNextStage: (name: string, days: number) =>
    days <= 0
      ? `التالي: ${name}`
      : `التالي: ${name} · باقي ${days} يومًا نشطًا`,
  gardenMaxStage: 'وصلت إلى الواحة. واصل رعايتها.',
  gardenLoadFailed: 'تعذّر تحميل الحديقة.',

  // Voice (Depth; hidden when FEATURE_VOICE is off); see voiceCutOff above.

  // Quests (Depth; hidden when FEATURE_QUESTS is off)
  quests: 'التحديات',
  questsSubtitle: 'اختر تحديًا شخصيًا من عرض اليوم أو الأسبوع',
  questsEntry: 'تحديات اليوم',
  questsEntrySub: 'عرض شخصي · اختر ما يناسبك',
  questOffers: 'معروض عليك',
  questActive: 'تحدياتك',
  questCompleted: 'أُنجزت',
  questPick: 'اختَر',
  questPicked: 'مختار',
  questDone: 'أُنجز',
  questXp: (n: number) => `+${n} خطوة`,
  questEmptyOffers: 'لا عروض جديدة الآن. عد لاحقًا.',
  questEmptyActive: 'لم تختر تحديًا بعد. اختر من العرض أعلاه.',
  questDaily: 'يومي',
  questWeekly: 'أسبوعي',
  questPickLimit: 'وصلت إلى حد الاختيار لهذه الفترة.',
  questLoadFailed: 'تعذّر تحميل التحديات.',
  questTitles: {
    'quest.d.fajr_jamaah': 'فجر في جماعة',
    'quest.d.five_on_time': 'الصلوات الخمس في وقتها',
    'quest.d.morning_evening': 'أذكار الصباح والمساء',
    'quest.d.quran_5': 'خمس صفحات من القرآن',
    'quest.d.after_prayer_all': 'أذكار بعد كل الصلوات',
    'quest.d.witr': 'صلاة الوتر',
    'quest.d.one_on_time': 'صلاة واحدة في وقتها',
    'quest.w.kahf': 'قراءة سورة الكهف',
    'quest.w.fast_mon_thu': 'صيام نافلة',
    'quest.w.qada_5': 'قضاء خمس صلوات',
  } as Record<string, string>,

  // History
  ranges: { daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', yearly: 'سنوي' },
  perfectDays: 'أيام مكتملة',
  jamaah: 'جماعة',
  pagesKpi: 'صفحة',
  points: 'النقاط',
  byPrayer: 'حسب الصلاة',
  dayOfCeiling: (ceiling: number) => `نقاط اليوم ÷ ${ceiling}`,
  byWeek: 'حسب الأسبوع',
  byMonth: 'حسب الشهر',
  evening: 'المساء',
  jamaahRate: 'نسبة الجماعة',
  last8Weeks: (from: number, to: number) =>
    `آخر 8 أسابيع · من ${from}% إلى ${to}%`,
  quranPerWeek: 'صفحات القرآن أسبوعيًا',
  pagesSinceJoining: (n: number) => `${n} صفحة منذ الانضمام.`,
  todayRange: (date: string) => `اليوم · ${date}`,
  thisWeekRange: (range: string) => `هذا الأسبوع · ${range}`,
  sinceMonth: (year: string, month: string) => `${year} · منذ ${month}`,
  prevPeriod: 'الفترة السابقة',
  nextPeriod: 'الفترة التالية',
  jumpToLatest: 'العودة لأحدث فترة',

  // Prayer extras (Today accordion)
  extraSunnahBefore: 'السنة القبلية',
  extraSunnahAfter: 'السنة البعدية',
  extraPostAdhkar: 'أذكار بعد الصلاة',
  extraWaking: 'أذكار الاستيقاظ',
  extraMorning: 'أذكار الصباح',
  extraEvening: 'أذكار المساء',
  extraDuha: 'الضحى',
  notLoggedYetShort: 'لم تُسجَّل بعد',
  extrasDone: (n: number) =>
    n === 1
      ? 'عمل إضافي'
      : n === 2
        ? 'عملان إضافيان'
        : n <= 10
          ? `${n} أعمال إضافية`
          : `${n} عملًا إضافيًا`,
  progressSection: 'تقدّمك',
  heroProgress: (n: number) => `${n} من 5 صلوات اليوم`,
  heroKept: (d: number) => `حافظت اليوم · اليوم ${d}`,
  heroKeepGoing: (d: number) => `واصل: اليوم ${d}`,
  heroRest: 'يوم معفى من الصلاة. سلسلتك محفوظة.',
  heroBroken: 'فاتتك صلاة اليوم. ابدأ من جديد غدًا.',
  heroCelebrateTitle: 'أتممت الصلوات الخمس',
  heroCelebrateBody: (d: number) => `بارك الله فيك. سلسلتك: ${d}`,
  celebrateCta: 'الحمد لله',
  celebratePerfectTitle: 'يوم كامل',
  celebratePerfectBody: (n: number) =>
    `صلّيت الخمس في جماعة وأتممت يومك. سلسلة اليوم الكامل الآن ${n}.`,
  celebrateLevelTitle: (to: number) => `المستوى ${to}`,
  celebrateLevelBody: (stage: string) =>
    `تقدّمت في رحلتك: ${stage}. واصل بثبات.`,
  celebrateQuestTitle: 'أتممت تحدّيًا',
  celebrateQuestBody: (n: number) =>
    n === 1
      ? 'أُضيفت خطوات التحدّي إلى رحلتك.'
      : `أتممت ${n} تحدّيات وأُضيفت خطواتها إلى رحلتك.`,
  celebrateBadgeTitle: (name: string) => `شارة جديدة: ${name}`,
  celebrateTierTitle: (name: string) => `ارتقت شارتك: ${name}`,
  celebrateTierTag: (tier: string) => `درجة ${tier}`,
  celebrateSecretTitle: (name: string) => `كشفت شارة خفية: ${name}`,
  celebrateSecretTag: 'شارة خفية',
  celebrateDua: 'تقبّل الله منك',
  celebrateMoreTitle: (n: number) =>
    n === 1 ? 'وشارة أخرى' : n === 2 ? 'وشارتان أخريان' : `و${n} شارات أخرى`,
  celebrateMoreBody: 'تجدها كلها في صفحة الشارات.',
  tagNew: 'جديد',
  tagNear: 'قريب',
  tagEarned: 'مكتسبة',
  tagLocked: 'مقفلة',
  earnedShelf: 'شاراتك',
  earnedCount: (n: number, total: number) => `${n} من ${total} شارة`,
  badgesTitle: 'الشارات',
  badgesSub: 'كل شارة خطوة في الطريق. تُكتسب بالثبات، لا بالسرعة.',
  badgesSeeAll: 'كل الشارات',
  badgesNearest: 'الأقرب إليك',
  badgesEmpty: 'لا شارات في هذا القسم بعد.',
  badgeSecretTitle: 'شارة خفية',
  badgeSecretDesc: 'تظهر حين تكتسبها.',
  badgeXp: (n: number) => `+${n} نقطة`,
  badgeEarnedOn: (date: string) => `اكتسبتها في ${date}`,
  badgeProgress: (n: number, of: number) => `${n} من ${of}`,
  badgeRemaining: (n: number) => `باقي ${n}`,
  badgeLadderTitle: 'درجات حارس الفجر',
  badgeLadderSub: 'شارة واحدة ترتقي: ورقة ثم فضة ثم ذهب ثم نور.',
  badgeTiers: {
    leaf: 'ورقة',
    silver: 'فضة',
    gold: 'ذهب',
    noor: 'نور',
  },
  badgeGroups: {
    all: 'الكل',
    salah: 'الصلاة',
    quran: 'القرآن',
    adhkar: 'الأذكار',
    fasting: 'الصيام',
    steady: 'الثبات',
    season: 'المواسم',
    secret: 'خفية',
  },
  badgeRefs: {
    comeback: '«أحبّ الأعمال إلى الله أدومها وإن قلّ» متفق عليه',
    bardain: '«من صلّى البَردين دخل الجنة» متفق عليه',
    rawatib7: 'حديث أم حبيبة في الرواتب، رواه مسلم',
    kahf4: '«أضاء له من النور ما بين الجمعتين»',
    shawwal6: '«كان كصيام الدهر» رواه مسلم',
  },
  badges: {
    perfect7: { title: 'أسبوع كامل', desc: '7 أيام كاملة متتالية' },
    perfect30: { title: 'شهر كامل', desc: '30 يومًا كاملًا متتاليًا' },
    five40: { title: 'أربعون يومًا', desc: 'الصلوات الخمس 40 يومًا متتالية' },
    level10: { title: 'المستوى العاشر', desc: 'بلغت المستوى 10 في رحلتك' },
    active30: { title: 'ثلاثون يومًا مسجّلًا', desc: 'سجّلت يومك 30 مرة' },
    active100: { title: 'مئة يوم', desc: 'سجّلت يومك 100 مرة' },
    fajr7: { title: 'حارس الفجر', desc: 'الفجر في وقتها 7 أيام متتالية' },
    fajr40: { title: 'أربعون فجرًا', desc: 'الفجر في وقتها 40 يومًا متتالية' },
    fajr100: { title: 'مئة فجر', desc: 'الفجر في وقتها 100 يوم متتالية' },
    fajr365: { title: 'فجر العام', desc: 'الفجر في وقتها سنة كاملة' },
    bardain: {
      title: 'البَردان',
      desc: 'الفجر والعصر في وقتهما 14 يومًا متتالية',
    },
    ontime30: {
      title: 'على وقتها',
      desc: 'الصلوات الخمس في وقتها 30 يومًا متتالية',
    },
    rawatib7: {
      title: 'بيتٌ في الجنة',
      desc: 'السنن الرواتب كاملة 7 أيام متتالية',
    },
    witr30: { title: 'على وتر', desc: 'الوتر 30 ليلة' },
    qiyam10: { title: 'قيام الليل', desc: 'قيام الليل 10 ليالٍ' },
    duha7: { title: 'صلاة الأوّابين', desc: 'صلاة الضحى 7 أيام' },
    page1: { title: 'أول صفحة', desc: 'سجّلت أول صفحة من وردك' },
    juz1: { title: 'جزء كامل', desc: 'قرأت 20 صفحة مسجّلة' },
    khatm: { title: 'الختمة', desc: 'أتممت المصحف كاملًا: 604 صفحات' },
    kahf4: { title: 'نور الجمعة', desc: 'سورة الكهف يوم الجمعة 4 مرات' },
    wird30: { title: 'وردٌ لا ينقطع', desc: 'وردك من القرآن 30 يومًا متتالية' },
    adhkar7: {
      title: 'حصن اليوم',
      desc: 'أذكار الصباح والمساء 7 أيام متتالية',
    },
    adhkar40: {
      title: 'أربعون حصنًا',
      desc: 'أذكار الصباح والمساء 40 يومًا متتالية',
    },
    istighfar30: { title: 'لسانٌ مستغفر', desc: 'الاستغفار 30 يومًا' },
    tasbih40: { title: 'سبّح بحمد ربك', desc: 'التسبيح 40 يومًا' },
    monthu8: {
      title: 'الاثنين والخميس',
      desc: 'صيام الاثنين أو الخميس 8 مرات',
    },
    whiteDays: {
      title: 'الأيام البيض',
      desc: 'صيام 13 و14 و15 من شهر هجري واحد',
    },
    shawwal6: { title: 'ستٌّ من شوال', desc: 'صيام 6 أيام من شوال بعد العيد' },
    arafah: { title: 'يوم عرفة', desc: 'صيام يوم عرفة' },
    comeback: {
      title: 'عودة طيبة',
      desc: 'رجعت بعد انقطاع وسجّلت 3 أيام متتالية',
    },
    freeze1: { title: 'حكمة التجميد', desc: 'استعملت تجميدًا فحفظت سلسلتك' },
    active365: { title: 'سنة كاملة', desc: 'سجّلت يومك 365 مرة' },
    level25: { title: 'المستوى 25', desc: 'بلغت المستوى 25 في رحلتك' },
    lastTen: {
      title: 'العشر الأواخر',
      desc: 'قيام 9 ليالٍ من العشر الأواخر في رمضان',
    },
    dhulHijjah: {
      title: 'عشر ذي الحجة',
      desc: 'أذكار الصباح والمساء من 1 إلى 9 ذي الحجة',
    },
    early10: { title: 'المبكّر', desc: 'سجّلت يومك قبل الشروق 10 أيام' },
    oddNights: {
      title: 'ليالي الوتر',
      desc: 'قمت ليالي الوتر الخمس من العشر الأواخر',
    },
  },
  hijriSuffix: 'هـ',
  comma: '، ',
  countOf: (n: number, of: number) => `${n} من ${of}`,
  daysCount: (n: number) => {
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومان';
    if (n >= 3 && n <= 10) return `${n} أيام`;
    return n === 0 ? '0 يوم' : `${n} يومًا`;
  },
  // The unit alone, beside a large number.
  dayUnit: (n: number) => {
    if (n === 2) return 'يومان';
    if (n >= 3 && n <= 10) return 'أيام';
    return n >= 11 ? 'يومًا' : 'يوم';
  },
  pagesCount: (n: number) => {
    if (n === 1) return 'صفحة واحدة';
    if (n === 2) return 'صفحتان';
    return n >= 3 && n <= 10 ? `${n} صفحات` : `${n} صفحة`;
  },
  pointsCount: (n: string) => `${n} نقطة`,
  weekShort: (n: number) => `أ${n}`,
  mainNav: 'التنقل الرئيسي',
  questionMark: '؟',
  prayersLogged: (n: number) => `${n} من 5 صلوات`,
  prayerStatusLabel: (prayer: string) => `حالة صلاة ${prayer}`,
  qadaEach: 'كل صلاة +3',
  miscEach: 'كل ذكر +1',
  quranRungs: {
    1: 'صفحة كل يوم',
    2: 'صفحتان كل يوم',
    5: '5 صفحات كل يوم',
    10: '10 صفحات كل يوم',
    20: 'جزء كل يوم',
  },
  finishedToday: (amount: string) => `أتممت ${amount} اليوم`,
  todayCountOf: (n: number, of: number) => `اليوم: ${n} من ${of}`,
  prayerResults: {
    jamaah: 'جماعة',
    alone: 'منفردة',
    qada: 'قضاء',
    missed: 'فائتة',
  },
  jamaahCount: (n: number) => `${n} جماعة`,
  aloneCount: (n: number) => `${n} منفردة`,
  listAnd: (first: string, last: string) => `${first} و${last}`,
  prayedInJamaah: (prayers: string) => `${prayers} جماعة`,
  prayerMissed: (prayer: string) => `${prayer} · فاتتك`,
  prayedAlone: (prayer: string) => `${prayer} · صليتها منفردًا`,
  streakDayStates: {
    done: 'مكتمل',
    missed: 'فائت',
    today: 'لم يكتمل بعد',
    rest: 'معفى',
    none: 'لا سجل',
  },
  rankSame: 'بلا تغيير',
  rankUp: (n: number) => `صعد ${n}`,
  rankDown: (n: number) => `نزل ${n}`,
  nightActs: { qiyam: 'قيام الليل', witr: 'الوتر', wird: 'الورد' },
  plannedOptions: {
    planned_not_done: 'لم أُنجزه',
    unplanned: 'دون تخطيط',
    planned: 'بتخطيط',
  },
  plannedResults: {
    planned: 'مخطط ومنجز',
    unplanned: 'دون تخطيط',
    planned_not_done: 'خُطط ولم يُنجز',
  },
  miscAdhkar: {
    istighfar: 'الاستغفار',
    salawat: 'الصلاة على النبي ﷺ',
    tasbih: 'التسبيح',
    tahlil: 'التهليل',
    takbir: 'التكبير',
    hawqala: 'الحوقلة',
    basmala: 'البسملة',
    ayat_kursi: 'آية الكرسي',
    other: 'أذكار أخرى',
  },
  sunnahNames: {
    fajr: 'سنة الفجر',
    dhuhr_before: 'سنة الظهر القبلية',
    dhuhr_after: 'سنة الظهر البعدية',
    maghrib: 'سنة المغرب',
    isha: 'سنة العشاء',
    duha: 'صلاة الضحى',
  },
  adhkarAfter: (prayer: string) => `أذكار ${prayer}`,
  quranRead: (pages: string) => `قرآن · ${pages}`,
  perPage: '+1 لكل صفحة',
  journeyStages: {
    setting_out: 'الانطلاقة',
    the_walk: 'المسير',
    the_oasis: 'الواحة',
    green_valley: 'الوادي الأخضر',
    high_plateau: 'الهضبة',
    the_horizon: 'الأفق',
  },
  gardenStageNames: {
    seed: 'بذرة',
    sprout: 'برعم',
    seedling: 'شتلة',
    young_plant: 'نبتة',
    shrub: 'شجيرة',
    young_tree: 'شجرة صغيرة',
    fruiting_tree: 'شجرة مثمرة',
    orchard: 'بستان',
    oasis: 'واحة',
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : T extends object
        ? { [P in keyof T]: Widen<T[P]> }
        : T;

/** String-widened catalog shape so AR/EN can share one type. */
export type CopyCatalog = Widen<typeof catalogAr>;

export const fardLabelsAr: Record<FardKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export const fardStatusLabelsAr: Record<FardStatus, string> = {
  jamaah: 'جماعة',
  alone: 'منفردة',
  qada: 'قضاء',
  missed: 'فاتتني',
};
