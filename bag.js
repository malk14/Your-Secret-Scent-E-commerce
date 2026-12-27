/* Your Secret Scent: the bag. Three steps in one sheet: perfumes, delivery details, WhatsApp.
   The number and the prices come from data/config.js. Only the bag is saved on the visitor's
   phone; the delivery details are never stored. */
window.YSS_Bag = function (page) {
  'use strict';

  const { getLang, num, money, esc, product, onChange } = page;
  const CONFIG = window.YSS_CONFIG;
  const LOOKS = window.YSS_LOOKS;
  const KEY = CONFIG.storageKeys.cart;
  const MAX = 99;

  const TEXT = {
    ar: {
      title: 'سلة التسوق', close: 'إغلاق', empty: 'السلة فارغة حالياً. اختر عطرك وسيظهر هنا.', shop: 'اكتشف العطور',
      less: 'تقليل الكمية', plus: 'زيادة الكمية', remove: 'حذف', ml: 'مل', total: 'الإجمالي',
      shipping: 'رسوم التوصيل وموعده نؤكدهما معك على واتساب.', next: 'متابعة الطلب',
      details: 'بيانات التوصيل', back: 'رجوع إلى السلة', optional: '(اختياري)',
      name: 'الاسم الكامل', nameEg: 'مثال: سارة أحمد', phone: 'رقم الموبايل', phoneEg: '010XXXXXXXX',
      city: 'المدينة / المنطقة', cityEg: 'مثال: المعادي', address: 'العنوان بالتفصيل', addressEg: 'الشارع، رقم العمارة، الدور، الشقة',
      notes: 'ملاحظات', notesEg: 'تغليف هدية، وقت مناسب للتوصيل',
      required: 'هذا الحقل مطلوب.', nameShort: 'اكتب الاسم الكامل (3 أحرف على الأقل).',
      phoneBad: 'اكتب رقم موبايل مصري صحيح، مثال 01012345678، أو رقم دولي يبدأ بـ +.',
      send: 'إرسال الطلب عبر واتساب', hint: 'سيفتح واتساب ومعه الطلب جاهز، والدفع ليس الآن.',
      sent: 'اضغط إرسال في واتساب', sentBody: 'رسالة طلبك جاهزة في واتساب. لن يصلنا الطلب إلا بعد أن تضغط إرسال هناك.',
      open: 'افتح واتساب مرة أخرى', copy: 'نسخ الرسالة', copied: 'تم النسخ', clear: 'أرسلت الطلب، أفرغ السلة', keep: 'تعديل الطلب',
    },
    en: {
      title: 'Your bag', close: 'Close', empty: 'Your bag is empty. Choose a perfume and it will show up here.', shop: 'See the perfumes',
      less: 'Decrease quantity', plus: 'Increase quantity', remove: 'Remove', ml: 'ml', total: 'Total',
      shipping: 'We confirm the delivery fee and time with you on WhatsApp.', next: 'Continue',
      details: 'Delivery details', back: 'Back to your bag', optional: '(optional)',
      name: 'Full name', nameEg: 'e.g. Sara Ahmed', phone: 'Mobile number', phoneEg: '010XXXXXXXX',
      city: 'City / area', cityEg: 'e.g. Maadi', address: 'Full address', addressEg: 'Street, building, floor, apartment',
      notes: 'Notes', notesEg: 'Gift wrap, best time to deliver',
      required: 'This field is required.', nameShort: 'Enter your full name (at least 3 letters).',
      phoneBad: 'Enter a valid Egyptian mobile, e.g. 01012345678, or an international number starting with +.',
      send: 'Send order on WhatsApp', hint: 'WhatsApp opens with your order ready. You pay nothing now.',
      sent: 'Now press send in WhatsApp', sentBody: 'Your order message is ready in WhatsApp. We only receive it once you press send there.',
      open: 'Open WhatsApp again', copy: 'Copy the message', copied: 'Copied', clear: 'I sent it, empty my bag', keep: 'Change my order',
    },
  };

  // The message the shop receives, worded and laid out as on the original site
  const MESSAGE = {
    ar: {
      hello: 'مرحباً يور سيكرت سنت!', intro: 'أرغب في تقديم طلب جديد.', who: 'بيانات العميل:', name: 'الاسم', phone: 'الهاتف', address: 'العنوان',
      order: 'تفاصيل الطلب:', size: 'الحجم', qty: 'الكمية', price: 'السعر', sub: 'المجموع الفرعي', total: 'الإجمالي', notes: 'ملاحظات إضافية', bye: 'شكراً لكم!',
    },
    en: {
      hello: 'Hello Your Secret Scent!', intro: "I'd like to place a new order.", who: 'Customer Information:', name: 'Name', phone: 'Phone', address: 'Address',
      order: 'Order Details:', size: 'Size', qty: 'Quantity', price: 'Price', sub: 'Subtotal', total: 'Total', notes: 'Additional Notes', bye: 'Thank you!',
    },
  };

  const FIELDS = [
    { id: 'name', auto: 'name' },
    { id: 'phone', auto: 'tel', type: 'tel' },
    { id: 'city', auto: 'address-level2' },
    { id: 'address', auto: 'street-address', rows: 2 },
    { id: 'notes', auto: 'off', rows: 2, optional: true },
  ];

  const t = (key) => TEXT[getLang()][key];
  const sizeOf = (id) => CONFIG.sizeOptions.find((s) => s.id === id);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sheet = document.getElementById('sheet');

  let items = load();
  let view = 'bag';
  let message = '';
  const customer = { name: '', phone: '', city: '', address: '', notes: '' };

  // Saved lines are { id, size, quantity }, the same shape the original site uses
  function load() {
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      // Private browsing or damaged data: start with an empty bag
    }
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((i) => i && product(i.id) && sizeOf(i.size))
      .map((i) => ({ id: i.id, size: i.size, quantity: Math.min(MAX, Math.max(1, parseInt(i.quantity, 10) || 1)) }));
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // The bag still works until the page is closed
    }
  }

  const count = () => items.reduce((n, i) => n + i.quantity, 0);
  const total = () => items.reduce((n, i) => n + i.quantity * sizeOf(i.size).price, 0);
  const find = (id, size) => items.find((i) => i.id === id && i.size === size);

  function add(id, size) {
    const line = find(id, size);
    if (line) line.quantity = Math.min(MAX, line.quantity + 1);
    else items.push({ id, size, quantity: 1 });
    save();
  }

  // ---------------------------------------------------------------------------
  // The three steps
  // ---------------------------------------------------------------------------
  const headHtml = (title, back) => `<header class="sheet-head">
      ${back ? `<button type="button" class="round" data-go="bag" aria-label="${t('back')}"><svg class="turn" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>` : ''}
      <h2 id="sheetTitle" tabindex="-1">${title}</h2>
      <button type="button" class="round" data-go="close" aria-label="${t('close')}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </header>`;

  const totalHtml = () => `<p class="sum"><span>${t('total')}</span><strong>${money(total())}</strong></p>`;

  function lineHtml(i) {
    const p = product(i.id);
    const look = LOOKS[i.id];
    const size = sizeOf(i.size);
    const key = `${i.id}|${i.size}`;
    return `<li class="item">
      <span class="thumb${look.img ? '' : ' photo'}" style="--tone:${look.tone}"><img src="img/${look.img || `p/${i.id}`}.webp" alt="" /></span>
      <div class="what"><h3>${esc(p.name[getLang()])}</h3>
        <p><bdi>${esc(p.brand)}</bdi> · <bdi>${num(parseInt(size.label, 10))} ${t('ml')}</bdi></p>
        <div class="qty"><button type="button" data-step="-1" data-key="${key}" aria-label="${t('less')}: ${esc(p.name[getLang()])}"${i.quantity === 1 ? ' aria-disabled="true"' : ''}>−</button><output>${num(i.quantity)}</output><button type="button" data-step="1" data-key="${key}" aria-label="${t('plus')}: ${esc(p.name[getLang()])}"${i.quantity === MAX ? ' aria-disabled="true"' : ''}>+</button></div></div>
      <div class="cost"><strong>${money(i.quantity * size.price)}</strong><button type="button" data-remove="${key}" aria-label="${t('remove')}: ${esc(p.name[getLang()])}">${t('remove')}</button></div>
    </li>`;
  }

  function bagHtml() {
    if (!items.length) {
      return `${headHtml(t('title'))}<div class="none"><p>${t('empty')}</p><button type="button" class="btn dark" data-shop="all">${t('shop')}</button></div>`;
    }
    return `${headHtml(t('title'))}<ul class="items">${items.map(lineHtml).join('')}</ul>
      <div class="foot">${totalHtml()}<p class="fine">${t('shipping')}</p><button type="button" class="btn dark" data-go="details">${t('next')}</button></div>`;
  }

  function fieldHtml(f) {
    const common = `id="f-${f.id}" name="${f.id}" autocomplete="${f.auto}" placeholder="${t(`${f.id}Eg`)}" aria-describedby="e-${f.id}"${f.optional ? '' : ' required'}`;
    const value = esc(customer[f.id]);
    return `<div class="field"><label for="f-${f.id}">${t(f.id)}${f.optional ? ` <span>${t('optional')}</span>` : ''}</label>
      ${f.rows ? `<textarea ${common} rows="${f.rows}">${value}</textarea>` : `<input ${common} type="${f.type || 'text'}" value="${value}" />`}
      <p class="wrong" id="e-${f.id}"></p></div>`;
  }

  const detailsHtml = () => `${headHtml(t('details'), true)}
    <form class="details" novalidate>${FIELDS.map(fieldHtml).join('')}
      ${totalHtml()}<button type="submit" class="btn dark">${t('send')}</button><p class="fine">${t('hint')}</p></form>`;

  const sentHtml = () => `${headHtml(t('sent'))}
    <div class="sent"><p>${t('sentBody')}</p>
      <a class="btn dark" href="${esc(orderUrl())}" target="_blank" rel="noopener noreferrer">${t('open')}</a>
      <pre dir="auto" tabindex="0">${esc(message)}</pre>
      <button type="button" class="btn edge" data-go="copy">${t('copy')}</button>
      <div class="after"><button type="button" data-go="clear">${t('clear')}</button><button type="button" data-go="bag">${t('keep')}</button></div></div>`;

  function render() {
    sheet.innerHTML = { bag: bagHtml, details: detailsHtml, sent: sentHtml }[view]();
  }

  function go(next) {
    view = next;
    render();
    sheet.scrollTop = 0;
    document.getElementById('sheetTitle').focus({ preventScroll: true });
  }

  function open() {
    if (sheet.open) return;
    sheet.showModal();
    go('bag');
  }

  const slide = () => (window.matchMedia('(min-width: 900px)').matches ? `translateX(${getLang() === 'ar' ? -100 : 100}%)` : 'translateY(100%)');

  function close() {
    if (!sheet.open || sheet.classList.contains('leaving')) return;
    if (still) {
      sheet.close();
      return;
    }
    sheet.classList.add('leaving');
    sheet.animate([{ transform: 'none' }, { transform: slide() }], { duration: 260, easing: 'cubic-bezier(.5,0,.8,.4)' }).finished.finally(() => {
      sheet.classList.remove('leaving');
      sheet.close();
    });
  }

  // ---------------------------------------------------------------------------
  // Checking the details and writing the message
  // ---------------------------------------------------------------------------
  // Accepts Arabic digits, +20, spaces and dashes; returns 01XXXXXXXXX, +<number> abroad, or ''
  function cleanPhone(raw) {
    const latin = raw.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    if (/[^\d\s()+.\-]/.test(latin)) return '';
    const digits = latin.replace(/\D/g, '').replace(/^00/, '');
    const egyptian = digits.match(/^(?:20)?0?(1[0125]\d{8})$/);
    if (egyptian) return `0${egyptian[1]}`;
    const abroad = /^\s*(\+|00)/.test(latin) && !digits.startsWith('20') && /^\d{8,15}$/.test(digits);
    return abroad ? `+${digits}` : '';
  }

  function problem(f) {
    const value = customer[f.id].trim();
    if (f.optional) return '';
    if (!value) return t('required');
    if (f.id === 'name' && value.length < 3) return t('nameShort');
    if (f.id === 'phone' && !cleanPhone(value)) return t('phoneBad');
    return '';
  }

  function mark(f, text) {
    document.getElementById(`e-${f.id}`).textContent = text;
    document.getElementById(`f-${f.id}`).setAttribute('aria-invalid', String(Boolean(text)));
  }

  function writeMessage() {
    const lang = getLang();
    const m = MESSAGE[lang];
    const c = Object.fromEntries(Object.entries(customer).map(([k, v]) => [k, v.trim()]));
    const lines = [
      m.hello, '', m.intro, '', m.who,
      `${m.name}: ${c.name}`, `${m.phone}: ${cleanPhone(c.phone)}`, `${m.address}: ${c.city} — ${c.address}`,
      '', m.order, '',
    ];
    items.forEach((i, n) => {
      const p = product(i.id);
      const size = sizeOf(i.size);
      lines.push(
        `${n + 1}. ${p.brand ? `${p.brand} — ` : ''}${p.name[lang]} (${size.label})`,
        `   ${m.size}: ${size.label}`, `   ${m.qty}: ${i.quantity}`,
        `   ${m.price}: ${money(size.price)}`, `   ${m.sub}: ${money(size.price * i.quantity)}`, ''
      );
    });
    lines.push('----------------------', `${m.total}: ${money(total())}`);
    if (c.notes) lines.push('', `${m.notes}: ${c.notes}`);
    lines.push('', m.bye);
    return lines.join('\n');
  }

  const orderUrl = () => `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

  // ---------------------------------------------------------------------------
  // Events
  // ---------------------------------------------------------------------------
  const changed = () => {
    save();
    onChange();
  };

  const lineOf = (key) => find(...key.split('|'));

  const actions = {
    close,
    bag: () => go('bag'),
    details: () => go('details'),
    clear() {
      items = [];
      customer.notes = '';
      changed();
      close();
    },
    copy(button) {
      const done = () => {
        button.textContent = t('copied');
        setTimeout(() => (button.textContent = t('copy')), 2000);
      };
      const select = () => getSelection().selectAllChildren(sheet.querySelector('pre'));
      if (navigator.clipboard) navigator.clipboard.writeText(message).then(done, select);
      else select();
    },
  };

  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) {
      const box = sheet.getBoundingClientRect(); // a click on the backdrop lands on the dialog itself
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) close();
      return;
    }
    const button = e.target.closest('button');
    if (!button) return;
    const { go: action, step, key, remove, shop } = button.dataset;
    if (action) actions[action](button);
    else if (shop) sheet.close();
    else if (remove) {
      items.splice(items.indexOf(lineOf(remove)), 1);
      changed();
      go('bag');
    } else if (step && button.getAttribute('aria-disabled') !== 'true') {
      lineOf(key).quantity += Number(step);
      changed();
      render();
      sheet.querySelector(`[data-key="${key}"][data-step="${step}"]`).focus({ preventScroll: true });
    }
  });

  sheet.addEventListener('input', (e) => {
    const f = FIELDS.find((field) => field.id === e.target.name);
    customer[f.id] = e.target.value;
    if (e.target.getAttribute('aria-invalid') === 'true') mark(f, problem(f));
  });

  sheet.addEventListener('submit', (e) => {
    e.preventDefault();
    // Autofill in some phone browsers skips the input event, so read the fields themselves
    FIELDS.forEach((f) => (customer[f.id] = document.getElementById(`f-${f.id}`).value));
    FIELDS.forEach((f) => mark(f, problem(f)));
    const wrong = FIELDS.find((f) => problem(f));
    if (wrong) {
      document.getElementById(`f-${wrong.id}`).focus();
      return;
    }
    message = writeMessage();
    window.open(orderUrl(), '_blank', 'noopener,noreferrer');
    go('sent');
  });

  sheet.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });

  // The same shop open in another tab
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    items = load();
    onChange();
    if (sheet.open && view === 'bag') render();
  });

  return { add, count, open };
};
