/* 5_STACK · i18n (English / Arabic RTL)
 * Translates UI text, labels, placeholders, tooltips, and Table 3.1 messages
 * without ever altering form values, SQL enum payloads, or button handlers. */
let LANG = 'en';
try { LANG = localStorage.getItem('5s_lang') === 'ar' ? 'ar' : 'en'; } catch (e) {}
const isAr = () => LANG === 'ar';

const AR_DICT = {
  // Header, Auth & Roles
  'Log out': 'تسجيل الخروج',
  'Log in': 'تسجيل الدخول',
  'Register': 'إنشاء حساب',
  'Create account': 'إنشاء الحساب',
  'Create your account': 'أنشئ حسابك',
  'Welcome back': 'مرحباً بعودتك',
  'Customer': 'عميل',
  'Partner': 'شريك',
  'Rider': 'مندوب',
  'Admin': 'مسؤول',
  'Username': 'اسم المستخدم',
  'Password': 'كلمة المرور',
  'Show': 'إظهار',
  'Hide': 'إخفاء',
  'First name': 'الاسم الأول',
  'Last name': 'الاسم الأخير',
  'Email': 'البريد الإلكتروني',
  'Date of birth': 'تاريخ الميلاد',
  'Phone': 'رقم الهاتف',
  '11 digits': '11 رقماً',
  'Vehicle': 'المركبة',
  'Motorcycle': 'دراجة نارية',
  'Bicycle': 'دراجة هوائية',
  'Car': 'سيارة',
  'Plate number': 'رقم اللوحة',
  'License number': 'رقم الرخصة',
  'Zone': 'المنطقة',
  'Local Delivery & Fulfillment': 'التوصيل المحلي وإدارة الطلبات',
  'Your whole neighborhood, in one cart.': 'كل متاجر منطقتك في سلة واحدة.',
  'Order from local restaurants and pharmacies in your zone with live tracking and transparent pricing.': 'اطلب من المطاعم والصيدليات المحلية في منطقتك مع تتبع مباشر وأسعار واضحة.',
  'One cart across businesses': 'سلة واحدة لأكثر من متجر',
  'Combine items from multiple neighborhood spots in a single checkout.': 'اجمع منتجاتك من عدة متاجر في منطقتك في عملية دفع واحدة.',
  'Live ETA & auto-refresh': 'وقت وصول مباشر وتحديث تلقائي',
  'Watch each delivery step update automatically from pickup to drop-off.': 'تابع كل خطوة في التوصيل تلقائياً من الاستلام حتى الباب.',
  'Wallet, cards & vouchers': 'محفظة وبطاقات وقسائم خصم',
  'Pay your way with instant refunds to your wallet if an order is cancelled.': 'ادفع بالطريقة التي تناسبك مع استرداد فوري للمحفظة عند إلغاء الطلب.',
  'Bring your business online in minutes.': 'انقل نشاطك التجاري أونلاين في دقائق.',
  'Manage your menu, launch product discounts, and track revenue and customer reviews from one place.': 'أدر قائمتك وأطلق العروض وتابع مبيعاتك وتقييمات العملاء من مكان واحد.',
  'Real-time menu & promos': 'إدارة القائمة والعروض فوراً',
  'Toggle product availability and set discounts up to 50% with one click.': 'فعّل أو أوقف توفر المنتجات وحدد خصومات حتى 50% بضغطة واحدة.',
  'Sales & product insights': 'تحليلات المبيعات والمنتجات',
  'Visualize top-performing items and export your sales reports to CSV.': 'اعرض المنتجات الأكثر مبيعاً وصدّر تقارير المبيعات بصيغة CSV.',
  'Verified customer feedback': 'تقييمات عملاء حقيقية',
  'Read ratings and reviews from real delivered orders.': 'اطّلع على تقييمات ومراجعات العملاء من الطلبات المكتملة.',
  'Deliver on your schedule, track every pound.': 'وصّل وفق جدولك وتابع أرباحك بدقة.',
  'Switch your availability anytime, pick up orders in your zone, and monitor earnings and ratings.': 'غيّر حالة توفرك في أي وقت واستلم طلبات منطقتك وتابع أرباحك وتقييماتك.',
  'Clear step-by-step deliveries': 'خطوات توصيل واضحة',
  'See pickup business, customer address, and progress at a glance.': 'اعرف المتجر وعنوان العميل وحالة الطلب بنظرة واحدة.',
  'Instant status updates': 'تحديث فوري للحالة',
  'Mark orders Picked Up and Delivered with one tap.': 'سجّل استلام الطلب وتوصيله بضغطة زر واحدة.',
  'Earnings & speed summary': 'ملخص الأرباح والسرعة',
  'Review completed deliveries, average times, and customer ratings.': 'راجع التوصيلات المكتملة ومتوسط زمن التوصيل وتقييمات العملاء.',
  'Keep the platform healthy, fast, and fair.': 'حافظ على كفاءة المنصة وعدالتها وسرعتها.',
  'Oversee approvals, zones, vouchers, order reconciliation, and live analytics across every neighborhood.': 'أشرف على الموافقات والمناطق والقسائم ومطابقة الطلبات والتحليلات المباشرة.',
  'Platform health & reconciliation': 'صحة المنصة ومطابقة الطلبات',
  'Spot mismatched order totals and rider shortages immediately.': 'اكتشف فروقات إجمالي الطلبات ونقص المناديب فوراً.',
  'Zone & revenue insights': 'تحليلات المناطق والإيرادات',
  'Compare zones, daily revenue, top products, and top riders with charts.': 'قارن المناطق والإيرادات اليومية وأفضل المنتجات والمناديب بالرسوم البيانية.',
  'Governance & audit ready': 'حوكمة وتقارير جاهزة',
  'Approve businesses, manage blacklists, and export reports to CSV.': 'وافق على المتاجر وأدر القوائم السوداء وصدّر التقارير بصيغة CSV.',

  // Navigation & Breadcrumbs
  'Dashboard': 'لوحة التحكم',
  'Approvals': 'الموافقات',
  'Businesses': 'المتاجر',
  'Vouchers': 'القسائم',
  'Blacklist': 'القائمة السوداء',
  'Zones': 'المناطق',
  'Reports': 'التقارير',
  'Orders': 'الطلبات',
  'Admins': 'المسؤولون',
  'My business': 'متجري',
  'Products': 'المنتجات',
  'Performance': 'الأداء',
  'Deliveries': 'التوصيلات',
  'Discover': 'استكشف',
  'Cart': 'السلة',
  'Favorites': 'المفضلة',
  'Account': 'الحساب',
  'Home': 'الرئيسية',
  'Business': 'المتجر',

  // Statuses & Tags
  'Active': 'نشط',
  'Inactive': 'غير نشط',
  'Pending': 'قيد المراجعة',
  'Suspended': 'موقوف',
  'Rejected': 'مرفوض',
  'Placed': 'تم الطلب',
  'In Progress': 'قيد التنفيذ',
  'Assigned': 'تم التعيين',
  'Picked Up': 'تم الاستلام',
  'Delivered': 'تم التوصيل',
  'Cancelled': 'ملغي',
  'Available': 'متاح',
  'Unavailable': 'غير متاح',
  'Blacklisted': 'محظور',
  'Expired': 'منتهي',
  'Unused': 'غير مستخدم',
  'Used': 'مستخدم',
  'Not registered': 'غير مسجل',
  'All statuses': 'كل الحالات',
  'All types': 'كل الأنواع',
  'All categories': 'كل الفئات',
  'All zones': 'كل المناطق',
  'All payments': 'كل طرق الدفع',
  'Restaurant': 'مطعم',
  'Pharmacy': 'صيدلية',
  'Super Admin': 'مسؤول عام',
  'Zone Admin': 'مسؤول منطقة',
  'Percentage': 'نسبة مئوية',
  'Fixed amount': 'مبلغ ثابت',
  'Cash on delivery': 'الدفع عند الاستلام',
  'Cash': 'نقداً',
  'Wallet': 'المحفظة',
  'Card': 'بطاقة',
  'No voucher': 'بدون قسيمة',
  '● Ready': '● جاهز',
  '● Open now': '● مفتوح الآن',
  '○ Closed now': '○ مغلق الآن',
  'Open 24 hours': 'مفتوح 24 ساعة',
  'No ratings yet': 'لا توجد تقييمات بعد',

  // Common Buttons & Dialogs
  'Keep it': 'إلغاء',
  'Confirm': 'تأكيد',
  'Cancel': 'إلغاء',
  '✕ Close': '✕ إغلاق',
  'Done': 'تم',
  'Action needed': 'يرجى المراجعة',
  'Apply': 'تطبيق',
  'Apply filters': 'تطبيق الفلاتر',
  'Reset filters': 'إعادة ضبط الفلاتر',
  'Search': 'بحث',
  'Save changes': 'حفظ التغييرات',
  'Edit': 'تعديل',
  'Delete': 'حذف',
  'Remove': 'إزالة',
  'Add': 'إضافة',
  'Approve': 'موافقة',
  'Reject': 'رفض',
  'Suspend': 'إيقاف',
  'Reinstate': 'إعادة تفعيل',
  'Assign': 'تعيين',
  'Print': 'طباعة',
  'Print report': 'طباعة التقرير',
  'Export CSV': 'تصدير CSV',
  'Try again': 'حاول مجدداً',
  'Loading…': 'جارٍ التحميل…',
  'Nothing to show yet.': 'لا توجد بيانات للعرض حالياً.',

  // Admin Pages
  'Is the platform healthy today, and is anything wrong?': 'هل المنصة تعمل بكفاءة اليوم وهل هناك أي مشاكل؟',
  'Orders today': 'طلبات اليوم',
  'Waiting for approval': 'بانتظار الموافقة',
  'Sales value': 'قيمة المبيعات',
  'Orders not cancelled': 'الطلبات غير الملغاة',
  'Riders available': 'المناديب المتاحون',
  'Admin sections': 'أقسام الإدارة',
  'View reports': 'عرض التقارير',
  'Orders explorer': 'مستكشف الطلبات',
  'Orders Explorer': 'مستكشف الطلبات',
  'Browse and manage': 'تصفح وإدارة',
  'Issue and view active': 'إصدار وعرض الفعّالة',
  'Manage customer restrictions': 'إدارة قيود العملاء',
  'Charts and platform insights': 'رسوم بيانية وتحليلات المنصة',
  'Pending business approvals': 'موافقات المتاجر المعلقة',
  'Approve or reject businesses waiting to join the platform.': 'وافق على المتاجر المنتظرة للانضمام أو ارفضها.',
  'No businesses are waiting for approval.': 'لا توجد متاجر بانتظار الموافقة.',
  'Browse business profiles filtered by status and type.': 'تصفح ملفات المتاجر حسب الحالة والنوع.',
  'Status': 'الحالة',
  'Type': 'النوع',
  'Reason': 'السبب',
  'Action': 'الإجراء',
  'Decision': 'القرار',
  'Issue a voucher': 'إصدار قسيمة خصم',
  'Issue voucher': 'إصدار القسيمة',
  'Issue a voucher to a customer and view all active vouchers.': 'أصدر قسيمة خصم لعميل واعرض جميع القسائم الفعّالة.',
  'Active vouchers': 'القسائم الفعّالة',
  'No active vouchers.': 'لا توجد قسائم فعّالة.',
  'Promo code': 'رمز القسيمة',
  'Amount': 'القيمة',
  'Expiry date': 'تاريخ الانتهاء',
  'Code': 'الرمز',
  'Value': 'القيمة',
  'Expires': 'تنتهي في',
  'Customer blacklist': 'القائمة السوداء للعملاء',
  'Blacklist a customer with a reason, or lift a blacklist that you set.': 'احظر عميلاً مع ذكر السبب، أو ارفع حظراً قمت بإضافته.',
  'Blacklisted customers': 'العملاء المحظورون',
  'Blacklist a customer': 'حظر عميل',
  'Lift blacklist': 'رفع الحظر',
  'Set by': 'بواسطة',
  'No blacklisted customers.': 'لا يوجد عملاء محظورون.',
  'Delivery zones': 'مناطق التوصيل',
  'View all zones and manage delivery fees.': 'اعرض جميع المناطق وأدر رسوم التوصيل.',
  'Zones and delivery fees': 'المناطق ورسوم التوصيل',
  'Delivery fee': 'رسوم التوصيل',
  'Delivery fee (EGP)': 'رسوم التوصيل (ج.م)',
  'Change fee': 'تغيير الرسوم',
  'Create a zone': 'إنشاء منطقة',
  'Create zone': 'إنشاء المنطقة',
  'Zone name': 'اسم المنطقة',
  'Admin accounts': 'حسابات المسؤولين',
  'Create a new admin and assign or move a Zone Admin to a zone.': 'أنشئ مسؤولاً جديداً وعيّن أو انقل مسؤول منطقة.',
  'Create an admin': 'إنشاء مسؤول',
  'Create admin': 'إنشاء المسؤول',
  'Role': 'الدور',
  'Move to zone': 'نقل إلى منطقة',
  'All zones': 'جميع المناطق',
  'Phone (optional)': 'رقم الهاتف (اختياري)',
  'Platform insights': 'تحليلات المنصة',
  'Zone comparison, daily revenue, top riders and market performance.': 'مقارنة المناطق، الإيرادات اليومية، أفضل المناديب وأداء السوق.',
  'From': 'من',
  'To': 'إلى',
  'Day': 'اليوم',
  'All order dates': 'كل تواريخ الطلبات',
  'Latest order day': 'أحدث يوم طلبات',
  'Show day': 'عرض اليوم',
  'Zone comparison': 'مقارنة المناطق',
  "Orders, average order and commission are for the dates above. Delivery time is the zone's all-time average.": 'الطلبات ومتوسط الطلب والعمولة للفترة المحددة أعلاه. زمن التوصيل هو المتوسط العام للمنطقة.',
  'Active businesses': 'المتاجر النشطة',
  'Avg order': 'متوسط الطلب',
  'Avg delivery': 'متوسط التوصيل',
  'Platform commission': 'عمولة المنصة',
  'Commission': 'العمولة',
  'Revenue of a day': 'إيرادات يوم محدد',
  'Sales': 'المبيعات',
  'Delivery fees': 'رسوم التوصيل',
  'Parts': 'الأجزاء',
  'No sales on this day.': 'لا توجد مبيعات في هذا اليوم.',
  'Business sales': 'مبيعات المتاجر',
  'Platform earned': 'أرباح المنصة',
  'Top selling products': 'المنتجات الأكثر مبيعاً',
  'All time, top 10.': 'الأكثر مبيعاً على الإطلاق (أفضل 10).',
  'Product': 'المنتج',
  'Sold': 'المباع',
  'Revenue': 'الإيرادات',
  'Units sold': 'الوحدات المباعة',
  'No sales yet.': 'لا توجد مبيعات بعد.',
  'Top riders of the period': 'أفضل المناديب في الفترة',
  'No deliveries in this period.': 'لا توجد توصيلات في هذه الفترة.',
  'All riders': 'جميع المناديب',
  'Rating': 'التقييم',
  'Business ratings': 'تقييمات المتاجر',
  'Reviews': 'المراجعات',
  'No reviews yet.': 'لا توجد مراجعات بعد.',
  'What is happening with orders, and which ones need attention?': 'ما حالة الطلبات الآن وأيها يحتاج إلى متابعة؟',
  'Last 11 days': 'آخر 11 يوماً',
  'All data': 'كل البيانات',
  'Columns': 'الأعمدة',
  'Density: comfortable': 'الكثافة: مريحة',
  'Density: compact': 'الكثافة: مضغوطة',
  'Daily sales': 'المبيعات اليومية',
  'Orders not cancelled · hover or focus a point for exact values': 'الطلبات غير الملغاة · مرر المؤشر على أي نقطة لعرض القيمة الدقيقة',
  'Sales by zone': 'المبيعات حسب المنطقة',
  'Click a bar to filter the table': 'اضغط على أي عمود لتصفية الجدول',
  'Orders by status': 'الطلبات حسب الحالة',
  'Average order': 'متوسط الطلب',
  'Payment': 'طريقة الدفع',
  'Discount': 'الخصم',
  'Total': 'الإجمالي',
  'Date': 'التاريخ',
  'Order': 'الطلب',
  'Parts of this order': 'أجزاء هذا الطلب',
  'Paid by': 'الدفع بواسطة',
  'Items': 'المنتجات',

  // Partner Pages
  'You have no business yet. Register one to start selling.': 'ليس لديك متجر بعد. سجّل متجرك لتبدأ البيع.',
  'Register your business': 'سجّل متجرك',
  'Register your business again': 'أعد تسجيل متجرك',
  'Business name': 'اسم المتجر',
  'Description': 'الوصف',
  'Description (optional)': 'الوصف (اختياري)',
  'Expected delivery (minutes)': 'زمن التوصيل المتوقع (دقائق)',
  'Opens': 'يفتح الساعة',
  'Closes': 'يغلق الساعة',
  'Business phone': 'هاتف المتجر',
  'Website (optional)': 'الموقع الإلكتروني (اختياري)',
  'Website': 'الموقع الإلكتروني',
  'Cuisine type': 'نوع المطبخ',
  'Food category': 'تصنيف الطعام',
  'Pharmacy type': 'نوع الصيدلية',
  'Send for approval': 'إرسال للموافقة',
  'Hours and website': 'ساعات العمل والموقع',
  'Phones': 'أرقام الهاتف',
  'Add a phone': 'إضافة رقم هاتف',
  'Add phone': 'إضافة الرقم',
  'Manage products': 'إدارة المنتجات',
  '+ Add product': '+ إضافة منتج',
  'Add a product': 'إضافة منتج',
  'Add product': 'إضافة المنتج',
  'Name': 'الاسم',
  'Category': 'الفئة',
  'Price': 'السعر',
  'Price (EGP)': 'السعر (ج.م)',
  'No products yet': 'لا توجد منتجات بعد',
  'No matching products': 'لا توجد منتجات مطابقة',
  'Try another search term.': 'جرّب كلمة بحث أخرى.',
  'Add your first product so customers can order from you.': 'أضف أول منتج ليتمكن العملاء من الطلب من متجرك.',
  'Business performance': 'أداء المتجر',
  'Which products bring my revenue in a period, and what do customers think of me?': 'أي المنتجات تحقق أعلى إيرادات في الفترة، وما رأي العملاء في متجري؟',
  'Revenue by product': 'الإيرادات حسب المنتج',
  'No sales in this period.': 'لا توجد مبيعات في هذه الفترة.',
  'What customers think': 'آراء العملاء',
  'No feedback yet.': 'لا توجد تقييمات بعد.',

  // Rider Pages
  'What do I do next?': 'ما هي مهمتي التالية؟',
  'My performance': 'أدائي',
  'Go offline': 'التوقف عن الاستلام',
  'Go online': 'التفعيل للاستلام',
  'No active deliveries': 'لا توجد توصيلات نشطة',
  'Stay available and new ones appear here.': 'ابقَ متاحاً وستظهر الطلبات الجديدة هنا.',
  'Mark as Picked Up': 'تسجيل الاستلام',
  'Mark as Delivered': 'تسجيل التوصيل',
  'How much did I earn in a period, how fast am I, and how do customers rate me?': 'كم ربحت خلال فترة، وما سرعتي، وكيف يقيّمني العملاء؟',
  'My earnings': 'أرباحي',
  'Average delivery time': 'متوسط زمن التوصيل',
  'Pick-up to drop-off': 'من الاستلام حتى التسليم',
  'My rating': 'تقييمي',
  'History': 'السجل',
  'Picked up': 'الاستلام',
  'Time': 'الزمن',

  // Customer Pages
  'Where would you like to order from today?': 'من أين تود الطلب اليوم؟',
  'Open cart': 'افتح السلة',
  'My orders': 'طلباتي',
  'Find a business': 'ابحث عن متجر',
  'Search by business or product': 'ابحث باسم المتجر أو المنتج',
  'View menu': 'عرض القائمة',
  '♥ Favorite': '♥ مفضل',
  '♡ Favorite': '♡ مفضلة',
  'My account': 'حسابي',
  'Active address': 'العنوان النشط',
  'None yet': 'لا يوجد بعد',
  'Cards': 'البطاقات',
  'None': 'لا يوجد',
  'Manage addresses and cards': 'إدارة العناوين والبطاقات',
  'Recommended for you': 'مقترح لك',
  'Order a few times and we will recommend products you have not tried yet.': 'اطلب بضع مرات وسنقترح عليك منتجات جديدة تناسب ذوقك.',
  'No match': 'لا توجد نتائج مطابقة',
  'Try another name or choose All categories.': 'جرّب اسماً آخر أو اختر كل الفئات.',
  '▲ Does not deliver to your active address': '▲ لا يوصّل إلى عنوانك النشط',
  'Qty (max 10)': 'الكمية (حد أقصى 10)',
  'Note': 'ملاحظة',
  'Optional': 'اختياري',
  'Go to cart': 'الذهاب للسلة',
  'Customer reviews': 'تقييمات العملاء',
  'Loading customer reviews…': 'جارٍ تحميل تقييمات العملاء…',
  'No customer reviews for this business yet.': 'لا توجد تقييمات لهذا المتجر بعد.',
  'Could not load reviews right now.': 'تعذر تحميل التقييمات حالياً.',
  'Your cart': 'سلتك',
  'Add more items': 'إضافة المزيد',
  'No address yet': 'لا يوجد عنوان بعد',
  'Add an address first.': 'أضف عنواناً أولاً.',
  'Add an address': 'إضافة عنوان',
  'Create cart': 'إنشاء سلة',
  'Carts belong to an address, so prices and delivery match where you are.': 'ترتبط السلة بعنوانك النشط لتتطابق الأسعار ورسوم التوصيل مع منطقتك.',
  '1 Review': '1 مراجعة',
  '2 Pay': '2 الدفع',
  '3 Placed': '3 تم الطلب',
  'Total, business by business': 'التفصيل حسب كل متجر',
  'Subtotal': 'المجموع الفرعي',
  'You pay': 'المبلغ المطلوب',
  'Method': 'طريقة الدفع',
  'Voucher': 'قسيمة خصم',
  'Confirm and pay': 'تأكيد والدفع',
  'Your cart is empty': 'سلتك فارغة',
  'Add products from a business menu first.': 'أضف منتجات من قائمة أي متجر أولاً.',
  'Browse businesses': 'تصفح المتاجر',
  'Where is my order now, and when will it arrive?': 'أين طلبي الآن ومتى سيصل؟',
  'Refresh status': 'تحديث الحالة',
  'Live order status': 'متابعة الطلب المباشرة',
  'Refresh now': 'تحديث الآن',
  'Pause': 'إيقاف مؤقت',
  'Resume': 'استئناف',
  'Cancel order': 'إلغاء الطلب',
  'Reorder to this address': 'إعادة الطلب لهذا العنوان',
  'Headline': 'عنوان التقييم',
  'Comment (optional)': 'تعليق (اختياري)',
  'Send feedback': 'إرسال التقييم',
  'Rate rider': 'تقييم المندوب',
  'No orders yet': 'لا توجد طلبات بعد',
  'Your orders will appear here.': 'ستظهر طلباتك هنا.',
  'My favorites': 'مفضلتي',
  'Quick access to your saved businesses and products.': 'وصول سريع لمتاجرك ومنتجاتك المحفوظة.',
  'Menu': 'القائمة',
  'No favorite businesses yet.': 'لا توجد متاجر مفضلة بعد.',
  'No favorite products yet.': 'لا توجد منتجات مفضلة بعد.',
  'Wallet, addresses & cards': 'المحفظة والعناوين والبطاقات',
  'Manage where your orders go and how you pay.': 'أدر عناوين التوصيل وطرق الدفع الخاصة بك.',
  '5_STACK Wallet': 'محفظة 5_STACK',
  'Use at checkout · Instant refunds on cancelled orders': 'استخدمها عند الدفع · استرداد فوري عند إلغاء الطلب',
  'Saved cards': 'البطاقات المحفوظة',
  '💳 Saved card': '💳 بطاقة محفوظة',
  'No saved cards yet. Save one on the right for faster checkout.': 'لا توجد بطاقات محفوظة بعد. أضف بطاقة لدفع أسرع.',
  'Addresses': 'العناوين',
  'Address': 'العنوان',
  'Make active': 'تعيين كنشط',
  'No addresses yet.': 'لا توجد عناوين بعد.',
  'Edit address': 'تعديل العنوان',
  'Description (street, building)': 'الوصف (الشارع، المبنى)',
  'Add address': 'إضافة العنوان',
  'Save a card': 'حفظ بطاقة',
  'Card number': 'رقم البطاقة',
  'Card holder': 'اسم حامل البطاقة',
  'Save card': 'حفظ البطاقة',
  '16 digits': '16 رقماً',

  // Placeholders
  'Try a business or product name': 'ابحث باسم متجر أو منتج',
  'Filter products by name or category…': 'ابحث في المنتجات بالاسم أو الفئة…',
  'Order number, customer, business or zone': 'رقم الطلب، العميل، المتجر أو المنطقة',
  'for example Italian': 'مثال: إيطالي',
  'for example Pizza': 'مثال: بيتزا',
  'for example Retail': 'مثال: تجزئة',

  // Validation & Common Toast Messages
  'Required.': 'مطلوب.',
  'Enter exactly 11 digits, for example 01012345678.': 'أدخل 11 رقماً بالضبط، مثل 01012345678.',
  'Enter all 16 digits of the card.': 'أدخل جميع أرقام البطاقة (16 رقماً).',
  'Enter a number above 0.': 'أدخل رقماً أكبر من 0.',
  'Enter a valid email address.': 'أدخل بريداً إلكترونياً صحيحاً.',
  'Order status updated.': 'تم تحديث حالة الطلب.',
  'Product added.': 'تمت إضافة المنتج.',
  'Product updated.': 'تم تحديث المنتج.',
  'Phone number added.': 'تمت إضافة رقم الهاتف.',
  'Your business info was updated.': 'تم تحديث بيانات متجرك.',
  'Address added. It is now your active address.': 'تمت إضافة العنوان وأصبح عنوانك النشط.',
  'Address updated.': 'تم تحديث العنوان.',
  'Address deleted.': 'تم حذف العنوان.',
  'Removed from your cart.': 'تمت الإزالة من السلة.',
  'Your cart is ready. Add products from a business.': 'سلتك جاهزة. أضف منتجات من أي متجر.',
  'Thanks. Your feedback was saved.': 'شكراً لك، تم حفظ تقييمك.',
  'Thanks. Your rider rating was saved.': 'شكراً لك، تم حفظ تقييم المندوب.',
  'Your session ended. Please sign in again.': 'انتهت جلستك. يرجى تسجيل الدخول مجدداً.',
  'Wrong username or password. Check both, and make sure the role above is the right one.': 'اسم المستخدم أو كلمة المرور غير صحيحة. تأكد منهما ومن اختيار الدور الصحيح.',
  'Cannot reach the server. Check that it is running (npm start), then try again.': 'تعذر الاتصال بالخادم. تأكد من تشغيله (npm start) ثم حاول مجدداً.',
  'Nothing to export yet.': 'لا توجد بيانات للتصدير حالياً.',
  'Suspensions': 'الإيقافات',
  'Suspend or reinstate': 'إيقاف أو إعادة تفعيل',
  'Browse all business profiles': 'تصفح ملفات كل المتاجر',
  'Browse all business profiles filtered by status, type and zone.': 'تصفح ملفات كل المتاجر مع التصفية حسب الحالة والنوع والمنطقة.',
  'View profile': 'عرض الملف',
  'Customer rating': 'تقييم العملاء',
  'Verdict': 'الحكم',
  '★ Strongest': '★ الأقوى',
  '▲ Needs help': '▲ يحتاج دعماً',
  '⏱ Slowest delivery': '⏱ أبطأ توصيل',
  '★ Loved': '★ المفضل',
  '▼ Avoided': '▼ المتجنَّب',
  '▲ Behind': '▲ متأخر',
  '▼ Low rating': '▼ تقييم منخفض',
  'Riders falling behind': 'المناديب المتأخرون',
  'Status': 'الحالة'
};

const AR_RC = {
  0: 'تم بنجاح.',
  [-1]: 'بعض المدخلات غير صحيحة. راجع الحقول المحددة وحاول مجدداً.',
  [-2]: 'هذه القيمة موجودة بالفعل. اختر قيمة أخرى.',
  [-3]: 'حسابك غير مصرح له بهذا الإجراء. تواصل مع الدعم.',
  [-4]: 'لا يمكن تنفيذ هذا الإجراء في الحالة الحالية.',
  [-5]: 'هذا المتجر لا يوصّل إلى عنوانك النشط. غيّر عنوانك النشط أو اختر متجراً آخر.',
  [-6]: 'يمكنك طلب 10 قطع كحد أقصى من المنتج الواحد. قلّل الكمية.',
  [-7]: 'رصيد محفظتك غير كافٍ. اختر الدفع نقداً أو بالبطاقة.',
  [-8]: 'لا يوجد مندوب متاح في منطقتك حالياً. حاول مرة أخرى بعد دقائق.',
  [-9]: 'سلتك فارغة. أضف منتجات قبل إتمام الطلب.'
};

const AR_PATTERNS = [
  [/^Hello, (.+)$/, (_, a) => 'مرحباً، ' + a],
  [/^Order #(\d+)$/, (_, id) => 'طلب #' + id],
  [/^Order #(\d+) · (.+)$/, (_, id, rest) => 'طلب #' + id + ' · ' + rest],
  [/^(\d+) waiting$/, (_, n) => n + ' بانتظار الموافقة'],
  [/^(\d+) delivery zones$/, (_, n) => n + ' مناطق توصيل'],
  [/^(\d+) orders$/, (_, n) => n + ' طلبات'],
  [/^(\d+) admin accounts$/, (_, n) => n + ' حسابات مسؤولين'],
  [/^Auto-refreshes every 15s(.*)$/, (_, rest) => 'تحديث تلقائي كل 15 ثانية' + rest.replace(' · Last checked ', ' · آخر فحص ')],
  [/^Paused(.*)$/, (_, rest) => 'متوقف مؤقتاً' + rest.replace(' · Last checked ', ' · آخر فحص ')],
  [/^Go to cart \((\d+) items\)$/, (_, n) => 'الذهاب للسلة (' + n + ' عناصر)'],
  [/^Go to cart \((\d+)\)$/, (_, n) => 'الذهاب للسلة (' + n + ')'],
  [/^No cart for (.+)$/, (_, a) => 'لا توجد سلة لعنوان ' + a],
  [/^What exactly will I pay, and why\? Delivering to (.+)\.$/, (_, a) => 'كم سأدفع بالضبط ولماذا؟ التوصيل إلى ' + a + '.'],
  [/^Add or edit products, switch them on or off, and run discounts for (.+)\.$/, (_, b) => 'أضف أو عدّل المنتجات، فعّلها أو أوقفها، وأضف خصومات لـ ' + b + '.'],
  [/^(\d+) of (\d+) products?$/, (_, a, b) => a + ' من ' + b + ' منتج'],
  [/^(\d+) of (\d+) orders · (.+) sales$/, (_, a, b, s) => a + ' من ' + b + ' طلب · المبيعات ' + s],
  [/^● All (\d+) order totals match their parts\. Nothing needs fixing\.$/, (_, n) => '● جميع إجماليات الطلبات (' + n + ') متطابقة تماماً ولا تحتاج لتصحيح.'],
  [/^▲ (\d+) orders? (?:have|has) totals that do not match: (.+)\. Check them before payouts\.$/, (_, n, ids) => '▲ هناك ' + n + ' طلب غير متطابق الإجمالي: ' + ids + '. راجعها قبل التسوية.'],
  [/^Edit (.+)$/, (_, name) => 'تعديل ' + name],
  [/^Rate rider (.+)$/, (_, name) => 'تقييم المندوب ' + name],
  [/^Delivery fee, (.+)$/, (_, z) => 'رسوم التوصيل، ' + z],
  [/^Exported (.+)$/, (_, fn) => 'تم تصدير ' + fn],
  [/^Welcome back, (.+)\.$/, (_, n) => 'مرحباً بعودتك، ' + n + '.'],
  [/^Account created\. Welcome, (.+)!$/, (_, n) => 'تم إنشاء الحساب. أهلاً بك يا ' + n + '!'],
  [/^Estimated arrival: about (\d+) min after assignment, around $/, (_, m) => 'الوصول المتوقع: خلال حوالي ' + m + ' دقيقة من التعيين، قرابة '],
  [/^(\d+) feedback\(s\) · /, (_, n) => n + ' تقييم · '],
  [/^(\d+) reviews?$/, (_, n) => n + ' تقييم']
];

function tr(str) {
  if (!isAr() || str == null) return str;
  const s = String(str);
  const trimmed = s.trim();
  if (!trimmed) return s;
  if (AR_DICT[trimmed]) return s.replace(trimmed, AR_DICT[trimmed]);
  // Handle leading/trailing status glyphs like "● Active" or "✓ Delivered"
  const mTag = trimmed.match(/^([●◐▶✓✕■○])\s+(.+)$/);
  if (mTag && AR_DICT[mTag[2]]) return mTag[1] + ' ' + AR_DICT[mTag[2]];
  for (const [re, fn] of AR_PATTERNS) {
    const m = trimmed.match(re);
    if (m) return fn(...m);
  }
  // Translate EGP prefix cleanly in compound strings
  if (trimmed.includes('EGP ')) return trimmed.replace(/\bEGP\s+([0-9,]+(?:\.\d+)?)/g, '$1 ج.م');
  return s;
}

function applyI18n(root) {
  if (!isAr() || !root || !document.createTreeWalker) return;
  const walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  let node;
  while ((node = walker.nextNode())) {
    const p = node.parentNode;
    if (!p || p.tagName === 'SCRIPT' || p.tagName === 'STYLE') continue;
    const orig = node.nodeValue;
    if (!orig || !orig.trim()) continue;
    const translated = tr(orig);
    if (translated !== orig) node.nodeValue = translated;
  }
  if (root.querySelectorAll) {
    root.querySelectorAll('[placeholder],[title],[aria-label],[data-tip]').forEach(el => {
      for (const attr of ['placeholder', 'title', 'aria-label', 'data-tip']) {
        const v = el.getAttribute(attr);
        if (v) {
          const tv = tr(v);
          if (tv !== v) el.setAttribute(attr, tv);
        }
      }
    });
  }
}

function syncLangUI() {
  if (document.documentElement) {
    document.documentElement.lang = LANG;
    document.documentElement.dir = isAr() ? 'rtl' : 'ltr';
  }
  const lb = $('#langBtn');
  if (lb) lb.textContent = isAr() ? '🌐 English' : '🌐 عربي';
  const out = $('#out');
  if (out) out.textContent = isAr() ? 'تسجيل الخروج' : 'Log out';
  const dc = $('#dclose');
  if (dc) dc.textContent = isAr() ? '✕ إغلاق' : '✕ Close';
  const dok = $('#dok');
  if (dok) dok.textContent = isAr() ? 'تأكيد' : 'Confirm';
  const keepBtn = document.querySelector('#dlg .dlg-actions .btn.alt');
  if (keepBtn) keepBtn.textContent = isAr() ? 'إلغاء' : 'Keep it';
  if (typeof syncThemeBtn === 'function') syncThemeBtn();
}

function toggleLang() {
  const app = document.getElementById('app');
  if (app && app.classList.contains('lang-out')) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doSwitch = () => {
    LANG = isAr() ? 'en' : 'ar';
    try { localStorage.setItem('5s_lang', LANG); } catch (e) {}
    syncLangUI();
    if (typeof go === 'function') {
      const y = typeof window !== 'undefined' ? window.scrollY : 0;
      go(cur, S.arg, { replace: true, keepScroll: true });
      if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, y);
    }
    if (app) requestAnimationFrame(() => requestAnimationFrame(() => app.classList.remove('lang-out')));
  };
  if (!app || reduce) return doSwitch();
  app.classList.add('lang-out');
  setTimeout(doSwitch, 180);
}

if (document.addEventListener) document.addEventListener('DOMContentLoaded', syncLangUI);
syncLangUI();
