// Three languages. Arabic is the default; the switch shows ع · EN · SO in that order.
export const LANGS = [
  { id: 'ar', label: 'ع' },
  { id: 'en', label: 'EN' },
  { id: 'so', label: 'SO' },
];
export const DEFAULT_LANG = 'ar';
export const isRtl = (lang) => lang === 'ar';

export const I18N = {
  ar: {
    brand: 'مكتبة الماهر', brandSub: 'معهد الماهر',
    nav: ['الرئيسية', 'الكتب', 'الأقسام', 'من نحن'], kicker: 'معهد الماهر · المكتبة',
    title: 'كتب ستحبها، في مكان واحد.', sub: 'اقرأ واستمع واشترِ كتبًا بالصومالية والعربية والإنجليزية — على هاتفك وحاسوبك.',
    cta: 'تصفّح الكتب', cta2: 'شاهد عرضًا', stats: [['+120', 'كتاب'], ['3', 'لغات'], ['بدون إنترنت', 'قراءة']],
    chip1: ['4.9', 'التقييم'], chip2: ['PDF + صوت', 'كل الصيغ'],
    popular: 'الأكثر رواجًا', search: 'ابحث عن كتاب…',
    cats: { all: 'الكل', quran: 'القرآن', sirah: 'السيرة', dua: 'الأذكار', fiqh: 'الفقه', lang: 'اللغة', kids: 'الأطفال' },
    buy: 'اشترِ الآن', addCart: 'أضف إلى السلة', inCart: 'في السلة', open: 'افتح الكتاب', closeB: 'أغلق الكتاب', hint: 'اضغط على الكتاب لفتحه',
    pages: 'صفحة', format: 'الصيغة', lang: 'اللغة', langName: 'العربية', checkout: 'الدفع', total: 'المجموع', method: 'طريقة الدفع',
    phone: 'رقم الهاتف', card: 'رقم البطاقة', exp: 'MM/YY', pay: 'ادفع', processing: 'جارٍ تأكيد الدفع…', processingSub: 'يرجى الموافقة من هاتفك.',
    done: 'شكرًا لك!', doneSub: 'كتابك جاهز — تجده في مكتبتك.', read: 'اقرأ الآن', demo: 'عرض تجريبي فقط — لا يتم خصم أي مبلغ.',
    empty: 'السلة فارغة', footer: 'جميع الحقوق محفوظة', noRes: 'لم يتم العثور على كتب', storeNote: 'يتم الدفع عبر المتجر',
  },
  en: {
    brand: 'Mahir Library', brandSub: 'Mahir Institute',
    nav: ['Home', 'Books', 'Categories', 'About'], kicker: 'Mahir Institute · Library',
    title: 'Books you’ll love, all in one place.', sub: 'Read, listen and buy books in Somali, Arabic and English — on your phone and your computer.',
    cta: 'Browse books', cta2: 'Watch a preview', stats: [['120+', 'books'], ['3', 'languages'], ['Offline', 'reading']],
    chip1: ['4.9', 'rating'], chip2: ['PDF + Audio', 'every format'],
    popular: 'Most popular', search: 'Search books…',
    cats: { all: 'All', quran: 'Quran', sirah: 'Seerah', dua: 'Adhkar', fiqh: 'Fiqh', lang: 'Language', kids: 'Kids' },
    buy: 'Buy now', addCart: 'Add to cart', inCart: 'In your cart', open: 'Open book', closeB: 'Close book', hint: 'Tap the book to open it',
    pages: 'pages', format: 'Format', lang: 'Language', langName: 'English', checkout: 'Checkout', total: 'Total', method: 'Payment method',
    phone: 'Phone number', card: 'Card number', exp: 'MM/YY', pay: 'Pay', processing: 'Confirming payment…', processingSub: 'Please approve on your phone.',
    done: 'Thank you!', doneSub: 'Your book is ready — find it in your library.', read: 'Read now', demo: 'Demo only — no real money is charged.',
    empty: 'Your cart is empty', footer: 'All rights reserved', noRes: 'No books found', storeNote: 'Paid through the store',
  },
  so: {
    brand: 'Maktabadda Maahir', brandSub: 'Machadka Maahir',
    nav: ['Hoyga', 'Buugaag', 'Qaybaha', 'Nagu saabsan'], kicker: 'Machadka Maahir · Maktabadda',
    title: 'Buugaag aad jeclaan doonto, hal meel.', sub: 'Akhri, dhagayso oo soo iibso buugaag Soomaali, Carabi iyo Ingiriis ah — taleefankaaga iyo kombiyuutarkaaga.',
    cta: 'Baadh buugaagta', cta2: 'Daawo tusaale', stats: [['120+', 'buug'], ['3', 'luuqadood'], ['Offline', 'akhris']],
    chip1: ['4.9', 'qiimaynta'], chip2: ['PDF + Cod', 'qaab kasta'],
    popular: 'Ugu caansan', search: 'Raadi buug…',
    cats: { all: 'Dhammaan', quran: 'Quraan', sirah: 'Siirada', dua: 'Adkaar', fiqh: 'Fiqi', lang: 'Luuqad', kids: 'Carruur' },
    buy: 'Iibso hadda', addCart: 'Ku dar dambiisha', inCart: 'Dambiisha ku jira', open: 'Fur buugga', closeB: 'Xir buugga', hint: 'Riix buugga si aad u furto',
    pages: 'bog', format: 'Qaab', lang: 'Luuqad', langName: 'Soomaali', checkout: 'Lacag bixin', total: 'Wadarta', method: 'Habka lacag bixinta',
    phone: 'Lambarka taleefanka', card: 'Lambarka kaadhka', exp: 'MM/YY', pay: 'Bixi', processing: 'Lacagta waa la xaqiijinayaa…', processingSub: 'Fadlan ka ansixi taleefankaaga.',
    done: 'Mahadsanid!', doneSub: 'Buuggaagu waa diyaar — waxaad ka helaysaa maktabaddaada.', read: 'Akhri hadda', demo: 'Tusaale kaliya — lacag dhab ah lama qaadayo.',
    empty: 'Dambiishu waa madhan tahay', footer: 'Dhammaan xuquuqda way dhawran yihiin', noRes: 'Buug lama helin', storeNote: 'Lacagta waxaa lagu bixiyaa dukaanka',
  },
};
