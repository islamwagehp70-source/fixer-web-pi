// طبقة الترجمة الكاملة: عربي (المنقذ، RTL) / English (Fixer, LTR) — فصل تام بين اللغتين
// جدول واحد رئيسي ثنائي الاتجاه + حماية بالعناصر النائبة عشان الاستبدالات القصيرة متكسرش الكلمات الطويلة.
(function () {
  const KEY = "fixer_lang";
  let lang = localStorage.getItem(KEY) || "ar";
  // اللغة المخزنة هي المرجع الوحيد: شاشة الترحيب (features2.js) بتكتبها من غير ما تعدّل المتغير ده،
  // فكنا بنفضل نترجم لآخر لغة قديمة ونقلب شاشة الدخول. نزامن قبل أي ترجمة أو رسم.
  function syncLang() { const v = localStorage.getItem(KEY) === "en" ? "en" : "ar"; if (v !== lang) lang = v; return lang; }
  let applying = false;

  // [عربي, English]
  const PAIRS = [
    ["جارية", "Active"],
    ["منتهية", "Completed"],
    ["ملغية", "Cancelled"],
    ["الكل", "All"],
    ["بانتظار الدفع", "Awaiting payment"],
    ["آخر ٧ أيام", "Last 7 days"],
    ["مفيش طلبات جارية", "No active orders"],
    ["مفيش طلبات منتهية", "No completed orders"],
    ["مفيش طلبات ملغية", "No cancelled orders"],
    ["مفيش طلبات", "No orders"],
    ["مفيش طلبات بانتظار الدفع في آخر ٧ أيام", "No orders awaiting payment in the last 7 days"],
    ["طلب خدمة جديدة (مدفوعة)", "New paid service request"],
    ["ضمان المُنقذ", "Fixer guarantee"],
    ["🛡️ المشكلة رجعت", "🛡️ The problem is back"],
    ["🛡️ طلبت الزيارة التانية المجانية. الفني والإدارة وصلهم الطلب.", "🛡️ You requested the free second visit. The provider and the admins have your request."],
    ["اتسجل طلب الزيارة التانية المجانية 🛡️ والفني اتبلّغ", "Free second visit requested 🛡️ and the provider has been notified"],
    ["ما اتسجلش. تأكد من النت وجرّب تاني.", "Not saved. Check your connection and try again."],
    ["ما اتسجلش. ممكن المهلة خلصت أو الطلب ده اتطلب عليه قبل كده.", "Not saved. The 48 hours may have passed, or this order was already claimed."],
    ["🛡️ ضمان المُنقذ: المشكلة رجعت، وبطلب الزيارة التانية المجانية.", "🛡️ Fixer guarantee: the problem is back, and I am requesting the free second visit."],
    ["العميل طلب الزيارة التانية المجانية (المشكلة رجعت).", "The client requested the free second visit (the problem came back)."],
    ["وضع داكن", "Dark mode"],
    ["الثيمات", "Themes"],
    ["تبديل الوضع الداكن / الفاتح", "Toggle dark / light mode"],
    ["تبديل لون الثيم (كحلي / بنفسجي)", "Switch colour theme (navy / purple)"],
    ["⏳ جارٍ تسجيل الدخول…", "⏳ Signing in…"],
    ["لسه بنكمّل تسجيل الدخول… ثواني", "Still signing you in… a few seconds"],
    ["تسجيل الدخول اتأخر. اضغط تاني للمحاولة", "Sign-in is taking too long. Tap to try again"],
    ["السيرفر مردّش. تأكد من النت وحاول تاني", "The server did not respond. Check your connection and try again"],
    ["عاملات نظافة", "Cleaning Workers"],
    ["صيانة أجهزة كهربائية", "Appliance Repair"],
    ["تنظيف واجهات وزجاج", "Facade & Window Cleaning"],
    ["سباك طوارئ ٢٤ ساعة", "24h Emergency Plumber"],
    ["كهربائي طوارئ ٢٤ ساعة", "24h Emergency Electrician"],
    ["نقل وتركيب عفش", "Moving & Furniture Assembly"],
    ["تنظيف سجاد وموكيت", "Carpet Cleaning"],
    ["غسيل سيارات منزلي", "Home Car Wash"],
    ["زجاج وألوميتال", "Glass & Aluminum"],
    ["تنظيف خزانات", "Water Tank Cleaning"],
    ["دهانات وديكور", "Painting & Decor"],
    ["تكييف وتبريد", "AC & Cooling"],
    ["صيانة حدائق", "Garden Maintenance"],
    ["مكافحة حشرات", "Pest Control"],
    ["نجار أقفال", "Locksmith"],
    ["👋 أهلاً بيك في المُنقذ", "👋 Welcome to Fixer"],
    ["تم بدء التواصل مع الطرف التاني. افتح الشات لتفاصيل الطلب", "Contact has started with the other party. Open the chat for order details"],
    ["💬 رسالة جديدة", "💬 New message"],
    ["عندك رسالة جديدة في الشات", "You have a new message in the chat"],
    ["سباكة", "Plumbing"],
    ["كهرباء", "Electrical"],
    ["نجارة", "Carpentry"],
    ["خدمات منزلية موثوقة — الدفع بعملة Pi", "Trusted home services — pay in Pi"],
    ["π تسجيل الدخول بحساب Pi", "π Sign in with Pi"],
    ["🧪 دخول وضع العرض (للتجربة فقط)", "🧪 Enter demo mode (testing only)"],
    ["📷 تغيير الصورة", "📷 Change photo"],
    ["اتحفظت الصورة ✅", "Photo saved ✅"],
    ["مشكلة في حفظ الصورة", "Couldn't save the photo"],
    ["الصورة مش واضحة، جرب صورة تانية", "Unreadable image, try another one"],
    ["الدخول بحساب Pi فقط — مفيش إيميل أو باسورد.", "Pi account sign-in only — no email or password."],
    ["هيفتح Pi Browser يأكد هويتك.", "Pi Browser will verify your identity."],
    ["وضع العرض بيستخدم بيانات تجريبية محلية وبيشتغل بره Pi Browser للتطوير.", "Demo mode uses local mock data and works outside Pi Browser."],
    ["🧪 وضع العرض التجريبي — البيانات مش حقيقية", "🧪 Demo mode — data is not real"],
    ["اختار الخدمة اللي محتاجها", "Pick the service you need"],
    ["يبدأ من ", "From "],
    ["الخدمات", "Services"],
    ["الطلبات الواردة", "Incoming"],
    ["طلباتي", "My Orders"],
    ["الإشعارات", "Notifications"],
    ["الإدارة", "Admin"],
    ["حسابي", "My Account"],
    ["→ رجوع للخدمات", "← Back to services"],
    ["→ رجوع لطلباتي", "← Back to my orders"],
    ["جارٍ التحميل…", "Loading…"],
    ["مفيش فنيين متاحين للخدمة دي حاليا", "No technicians available for this service right now"],
    ["متاح دلوقتي", "Available now"],
    ["مش متاح", "Unavailable"],
    [" طلب مكتمل", " completed jobs"],
    ["لسه مفيش طلبات — اطلب أول خدمة من الصفحة الرئيسية", "No orders yet — request your first service from home"],
    ["✅ مدفوع بـ Pi", "✅ Paid with Pi"],
    ["⏳ في انتظار الدفع بـ Pi", "⏳ Awaiting payment in Pi"],
    ["تعليم الكل كمقروء", "Mark all as read"],
    ["تم تعليم رسائل الشات كمقروء ✅", "Chat messages marked as read ✅"],
    ["مش قادر أعلّم الرسائل كمقروءة دلوقتي", "Could not mark the messages as read right now"],
    ["التفاصيل", "Details"],
    ["— تفاصيل الطلب", "— Order details"],
    ["الطلب مش موجود", "Order not found"],
    ["سعر الخدمة", "Service price"],
    ["عمولة التطبيق", "App commission"],
    ["صافي الفني", "Technician net"],
    ["العنوان بالتفصيل", "Full address"],
    ["رقم تليفون للتواصل", "Contact phone"],
    ["ملاحظات للفني (اختياري)", "Notes for the technician (optional)"],
    ["📷 صورة المشكلة (اختياري)", "📷 Problem photo (optional)"],
    ["الصورة بتتصغّر وبتظهر للفني بتاع الطلب بس، عشان يجي مجهّز.", "The photo is resized and shown only to the technician of this order, so he comes prepared."],
    ["اشرح المشكلة أو المطلوب…", "Describe the issue or what's needed…"],
    ["الشارع، العمارة، الدور…", "Street, building, floor…"],
    ["π اطلب وادفع", "π Request & pay"],
    ["اطلب بدون دفع دلوقتي", "Request now, pay later"],
    ["إلغاء الطلب", "Cancel order"],
    ["إلغاء", "Cancel"],
    ["اطلب", "Request"],
    ["الفني", "Technician"],
    ["فني", "Technician"],
    ["اكتب العنوان ورقم التليفون", "Enter the address and phone number"],
    ["اتبعت الطلب للفني — هتدفع بـ Pi لما يخلص", "Request sent — you'll pay in Pi when the job is done"],
    ["تم الدفع بـ Pi بنجاح ✅", "Paid with Pi successfully ✅"],
    ["الدفع اتلغى — الطلب محفوظ وتقدر تدفع بعدين", "Payment cancelled — the order is saved and you can pay later"],
    ["الدفع بـ Pi بيشتغل من جوه Pi Browser — الطلب اتحفظ", "Pi payments work inside Pi Browser — order saved"],
    ["حصل خطأ في الدفع — الطلب اتحفظ", "Payment error — order saved"],
    ["افتح التطبيق من جوه Pi Browser", "Open the app inside Pi Browser"],
    ["فشل تسجيل الدخول: ", "Sign-in failed: "],
    ["الصفحة دي للأدمن بس", "Admins only"],
    ["لوحة الإدارة", "Admin Dashboard"],
    ["كل الطلبات", "All orders"],
    ["قيد الانتظار", "Pending"],
    ["جارٍ التنفيذ", "In progress"],
    ["مكتمل", "Completed"],
    ["ملغية", "Cancelled"],
    ["مدفوع", "Paid"],
    ["عمولات محصلة", "Collected commission"],
    ["نسبة العمولة", "Commission rate"],
    ["حفظ النسبة", "Save rate"],
    ["بتتطبق على الطلبات الجديدة بس. الافتراضي 5% زي ما اتفقنا.", "Applies to new orders only. Default is 5% as agreed."],
    ["آخر الطلبات", "Latest orders"],
    ["مفيش طلبات", "No orders"],
    ["عمولة ", "commission "],
    ["غير مدفوع", "Unpaid"],
    ["النسبة لازم تكون بين 0 و 50", "The rate must be between 0 and 50"],
    ["اتحفظت النسبة ✅", "Rate saved ✅"],
    ["فشل الحفظ: ", "Save failed: "],
    ["الطلبات الواردة ليك كفني", "Incoming orders for you as a technician"],
    ["مفيش طلبات واردة لحسابك حاليا", "No incoming orders for your account right now"],
    ["تليفون العميل:", "Client phone:"],
    ["ملاحظات: ", "Notes: "],
    ["ملاحظات", "Notes"],
    ["عميل", "Client"],
    ["✅ العميل دفع بـ Pi", "✅ Client paid with Pi"],
    ["صافيك ", "Your net "],
    ["قبول الطلب", "Accept"],
    ["تم الإتمام", "Mark done"],
    ["اعتذار", "Decline"],
    ["قبلت الطلب ✅", "Order accepted ✅"],
    ["اتسجل إن الشغل خلص — في انتظار دفع العميل", "Marked as done — waiting for the client to pay"],
    ["اتعتذر عن الطلب", "Order declined"],
    ["الدفع اتلغى", "Payment cancelled"],
    ["الدفع بـ Pi بيشتغل من جوه Pi Browser", "Pi payments work inside Pi Browser"],
    ["اتلغى الطلب", "Order cancelled"],
    ["العنوان", "Address"],
    ["التليفون", "Phone"],
    ["التاريخ", "Date"],
    ["السعر", "Price"],
    ["الدفع", "Payment"],
    ["⏳ لسه مدفعتش", "⏳ Not paid yet"],
    ["⏳ في انتظار دفع العميل", "⏳ Waiting for the client to pay"],
    ["✖ لا يوجد دفع (الطلب ملغي)", "✖ No payment (order cancelled)"],
    ["π ادفع ", "π Pay "],
    ["مفيش إشعارات", "No notifications"],
    ["اسم المستخدم في Pi", "Pi username"],
    ["الاسم بالكامل", "Full name"],
    ["حفظ", "Save"],
    ["✏️ تعديل", "✏️ Edit"],
    ["π ادفع دلوقتي", "π Pay now"],
    ["اتحفظ ✅", "Saved ✅"],
    ["FIXER", "Fixer"],
    ["الرئيسية", "Home"],
    ["الشات مع الفنيين", "Chats with technicians"],
    ["الشات", "Chats"],
    ["مفيش محادثات لسه — اطلب خدمة الأول من الصفحة الرئيسية", "No conversations yet — request a service from home first"],
    ["💬 فتح الشات — لتفاصيل العنوان وشرح الطلب", "💬 Open chat — for address details and request info"],
    ["🕑 سجل حالة الطلب", "🕑 Order status history"],
    ["الحالة الحالية", "Current status"],
    ["قادم", "Upcoming"],
    ["وضع العرض التجريبي — Pi SDK غير متاح أو demo=1", "Demo mode — Pi SDK unavailable or demo=1"],
    ["أكمل طلب", "Complete request"],
    ["إرسال الاستغاثة", "Send SOS"],
    ["اتبعتت الاستغاثة لأقرب فني متاح 🚨", "SOS sent to the nearest available technician 🚨"],
    ["استبدل الآن", "Redeem now"],
    ["استغاثة عاجلة", "Urgent SOS"],
    ["اطلب مساعدة فورية في الحالات الطارئة", "Request immediate help in emergencies"],
    ["اقترح خدمة", "Suggest a service"],
    ["اكسب واكسب نقاط", "Earn rewards & points"],
    ["المكافآت ونقاطي", "Rewards & my points"],
    ["المكافآت", "Rewards"],
    ["دعوة صديق", "Invite a friend"],
    ["شات مع الفني", "Chat with technician"],
    ["قيّم 5 نجوم", "Rate 5 stars"],
    ["مش لاقيها؟ قولنا", "Can't find it? Tell us"],
    ["مفيش فنيين قريبين حاليا", "No nearby technicians right now"],
    ["مفيش فنيين متاحين دلوقتي — جرب بعد شوية", "No technicians available now — try again later"],
    ["منقذ قريب — أقرب الفنيين إليك", "Nearby Fixers — the closest technicians to you"],
    ["نقاطي", "My points"],
    ["نقطة", "points"],
    ["وصف سريع (اختياري)", "Quick description (optional)"],
    ["→ رجوع", "← Back"],
    ["المحفظة", "Wallet"],
    ["طلبات جديدة", "New requests"],
    ["طلباتي الجارية", "My active jobs"],
    ["الجارية", "Active"],
    ["أرباح الأسبوع", "This week's earnings"],
    ["شغلي", "My jobs"],
    ["التوثيق", "Verification"],
    ["خدماتي", "My Services"],
    ["أضف خدماتك", "Add your services"],
    ["الشات مع العملاء", "Chat with clients"],
    ["مفيش محادثات لسه — هتظهر هنا أول ما يوصلك طلب", "No chats yet - they appear here when a request arrives"],
    ["لسه مضفتش خدمات", "No services added yet"],
    ["اختار الخدمات اللي بتقدمها عشان العملاء يلاقوك في البحث", "Pick the services you offer so clients can find you in search"],
    ["اختار الخدمات اللي بتقدمها", "Pick the services you offer"],
    ["إضافة خدمة", "Add service"],
    ["إضافة المحدد", "Add selected"],
    ["ضفت كل الخدمات المتاحة ✅", "You added every available service ✅"],
    [" من خدماتك؟", " from your services?"],
    ["تحذف ", "Remove "],
    ["اتحذفت ✅", "Removed ✅"],
    ["اتضافت ✅", "Added ✅"],
    ["رجوع", "Back"],
    ["حذف", "Delete"],
    ["لوحة الفني", "Provider dashboard"],
    ["حالة الاتصال", "Availability"],
    ["متاح لاستقبال طلبات", "Online, receiving jobs"],
    ["غير متاح حالياً", "Offline now"],
    ["فتح لوحة الإدارة", "Open admin dashboard"],
    ["فوري", "Now"],
    ["إرسال الاقتراح", "Send suggestion"],
    ["اقترح إضافة خدمة", "Suggest a new service"],
    ["اسم الخدمة", "Service name"],
    ["اكتب اسم الخدمة", "Type the service name"],
    ["وصف قصير", "Short description"],
    ["وصلنا اقتراحك ✅ شكراً", "Suggestion received ✅ Thanks"],
    ["اتحفظ محلي عندك — هيوصلنا أول ما الصلاحيات تتفعل", "Saved locally — will reach us once permissions are on"],
    ["اختر عدد النجوم", "Choose a star rating"],
    ["إرسال التقييم", "Submit rating"],
    ["شكراً! وصل تقييمك ✅", "Thanks! Rating received ✅"],
    ["قيّم الفني", "Rate the technician"],
    ["تقييمك", "Your rating"],
    ["فشل حفظ التقييم:", "Rating save failed:"],
    ["كل المدفوعات بتتم جوه Pi وبتوثق على البلوكتشين.", "All payments happen inside Pi and are recorded on-chain."],
    ["محفظتي", "My wallet"],
    ["مدفوعاتي بـ Pi", "My Pi payments"],
    ["عدد الطلبات المدفوعة", "Paid orders count"],
    ["المُنقذ", "Fixer"],
    ["طلب جديد", "New order"],
    ["راجع تفاصيل الطلب", "Review order details"],
    ["تأكيد الدفع", "Payment confirmation"],
    ["تم تأكيد الدفع", "Payment confirmed"],
    ["تحديث الطلب", "Order update"],
    ["تم تحديث حالة طلبك", "Your order status was updated"],
    ["نسبة غير صالحة", "Invalid rate"],
    ["الخدمة المطلوبة", "Needed service"],
    ["اشرح الطارئ باختصار…", "Briefly describe the emergency…"],
    ["كم", "km"],
    ["متاح", "Available"],
    ["احجز", "Book"],
    ["تقدر تستبدل النقاط بخصومات قريبًا", "You'll be able to redeem points for discounts soon"],
    ["الاستبدال هيتفعل قريبًا 🎁", "Redemption is coming soon 🎁"],
    ["مرحبًا! أنا في طريقي إليك 👋", "Hi! I'm on my way to you 👋"],
    ["هوصل خلال 8 دقايق تقريبًا", "I'll arrive in about 8 minutes"],
    ["→ رجوع للطلب", "← Back to order"],
    ["متصل الآن", "Online now"],
    ["الموقع الحالي — يصل خلال 8 دقائق تقريبًا", "Current location — arriving in about 8 minutes"],
    ["اكتب رسالتك…", "Type your message…"],
    ["تمام، شكرًا لك 🙏", "Okay, thank you 🙏"],
    ["شارك موقعك الجغرافي", "Share your location"],
    ["عشان نحسب المسافة بينك وبين مقدم الخدمة ونرشحلك أقرب فني ليك. موقعك بيفضل على جهازك بس ومش بيترفع لأي سيرفر.", "So we can calculate the distance between you and the service provider and suggest the nearest technician. Your location stays on your device only."],
    ["السماح بمشاركة الموقع", "Allow location access"],
    ["لاحقًا", "Later"],
    ["فني المُنقذ", "FIXER technician"],
    ["مرحبًا بك في المُنقذ", "Welcome to FIXER"],
    ["منصتك الشاملة للعثور على مزوّدي خدمات منزلية موثوقين بالقرب منك", "Your one-stop platform for trusted home-service providers near you"],
    ["التالي", "Next"],
    ["اختر نوع الحساب", "Choose account type"],
    ["اختر نوع الحساب الذي يناسبك", "Pick the account type that suits you"],
    ["اطلب الخدمات المنزلية بسهولة", "Request home services easily"],
    ["مقدم خدمة", "Provider"],
    ["قدم خدماتك واكسب المزيد", "Offer your services and earn more"],
    ["حي الأربعين، السويس", "Arbaeen, Suez"],
    ["فيصل، السويس", "Faisal, Suez"],
    ["النهارده 6 م", "Today 6 PM"],
    ["الجناين، السويس", "Ganayen, Suez"],
    ["بكرة 10 ص", "Tomorrow 10 AM"],
    ["تقييمي", "My rating"],
    ["عاجل", "URGENT"],
    ["قبول", "Accept"],
    ["مفيش طلبات جديدة دلوقتي", "No new requests right now"],
    ["العميل في الانتظار", "Client is waiting"],
    ["بدء العمل", "Start job"],
    ["إنهاء", "Complete"],
    ["لسه ماعندكش طلبات مقبولة", "No accepted jobs yet"],
    ["حالة التوثيق", "Verification"],
    ["موثق", "Verified"],
    ["قيد المراجعة", "Under review"],
    ["التخصصات", "Specialties"],
    ["رفع مستندات التوثيق", "Upload verification documents"],
    ["طلبات مكتملة مدفوعة", "Paid completed jobs"],
    ["الإجمالي", "Gross"],
    ["إجمالي", "Gross"],
    ["الصافي", "Net"],
    ["التسوية يدوية من الإدارة حالياً", "Manual settlement by admin for now"],
    ["وضع تجريبي", "demo"],
    ["تقييماتي", "My ratings"],
    ["لسه مفيش تقييمات", "No ratings yet"],
    ["من غير تقييم", "No ratings yet"],
    ["التقييمات دي تجريبية لحد ما تدفق التقييم الحقيقي يتفعل", "These ratings are mock until the real rating flow ships"],
    ["سجل الشغل", "Job history"],
    ["مدفوع ✓", "Paid ✓"],
    ["لسه مفيش شغل مكتمل", "No completed jobs yet"],
    ["مستندات التوثيق", "Verification documents"],
    ["بطاقة رقم قومي + صورة شخصية + شهادة مهارة (لو موجودة).", "National ID + personal photo + skill certificate (if any)."],
    ["الرفع الحقيقي للمستندات محتاج Firebase Storage — هيتفعل مع قواعد الأدمن. حالياً الطلب بيتسجل كـ قيد المراجعة.", "Real document upload needs Firebase Storage — activates with admin rules. For now your request is recorded as under review."],
    ["إرسال طلب التوثيق", "Submit verification request"],
    ["اتسجل طلبك — قيد المراجعة ✅", "Request recorded — under review ✅"],
    ["مثال: صيانة سخانات", "e.g. Heater repair"],
    ["ايه اللي محتاجه بالظبط؟", "What do you need exactly?"],
    ["تعليق اختياري", "Optional comment"],
    ["اختار عدد النجوم", "Pick the stars"],
    ["فشل حفظ التقييم: ", "Rating save failed: "],
    ["العميل", "Client"],
    ["شات تجريبي محلي", "Local demo chat"],
    ["شات مباشر", "Live chat"],
    ["ابدأ المحادثة 👋", "Start the conversation 👋"],
    ["الشات المباشر محتاج قواعد Firestore بتاعة الشات تتفعل", "Live chat needs the chat Firestore rules enabled"],
    ["الشات غير متاح حالياً", "Chat unavailable right now"],
    ["الرسالة ما اتبعتتش: ", "Message not sent: "],
    ["تصميم داخلي وديكور", "Interior Design"],
    ["صيانة مصاعد", "Elevator Maintenance"],
    ["كاميرات مراقبة", "Security Cameras"],
    ["عزل وإصلاح أسطح", "Roofing & Waterproofing"],
    ["صيانة حمامات سباحة", "Pool Maintenance"],
    ["تركيب وصيانة باركيه", "Parquet Flooring"],
    ["استغاثة عاجلة", "URGENT"],
    ["اقترح خدمة", "Suggest"],
    ["مش لاقيها؟ قولنا", "Missing one? Tell us"],
    ["إرسال الاستغاثة", "Send urgent request"],
    ["مفيش فنيين متاحين دلوقتي — جرب بعد شوية", "No technicians available right now — try again soon"],
    ["اتبعتت الاستغاثة لأقرب فني متاح 🚨", "Urgent request sent to the nearest available technician 🚨"],
    ["منقذ قريب — أقرب الفنيين إليك", "Nearest rescuers to you"],
    ["أكمل طلب", "Complete an order"],
    ["نقطة", "pts"],
    ["اكسب واكسب نقاط", "Earn more points"],
    ["فوري", "ASAP"],
    ["طلبات جديدة", "New"],
    ["طلباتي", "My jobs"],
    ["حسابي", "Account"],
    ["قبلت الطلب ✅", "Request accepted ✅"],
    ["عمولة التطبيق", "App fee"],
    ["اقترح إضافة خدمة", "Suggest a service"],
    ["اكتب اسم الخدمة", "Write the service name"],
    ["الإدارة", "Administration"],
    ["فتح لوحة الإدارة", "Open admin panel"],
    ["عدد الطلبات المدفوعة", "Paid orders"],
    ["كل المدفوعات بتتم جوه Pi وبتوثق على البلوكتشين.", "All payments go through Pi and are recorded on-chain."],
    ["جارٍ التنفيذ", "In Progress"],
    ["نوع الحساب", "Account type"],
    ["مقدم خدمة 🧰", "Provider 🧰"],
    ["عميل 👤", "Client 👤"],
    ["🔄 تبديل نوع الحساب (عميل / مقدم خدمة)", "🔄 Switch account type (Client / Provider)"],
    ["تبديل الوضع الداكن", "Toggle dark mode"],
  ];
  // عربي ← إنجليزي: الأطول أولاً حسب النص العربي
  const TO_EN = PAIRS.slice().sort((a, b) => b[0].length - a[0].length);
  // إنجليزي ← عربي: [English, عربي] مرتبة بالأطول أولاً حسب النص الإنجليزي
  const TO_AR = PAIRS.map(p => [p[1], p[0]]).sort((a, b) => b[0].length - a[0].length || b[1].length - a[1].length);

  // استبدال محمي: كل مقطع مترجم بيتحول لعنصر نائب عشان القواعد الأقصر متلمسوش تاني
  function translate(s, pairs) {
    const holds = [];
    let out = s;
    for (const [from, to] of pairs) {
      if (out.indexOf(from) < 0) continue;
      out = out.split(from).join("\u0001" + (holds.push(to) - 1) + "\u0002");
    }
    return out.replace(/\u0001(\d+)\u0002/g, (_, i) => holds[+i]);
  }
  function toEn(s) {
    return translate(s, TO_EN).split("المُنقذ").join("Fixer").split("المنقذ").join("Fixer");
  }
  function toAr(s) {
    return translate(s, TO_AR).split("Fixer").join("المنقذ").split("FIXER").join("المنقذ");
  }

  // اسم المستخدم (@...) بيانات مش واجهة: ما يتترجمش (كان "demo_user" بيتحول لـ "وضع تجريبي_user")
  function isUserData(node) {
    if (/^\s*@/.test(node.textContent)) return true;
    const p = node.parentElement;
    return !!(p && p.closest && p.closest("#user-chip"));
  }
  // عناوين/وصف بالشكل "عربي / English": نختار الجزء المناسب للغة الحالية
  function pickLang(v) {
    const m = /^(.*?)\s+\/\s+(.*)$/.exec(v);
    if (m && /[\u0600-\u06FF]/.test(m[1]) && !/[\u0600-\u06FF]/.test(m[2])) return lang === "ar" ? m[1] : m[2];
    return lang === "en" ? toEn(v) : toAr(v);
  }
  function applyToNode(node) {
    if (isUserData(node)) return;
    if (node.__i18nOrig === undefined) node.__i18nOrig = node.textContent;
    const t = lang === "en" ? toEn(node.__i18nOrig) : toAr(node.__i18nOrig);
    if (node.textContent !== t) node.textContent = t;
  }

  function walk(root) {
    syncLang();
    if (!root) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.textContent.trim()) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement;
        if (p && (p.tagName === "SCRIPT" || p.tagName === "STYLE")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(applyToNode);
    root.querySelectorAll("[title],[aria-label],img[alt]").forEach(el => {
      if (el.id === "lang-switch") return;
      el.__i18nA = el.__i18nA || {};
      ["title", "aria-label", "alt"].forEach(a => {
        if (!el.hasAttribute(a)) return;
        if (el.__i18nA[a] === undefined) el.__i18nA[a] = el.getAttribute(a);
        const v = pickLang(el.__i18nA[a]);
        if (el.getAttribute(a) !== v) el.setAttribute(a, v);
      });
    });
    // قيم الحقول المقفولة (للعرض فقط) زي نوع الحساب: value مش نص عادي فالـ TreeWalker مش بيشوفها
    root.querySelectorAll("input[disabled],input[readonly]").forEach(el => {
      if (el.type === "password" || /^\s*@/.test(el.value)) return;
      if (el.__i18nV === undefined) el.__i18nV = el.value;
      const v = pickLang(el.__i18nV);
      if (el.value !== v) el.value = v;
    });
    root.querySelectorAll("[placeholder]").forEach(el => {
      if (el.__i18nPh === undefined) el.__i18nPh = el.getAttribute("placeholder");
      const ph = lang === "en" ? toEn(el.__i18nPh) : toAr(el.__i18nPh);
      if (el.getAttribute("placeholder") !== ph) el.setAttribute("placeholder", ph);
    });
  }

  function applyAll() {
    syncLang();
    if (applying) return;
    applying = true;
    try {
      document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      document.documentElement.setAttribute("lang", lang);
      document.title = lang === "ar"
        ? "المنقذ × Pi — خدمات منزلية بعملة Pi"
        : "Fixer × Pi — home services paid in Pi";
      walk(document.getElementById("app"));
      walk(document.getElementById("toast"));
      walk(document.getElementById("modal"));
      const btn = document.getElementById("lang-switch");
      if (btn) btn.textContent = lang === "ar" ? "EN" : "عربي"; btn.setAttribute("aria-label", lang === "ar" ? "English" : "العربية");
    } finally {
      applying = false;
    }
  }

  // لما اللغة تتغير نعيد رسم الشاشة الحالية من الأول (كل النصوص اللي بتتولد بـ t() بتتجدد)
  // بدل ما نكتفي باستبدال نصوص جاهزة، وده اللي كان بيسيب جمل نص عربي ونص إنجليزي
  function rerender() {
    syncLang();
    try {
      if (typeof App === "undefined") return;
      const bd = document.getElementById("modal-backdrop");
      if (bd && !bd.classList.contains("hidden") && typeof closeModal === "function") closeModal();
      // شاشات اختيار نوع الحساب وإذن الموقع بتتبني وقت التشغيل: نعيد بناءها باللغة الجديدة
      const roleEl = document.querySelector(".fx2-role"), locEl = document.querySelector(".fx2-loc");
      if (roleEl && window.FX2 && typeof FX2.changeRole === "function") { roleEl.remove(); FX2.changeRole(); return; }
      if (locEl && window.FX2 && typeof FX2.backToLocation === "function") { locEl.remove(); FX2.backToLocation(); return; }
      const top = document.getElementById("topbar");
      if (App.user && top && !top.classList.contains("hidden") && typeof App.renderShell === "function") {
        const stack = (App._backStack || []).slice();
        App.renderShell();
        App._backStack = stack;
        App.go(App.route || "home", App.routeArg, true);
      } else if (document.querySelector(".login-wrap") && typeof App.renderLogin === "function") {
        App.renderLogin();
      }
    } catch (e) { /* لو فشلت إعادة الرسم، الاستبدال العادي يكمل */ }
  }

  function ensureButton() {
    if (document.getElementById("lang-switch")) return;
    if (!document.getElementById("lang-switch-style")) {
      const st = document.createElement("style");
      st.id = "lang-switch-style";
      st.textContent = `#lang-switch{position:fixed;bottom:84px;inset-inline-end:12px;z-index:250;border:none;cursor:pointer;background:#FFB300;color:#3A2F00;font-family:'Tajawal','Poppins',sans-serif;font-size:13px;font-weight:700;padding:8px 16px;border-radius:20px;box-shadow:0 4px 0 #BF8600;transition:transform .08s,box-shadow .08s}#lang-switch:active{transform:translateY(4px);box-shadow:0 0 0 transparent}`;
      document.head.appendChild(st);
    }
    const b = document.createElement("button");
    b.id = "lang-switch";
    b.textContent = lang === "ar" ? "EN" : "عربي"; b.setAttribute("aria-label", lang === "ar" ? "English" : "العربية");
    b.onclick = () => {
      syncLang();
      lang = lang === "ar" ? "en" : "ar";
      localStorage.setItem(KEY, lang);
      rerender();
      applyAll();
    };
    document.body.appendChild(b);
  }

  // تواريخ حسب اللغة (يستبدل fmtDate المعرفة في app.js)
  window.fmtDate = function (v) {
    try {
      const d = v && v.toDate ? v.toDate() : new Date(v);
      if (isNaN(d)) return "";
      return d.toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });
    } catch { return ""; }
  };

  let timer = null;
  const obs = new MutationObserver(() => {
    if (applying) return;
    clearTimeout(timer);
    timer = setTimeout(() => { ensureButton(); applyAll(); }, 180);
  });

  window.FixerI18n = { apply() { rerender(); applyAll(); } };

  window.addEventListener("DOMContentLoaded", () => {
    ensureButton();
    applyAll();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();
