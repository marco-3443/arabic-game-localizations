const LANG_STORAGE_KEY = 'site_lang';

const DICT = {
  ar: {
    brand_default: 'تعريب',
    nav_library: 'المكتبة الرئيسية',
    nav_methodology: 'منهجية التعريب',
    nav_suggestions: 'اقتراح مشروع',
    nav_reports: 'الإبلاغ عن مشكلة',
    nav_tickets: 'تذاكري',
    nav_admin_section: 'لوحة الإدارة',
    nav_admin_reports: 'إدارة البلاغات',
    nav_site_settings: 'إدارة الموقع',
    nav_menu: 'القائمة',
    nav_open_menu: 'فتح القائمة',
    nav_close_menu: 'إغلاق القائمة',
    patreon_support: 'ادعم استمرار تعريب',
    patreon_btn_default: 'ادعمنا على Patreon',
    role_admin: 'حساب المدير',
    role_member: 'عضو مسجل',
    sign_in_account: 'تسجيل الدخول / حسابي',
    sign_in_btn: 'تسجيل الدخول',
    sign_out: 'تسجيل الخروج',
    sign_out_short: 'خروج',
    security_badge: '🛡️ محمي بـ Rust WASM',
    maint_admin_notice: '🛠️ وضع الصيانة مُفعّل حالياً للزوار (أنت تتصفح بصلاحية المدير).',
    maint_manage_link: 'إدارة الإعدادات',
    maint_login_admin: 'تسجيل دخول الإدارة',
    welcome_continue: 'حسناً، متابعة',
    banner_details_default: 'التفاصيل',

    home_stat_total: 'الإجمالي:',
    home_stat_completed: 'مكتمل:',
    home_stat_in_progress: 'قيد التطوير:',
    home_stat_upcoming: 'قريباً:',
    home_search_placeholder: 'ابحث باسم اللعبة أو البرنامج أو المحرك أو الوسم...',
    home_filter_type: 'النوع:',
    home_filter_all: 'الكل',
    home_filter_games: 'ألعاب',
    home_filter_apps: 'برامج',
    home_filter_status: 'الحالة:',
    home_filter_all_statuses: 'كل الحالات',
    home_filter_completed: 'مكتمل 100%',
    home_filter_in_progress: 'قيد التطوير',
    home_filter_upcoming: 'قريباً',
    home_loading: 'جاري تحميل قائمة التعريبات...',
    home_empty: 'لا توجد نتائج مطابقة لبحثك حالياً.',
    home_load_error: 'تعذر تحميل بيانات الألعاب:',
    home_type_game: '🎮 لعبة',
    home_type_app: '💻 برنامج',
    home_upcoming_prep: 'قيد التحضير',
    home_upcoming_default_note: 'هذه اللعبة مدرجة ضمن قائمة التعريبات القادمة — ترقّبوا الإطلاق قريباً.',
    home_work_hours: 'مدة العمل:',
    home_official_details: 'التفاصيل الرسمية',
    home_discontinued_badge: 'تم إنهاء التعريب',
    home_pbz_lock_reason: 'تم انهاء التعريب. السبب: اللعبة طويلة جداً + اللعبة لا يملكها المطور.',
    home_status_completed: 'مكتمل',
    home_status_in_progress: 'قيد التطوير',
    home_status_upcoming: 'قريباً للتعريب',
    home_spotlight_ready: 'جاهز للتحميل والتثبيت',
    hero_download_btn: 'تحميل الملف',
    tr_translate_to_en: '🌐 ترجمة للإنجليزية',
    tr_translate_to_ar: '🌐 ترجمة للعربية',
    tr_translate: '🌐 ترجمة الاقتراح ورد المطور',
    tr_translating: 'جاري الترجمة...',
    tr_show_original: 'عرض الأصل',
    tr_translate_all_comments: '🌐 ترجمة جميع التعليقات',
    tr_translate_all: '🌐 ترجمة الكل',
    tr_translated_label: 'الترجمة:',
    tr_error: 'تعذر الاتصال بخدمة الترجمة حالياً.',

    game_back_home: '← العودة للمكتبة الرئيسية',
    game_loading: 'جاري تحميل بيانات المشروع...',
    game_not_found_title: 'تعذر العثور على المشروع',
    game_missing_id: 'لم يتم تحديد معرّف المشروع في الرابط (?id=...).',
    game_no_project_id: 'لا يوجد مشروع مسجل بالمعرّف "{id}".',
    game_no_upcoming_id: 'لا توجد لعبة قادمة مسجلة بالمعرّف "{id}".',
    game_upcoming_load_err: 'تعذر تحميل بيانات اللعبة القادمة:',
    game_load_err: 'تعذر تحميل البيانات:',
    game_desc_title: 'وصف المشروع والتعريب',
    game_features_title: 'مميزات التعريب',
    game_install_title: 'خطوات التثبيت',
    game_changelog_title: 'سجل التغييرات (Changelog)',
    game_download_btn: '⬇️ تحميل حزمة التعريب',
    game_support_patreon: '❤️ ادعمنا على Patreon',
    game_report_issue: '🛠️ الإبلاغ عن مشكلة',
    game_meta_version: 'الإصدار',
    game_meta_size: 'الحجم',
    game_meta_engine: 'المحرك',
    game_meta_updated: 'آخر تحديث',
    game_meta_progress: 'نسبة الإنجاز',
    game_meta_work_hours: 'مدة العمل',
    game_locked_title: '🔒 تم إنهاء التعريب',
    game_upcoming_locked_desc: 'التحميل والتعليقات والإبلاغ مغلقة لهذه اللعبة حتى صدور أول نسخة من التعريب.',
    game_upcoming_steam_link: 'فتح صفحة اللعبة على Steam ↗',
    game_comments_locked_title: 'التعليقات والتقييم مغلقة',
    game_comments_locked_desc: 'التعليقات والتقييم مغلقة لهذه اللعبة.',
    game_comments_paused_title: 'التعليقات والتقييم مغلقة مؤقتاً',
    game_comments_paused_desc: 'تم إيقاف التعليقات والتقييمات مؤقتاً من إعدادات إدارة الموقع.',

    comments_title: 'التقييم والتعليقات',
    comments_no_ratings: 'لا تقييمات بعد',
    comments_login_prompt: 'سجّل دخولك لإضافة تقييمك وتعليقك على التعريب.',
    comments_your_rating: 'تقييمك:',
    comments_placeholder: 'اكتب تعليقك أو رأيك حول جودة التعريب...',
    comments_submit: 'نشر التعليق',
    comments_submitting: 'جاري النشر...',
    comments_posted: '✓ تم نشر تعليقك بنجاح!',
    comments_rate_limit: 'يرجى الانتظار قليلاً قبل إرسال تعليق آخر.',
    comments_min_len: 'يجب أن لا يقل التعليق عن {n} أحرف.',
    comments_max_len: 'يجب أن لا يتجاوز التعليق {n} حرفاً.',
    comments_empty: 'لا توجد تعليقات بعد. كن أول من يشارك رأيه!',
    comments_dev_reply: '👑 رد المطور (wessam alghamdy63)',
    comments_reply_placeholder: 'اكتب رداً خاصاً/إدارياً...',
    comments_reply_btn: 'رد',
    comments_delete_btn: 'حذف',

    meth_title: '📖 منهجية التعريب والجودة الهندسية',
    meth_subtitle: 'كل مشروع تعريب في منصة تعريب يخضع لبروتوكول صارم من 5 مراحل متكاملة لضمان أعلى جودة لغوية وتقنية.',
    meth_s1_title: '1. تعريب القوائم والواجهات',
    meth_s1_desc: 'تعريب جميع القوائم، الإعدادات، أسماء الشخصيات، وسجل الأدلة بدقة مع 3 جولات تحقق متتالية.',
    meth_s2_title: '2. تعريب 100% من الحوارات',
    meth_s2_desc: 'ترجمة كافة النصوص والسيناريوهات مع حماية الوسوم البرمجية وتنفيذ 5 جولات تدقيق ومراجعة.',
    meth_s3_title: '3. ضبط الهوامش ومنع التداخل',
    meth_s3_desc: 'فحص هندسي شامل عبر 30 نقطة فحص لضمان استقامة النصوص العربية وتوافق اتجاه RTL دون تداخل.',
    meth_s4_title: '4. التدقيق اللغوي وأسلوب الشخصيات',
    meth_s4_desc: 'مراجعة الفصحى السليمة ومواءمة نبرة الحوار مع طبيعة كل شخصية وسياق القصة.',
    meth_s5_title: '5. التغليف والتوثيق الرسمي',
    meth_s5_desc: 'تصدير الحزمة النظيفة بالملفات المعدلة فقط مع دليل التركيب وفحص الحماية عبر Rust Guard.',

    sugg_title: '💡 اقتراح مشروع تعريب جديد',
    sugg_subtitle: 'اقترح لعبة أو برنامجاً لتعريبه وصوّت للمشاريع المقترحة من المجتمع.',
    sugg_login_prompt: 'سجّل دخولك لتتمكن من اقتراح لعبة جديدة أو التصويت للمقترحات.',
    sugg_paused: '💡 استقبال الاقتراحات الجديدة متوقف مؤقتاً من إدارة الموقع.',
    sugg_submit_btn: 'إرسال الاقتراح',
    sugg_votes_label: 'تصويت',
    sugg_total_label: 'إجمالي الاقتراحات:',
    sugg_filter_all: 'الكل',
    sugg_filter_pending: '⏳ قيد المراجعة',
    sugg_filter_accepted: '✅ مقبول',
    sugg_filter_in_progress: '🚀 جاري التعريب',
    sugg_filter_rejected: '❌ مرفوض',

    rep_title: '🛠️ الإبلاغ عن مشكلة أو خطأ',
    rep_subtitle: 'أرسل بلاغاً مفصلاً حول أي مشكلة نصية أو تقنية مع إمكانية إرفاق صور للمطور.',
    rep_login_prompt: 'سجّل دخولك لإرسال بلاغ جديد ومتابعة تذاكرك.',
    rep_paused: '🛠️ استقبال البلاغات الجديدة متوقف مؤقتاً من إدارة الموقع.',
    rep_submit_btn: 'إرسال البلاغ',
    rep_my_tickets_link: '💬 متابعة تذاكري السابقة',

    tkt_title: '💬 تذاكري المفتوحة',
    tkt_subtitle: 'انقر على أي تذكرة لفتح نافذة المحادثة المباشرة مع مطور التعريب ومتابعة الردود.',
    tkt_new_report_btn: '+ فتح بلاغ جديد',
    tkt_checking_session: 'جاري التحقق من الجلسة...',
    tkt_checking_sub: 'يرجى الانتظار لحظة لتحميل تذاكرك المفتوحة.',
    tkt_login_desc: 'سجّل دخولك لمتابعة حالة بلاغاتك، عرض ردود المطور، وإرسال رسائل وصور مباشرة.',
    tkt_loading: 'جاري تحميل التذاكر...',
    tkt_empty: 'لا توجد تذاكر مفتوحة حالياً',
    tkt_empty_desc: 'إذا واجهت أي مشكلة في أحد التعريبات يمكنك فتح بلاغ جديد وسيتم الرد عليك هنا.',
    tkt_choose_title: 'اختر تذكرة لعرض المحادثة',
    tkt_choose_desc: 'اضغط على أي بطاقة تذكرة من القائمة لعرض سجل المحادثة وإرسال رد أو صور.',
    tkt_last_update: 'التحديث:',
    tkt_messages_count: 'رسالة',

    auth_title: '🔐 تسجيل الدخول / إنشاء حساب',
    auth_subtitle: 'حساب واحد يتيح لك التقييم والتعليق واقتراح الألعاب وفتح تذاكر الدعم.',

    admin_title: '🛠️ إدارة البلاغات والتذاكر',
    admin_subtitle: 'مراجعة بلاغات المستخدمين، الرد عليها مباشرة، وتحديث حالتها.',

    set_badge: '👑 لوحة المدير الحصرية • معاينة حية فورية',
    set_title: '⚙️ مركز التحكم الشامل بالموقع',
    set_subtitle: 'تحكم كامل ومباشر في الهوية، الألوان، التخطيط، بطاقات الألعاب، الإعلانات، الميزات، الحماية، وألعاب قريباً للتعريب.',
    set_save_all: '💾 حفظ كافة الإعدادات',
    set_reset_all: '↺ استعادة الافتراضي',
    set_tab_1: '1. الهوية والشعار',
    set_tab_2: '2. الثيمات والألوان',
    set_tab_3: '3. التخطيط والشبكة',
    set_tab_4: '4. بطاقات الألعاب',
    set_tab_5: '5. البانر المميز',
    set_tab_6: '6. الإعلانات والترحيب',
    set_tab_7: '7. القائمة والروابط',
    set_tab_8: '8. الميزات والصيانة',
    set_tab_9: '9. الحماية والـ SEO',
    set_tab_10: '10. قريباً والنسخ الاحتياطي',
  },
  en: {
    brand_default: 'Taarib',
    nav_library: 'Library',
    nav_methodology: 'Methodology',
    nav_suggestions: 'Suggest Game',
    nav_reports: 'Report Issue',
    nav_tickets: 'My Tickets',
    nav_admin_section: 'Admin Panel',
    nav_admin_reports: 'Manage Reports',
    nav_site_settings: 'Site Settings',
    nav_menu: 'Menu',
    nav_open_menu: 'Open menu',
    nav_close_menu: 'Close menu',
    patreon_support: 'Support Taarib',
    patreon_btn_default: 'Support on Patreon',
    role_admin: 'Administrator',
    role_member: 'Member',
    sign_in_account: 'Sign In / Account',
    sign_in_btn: 'Sign In',
    sign_out: 'Sign Out',
    sign_out_short: 'Sign Out',
    security_badge: '🛡️ Protected by Rust WASM',
    maint_admin_notice: '🛠️ Maintenance mode is currently active for visitors (you are browsing as Admin).',
    maint_manage_link: 'Manage Settings',
    maint_login_admin: 'Admin Sign In',
    welcome_continue: 'Got it, Continue',
    banner_details_default: 'Details',

    home_stat_total: 'Total:',
    home_stat_completed: '100% Completed:',
    home_stat_in_progress: 'In Progress:',
    home_stat_upcoming: 'Upcoming:',
    home_search_placeholder: 'Search by game, software, engine, or tag...',
    home_filter_type: 'Type:',
    home_filter_all: 'All',
    home_filter_games: 'Games',
    home_filter_apps: 'Software',
    home_filter_status: 'Status:',
    home_filter_all_statuses: 'All Statuses',
    home_filter_completed: '100% Completed',
    home_filter_in_progress: 'In Progress',
    home_filter_upcoming: 'Upcoming',
    home_loading: 'Loading localizations catalog...',
    home_empty: 'No matching projects found.',
    home_load_error: 'Failed to load catalog:',
    home_type_game: '🎮 Game',
    home_type_app: '💻 Software',
    home_upcoming_prep: 'In Preparation',
    home_upcoming_default_note: 'Listed in upcoming Arabic localizations — stay tuned for release.',
    home_work_hours: 'Work Hours:',
    home_official_details: 'Official Details',
    home_discontinued_badge: 'Discontinued',
    home_pbz_lock_reason: 'Localization discontinued. Reason: The game is too long + the developer does not own the game.',
    home_status_completed: 'Completed',
    home_status_in_progress: 'In Progress',
    home_status_upcoming: 'Coming Soon',
    home_spotlight_ready: 'Ready for download & installation',
    hero_download_btn: 'Download File',
    tr_translate_to_en: '🌐 Translate to English',
    tr_translate_to_ar: '🌐 Translate to Arabic',
    tr_translate: '🌐 Translate',
    tr_translating: 'Translating...',
    tr_show_original: 'Show Original',
    tr_translate_all_comments: '🌐 Translate All Comments',
    tr_translate_all: '🌐 Translate All',
    tr_translated_label: 'Translation:',
    tr_error: 'Translation service unavailable right now.',

    game_back_home: '← Back to Library',
    game_loading: 'Loading project details...',
    game_not_found_title: 'Project Not Found',
    game_missing_id: 'No project ID specified in URL (?id=...).',
    game_no_project_id: 'No project found with ID "{id}".',
    game_no_upcoming_id: 'No upcoming game found with Steam ID "{id}".',
    game_upcoming_load_err: 'Failed to load upcoming game:',
    game_load_err: 'Failed to load project data:',
    game_desc_title: 'Project Description',
    game_features_title: 'Localization Features',
    game_install_title: 'Installation Steps',
    game_changelog_title: 'Changelog',
    game_download_btn: '⬇️ Download Patch',
    game_support_patreon: '❤️ Support on Patreon',
    game_report_issue: '🛠️ Report Issue',
    game_meta_version: 'Version',
    game_meta_size: 'Size',
    game_meta_engine: 'Engine',
    game_meta_updated: 'Updated',
    game_meta_progress: 'Progress',
    game_meta_work_hours: 'Work Hours',
    game_locked_title: '🔒 Localization Discontinued',
    game_upcoming_locked_desc: 'Downloads, comments, and bug reports are locked for this title until its first release.',
    game_upcoming_steam_link: 'Open Steam Store Page ↗',
    game_comments_locked_title: 'Comments & Ratings Locked',
    game_comments_locked_desc: 'Comments and ratings are disabled for this project.',
    game_comments_paused_title: 'Comments Temporarily Paused',
    game_comments_paused_desc: 'Comments and ratings are temporarily disabled by site administration.',

    comments_title: 'Ratings & Comments',
    comments_no_ratings: 'No ratings yet',
    comments_login_prompt: 'Sign in to rate and comment on this localization.',
    comments_your_rating: 'Your Rating:',
    comments_placeholder: 'Write your review or feedback on the localization quality...',
    comments_submit: 'Post Comment',
    comments_submitting: 'Posting...',
    comments_posted: '✓ Comment posted successfully!',
    comments_rate_limit: 'Please wait a moment before posting another comment.',
    comments_min_len: 'Comment must be at least {n} characters.',
    comments_max_len: 'Comment must not exceed {n} characters.',
    comments_empty: 'No comments yet. Be the first to share your thoughts!',
    comments_dev_reply: '👑 Developer Reply (wessam alghamdy63)',
    comments_reply_placeholder: 'Write an admin reply...',
    comments_reply_btn: 'Reply',
    comments_delete_btn: 'Delete',

    meth_title: '📖 Localization Methodology & Engineering Quality',
    meth_subtitle: 'Every localization project follows a strict 5-stage engineering protocol for linguistic and technical excellence.',
    meth_s1_title: '1. UI, Menus & Glossaries',
    meth_s1_desc: 'Translating all menus, settings, character names, and codex entries with 3 verification passes.',
    meth_s2_title: '2. 100% Dialogue & Script',
    meth_s2_desc: 'Translating all dialogue and narrative lines while protecting code tags across 5 verification rounds.',
    meth_s3_title: '3. Layout & 30-Point RTL Check',
    meth_s3_desc: '30-point geometric inspection to guarantee clean margins, RTL alignment, and zero text overlap.',
    meth_s4_title: '4. Arabic Proofreading & Tone',
    meth_s4_desc: 'Reviewing classical Arabic grammar and matching each character voice to the story context.',
    meth_s5_title: '5. Packaging & Rust Guard',
    meth_s5_desc: 'Exporting only modified files with installation instructions and cryptographic verification via Rust Guard.',

    sugg_title: '💡 Suggest a New Project',
    sugg_subtitle: 'Suggest a game or software for Arabic localization and vote on community requests.',
    sugg_login_prompt: 'Sign in to suggest a new project or vote on requests.',
    sugg_paused: '💡 New project suggestions are temporarily paused by site administration.',
    sugg_submit_btn: 'Submit Suggestion',
    sugg_votes_label: 'Votes',
    sugg_total_label: 'Total Suggestions:',
    sugg_filter_all: 'All',
    sugg_filter_pending: '⏳ Under Review',
    sugg_filter_accepted: '✅ Accepted',
    sugg_filter_in_progress: '🚀 In Progress',
    sugg_filter_rejected: '❌ Rejected',

    rep_title: '🛠️ Report an Issue or Bug',
    rep_subtitle: 'Submit a detailed report for any text or technical issue with optional screenshots.',
    rep_login_prompt: 'Sign in to submit a new report and track your tickets.',
    rep_paused: '🛠️ New issue reports are temporarily paused by site administration.',
    rep_submit_btn: 'Submit Report',
    rep_my_tickets_link: '💬 View My Previous Tickets',

    tkt_title: '💬 My Open Tickets',
    tkt_subtitle: 'Click any ticket to open the live chat panel with the developer and follow updates.',
    tkt_new_report_btn: '+ Open New Report',
    tkt_checking_session: 'Checking session...',
    tkt_checking_sub: 'Please wait while we load your open tickets.',
    tkt_login_desc: 'Sign in to track your report status, read developer replies, and send messages or images.',
    tkt_loading: 'Loading tickets...',
    tkt_empty: 'No open tickets yet',
    tkt_empty_desc: 'If you encounter any issue with a localization, open a new report and we will reply here.',
    tkt_choose_title: 'Select a ticket to view conversation',
    tkt_choose_desc: 'Click any ticket card from the list to view messages and send replies or images.',
    tkt_last_update: 'Updated:',
    tkt_messages_count: 'messages',

    auth_title: '🔐 Sign In / Create Account',
    auth_subtitle: 'One account lets you rate, comment, suggest projects, and open support tickets.',

    admin_title: '🛠️ Manage Reports & Tickets',
    admin_subtitle: 'Review user reports, reply directly, and update ticket statuses.',

    set_badge: '👑 Admin Exclusive • Instant Live Preview',
    set_title: '⚙️ Master Control Center',
    set_subtitle: 'Complete live control over brand identity, themes, layout, store cards, banners, features, security, and upcoming titles.',
    set_save_all: '💾 Save All Settings',
    set_reset_all: '↺ Reset Defaults',
    set_tab_1: '1. Brand & Logo',
    set_tab_2: '2. Themes & Colors',
    set_tab_3: '3. Layout & Grid',
    set_tab_4: '4. Game Cards',
    set_tab_5: '5. Hero Spotlight',
    set_tab_6: '6. Banners & Modal',
    set_tab_7: '7. Nav & Links',
    set_tab_8: '8. Features & Maint.',
    set_tab_9: '9. Security & SEO',
    set_tab_10: '10. Upcoming & Backup',
  },
};

export function getSiteLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function applyLangToDocument(lang = getSiteLang()) {
  const normalized = lang === 'en' ? 'en' : 'ar';
  const root = document.documentElement;
  root.lang = normalized;
  root.dir = normalized === 'en' ? 'ltr' : 'rtl';
  root.dataset.siteLang = normalized;
  return normalized;
}

export function setSiteLang(lang) {
  const normalized = applyLangToDocument(lang);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors
  }
  applyStaticI18n(document);
  window.dispatchEvent(new CustomEvent('agl:lang-updated', { detail: { lang: normalized } }));
  return normalized;
}

export function t(key, vars = null) {
  const lang = getSiteLang();
  let str = DICT[lang]?.[key] ?? DICT.ar[key] ?? key;
  if (vars && typeof vars === 'object') {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v ?? ''));
    }
  }
  return str;
}

export function translateStatus(status) {
  if (getSiteLang() !== 'en') return status;
  if (status === 'مكتمل') return DICT.en.home_status_completed;
  if (status === 'قيد التطوير') return DICT.en.home_status_in_progress;
  if (status === 'قريباً للتعريب') return DICT.en.home_status_upcoming;
  if (status === 'مغلق') return 'Closed';
  if (status === 'مفتوح') return 'Open';
  if (status === 'تم الرد') return 'Replied';
  if (status === 'قيد المراجعة') return 'Under Review';
  if (status === 'تم الحل') return 'Resolved';
  return status;
}

export function applyStaticI18n(root = document) {
  if (!root) return;
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });
}

applyLangToDocument(getSiteLang());
