// Server-backed identity. Session tokens stay in an HttpOnly cookie, never in browser storage.
(() => {
  const { $, t, esc, state, extend } = SZ;
  extend({
    ru: {
      vipLink: 'VIP-клиент? Войти по логину', vipTitle: 'Вход для VIP-клиентов', vipIntro: 'Логин и пароль выдаёт менеджер SOFIZAR.', vipLogin: 'Логин', vipPassword: 'Пароль', vipSubmit: 'Войти', vipBack: 'Войти по SMS',
      vipInvalid: 'Неверный логин или пароль.', vipUnavailable: 'Вход для VIP-клиентов сейчас недоступен. Попробуйте позже.', vipNoPhone: 'В вашей карточке клиента нет телефона. Обратитесь к менеджеру SOFIZAR.', vipBadge: 'VIP-клиент',
      signIn: 'Войти', authTitle: 'Вход в личный кабинет', authIntro: 'Введите номер телефона. В первый раз подтвердим его кодом из SMS, дальше — вход по паролю.',
      continueBtn: 'Продолжить', pwTitle: 'Введите пароль', pwFor: p => `Вход для ${p}`, password: 'Пароль', signInBtn: 'Войти', forgotPw: 'Забыли пароль? Войти по SMS', showPw: 'Показать пароль',
      setPwTitle: 'Придумайте пароль', setPwIntro: 'Дальше будете входить по номеру телефона и паролю, без SMS.', resetPwTitle: 'Новый пароль', resetPwIntro: 'Задайте новый пароль — на других устройствах нужно будет войти заново.', newPw: 'Новый пароль', pwHint: 'Не меньше 8 символов. Только цифры — не меньше 12.', savePw: 'Сохранить пароль',
      passwordInvalid: 'Неверный номер или пароль.', passwordWeak: 'Пароль слишком простой: не меньше 8 символов, только цифры — не меньше 12, и не номер телефона.',
      sendCode: 'Получить код', verifyCode: 'Подтвердить', smsCode: 'Код из SMS', codeSent: p => `Отправили код на ${p}`, resendCode: 'Отправить ещё раз', resendIn: s => `Повторить через ${s} с`, changePhone: 'Изменить номер',
      welcomeProfile: 'Давайте познакомимся', optionalProfile: 'Можно заполнить сейчас или вернуться к этому позже. Имя и фамилия понадобятся для заказа.', later: 'Позже', saveContinue: 'Сохранить и продолжить',
      authLoading: 'Загружаем личный кабинет…', guestAccount: 'Личный кабинет', loginNeeded: 'Войдите, чтобы видеть свои заказы, адреса и профиль.', customer: 'Покупатель', profileOptional: 'Необязательно',
      authUnavailable: 'Вход по SMS пока недоступен. Пожалуйста, попробуйте позже или свяжитесь с нами.', codeInvalid: 'Неверный код. Проверьте SMS и попробуйте ещё раз.', codeExpired: 'Код истёк или закончились попытки. Запросите новый код.',
      phoneInvalid: 'Введите номер Узбекистана: +998 и 9 цифр.', rateLimit: 'Слишком много попыток. Подождите перед повторной отправкой.', authGeneric: 'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.',
      profileInvalid: 'Проверьте данные профиля.', emailInvalid: 'Проверьте email.', birthdayInvalid: 'Проверьте дату рождения.', profileRequired: 'Для заказа укажите имя и фамилию.',
      addressRequired: 'Укажите полный адрес доставки.', paymentUnavailable: 'Оформление заказа откроется вместе с онлайн-оплатой — совсем скоро.', cartChanged: 'Цена или наличие изменились. Обновите корзину перед оформлением.', orderRetry: 'Не удалось получить ответ. Повторите отправку — второй заказ не создастся.',
      transactionalSms: 'SMS о ваших заказах приходят на подтверждённый номер.', orderRecorded: 'Заказ сохранён в вашем кабинете. О статусе сообщим по SMS.',
      bonusUnavailable: 'Бонусных начислений пока нет.', accountLoadError: 'Не удалось загрузить заказы.', retry: 'Повторить', st_cancelled: 'Отменён', st_review: 'Уточняем детали',
      captchaRequired: 'Подтвердите проверку перед отправкой SMS.', codeExpires: 'Код действует 5 минут. Никому его не сообщайте.',
      smsPending: p => `Запрос кода для ${p} отправлен. Если SMS не придёт, запросите код ещё раз через минуту.`,
    },
    uz: {
      vipLink: 'VIP-mijozmisiz? Login orqali kirish', vipTitle: 'VIP-mijozlar uchun kirish', vipIntro: 'Login va parolni SOFIZAR menejeri beradi.', vipLogin: 'Login', vipPassword: 'Parol', vipSubmit: 'Kirish', vipBack: 'SMS orqali kirish',
      vipInvalid: 'Login yoki parol notoʻgʻri.', vipUnavailable: 'VIP-mijozlar uchun kirish hozircha ishlamayapti. Keyinroq urinib koʻring.', vipNoPhone: 'Mijoz kartangizda telefon raqami yoʻq. SOFIZAR menejeriga murojaat qiling.', vipBadge: 'VIP-mijoz',
      signIn: 'Kirish', authTitle: 'Shaxsiy kabinetga kirish', authIntro: 'Telefon raqamingizni kiriting. Birinchi marta SMS kodi bilan tasdiqlaymiz, keyin — parol bilan kirasiz.',
      continueBtn: 'Davom etish', pwTitle: 'Parolni kiriting', pwFor: p => `${p} uchun kirish`, password: 'Parol', signInBtn: 'Kirish', forgotPw: 'Parolni unutdingizmi? SMS orqali kirish', showPw: 'Parolni koʻrsatish',
      setPwTitle: 'Parol oʻylab toping', setPwIntro: 'Keyingi safar telefon raqami va parol bilan kirasiz, SMSsiz.', resetPwTitle: 'Yangi parol', resetPwIntro: 'Yangi parol oʻrnating — boshqa qurilmalarda qayta kirish kerak boʻladi.', newPw: 'Yangi parol', pwHint: 'Kamida 8 ta belgi. Faqat raqamlar boʻlsa — kamida 12 ta.', savePw: 'Parolni saqlash',
      passwordInvalid: 'Raqam yoki parol notoʻgʻri.', passwordWeak: 'Parol juda oddiy: kamida 8 ta belgi, faqat raqamlar boʻlsa — kamida 12 ta va telefon raqami boʻlmasin.',
      sendCode: 'Kodni olish', verifyCode: 'Tasdiqlash', smsCode: 'SMS kodi', codeSent: p => `Kod ${p} raqamiga yuborildi`, resendCode: 'Qayta yuborish', resendIn: s => `${s} soniyadan keyin takrorlash`, changePhone: 'Raqamni oʻzgartirish',
      welcomeProfile: 'Keling, tanishamiz', optionalProfile: 'Hozir toʻldirishingiz yoki keyinroq qaytishingiz mumkin. Buyurtma uchun ism va familiya kerak boʻladi.', later: 'Keyinroq', saveContinue: 'Saqlash va davom etish',
      authLoading: 'Shaxsiy kabinet yuklanmoqda…', guestAccount: 'Shaxsiy kabinet', loginNeeded: 'Buyurtmalar, manzillar va profilingizni koʻrish uchun kiring.', customer: 'Xaridor', profileOptional: 'Ixtiyoriy',
      authUnavailable: 'SMS orqali kirish hozircha ishlamayapti. Keyinroq urinib koʻring yoki biz bilan bogʻlaning.', codeInvalid: 'Kod notoʻgʻri. SMSni tekshirib, qayta urinib koʻring.', codeExpired: 'Kod muddati yoki urinishlar tugadi. Yangi kod oling.',
      phoneInvalid: 'Oʻzbekiston raqamini kiriting: +998 va 9 ta raqam.', rateLimit: 'Urinishlar juda koʻp. Qayta yuborishdan oldin kuting.', authGeneric: 'Soʻrov bajarilmadi. Ulanishni tekshirib, qayta urinib koʻring.',
      profileInvalid: 'Profil maʼlumotlarini tekshiring.', emailInvalid: 'Emailni tekshiring.', birthdayInvalid: 'Tugʻilgan sanani tekshiring.', profileRequired: 'Buyurtma uchun ism va familiyangizni kiriting.',
      addressRequired: 'Yetkazib berish manzilini toʻliq kiriting.', paymentUnavailable: 'Buyurtma berish onlayn toʻlov bilan birga ochiladi — tez orada.', cartChanged: 'Narx yoki mavjudlik oʻzgardi. Savatni yangilang.', orderRetry: 'Javob olinmadi. Qayta yuboring — ikkinchi buyurtma yaratilmaydi.',
      transactionalSms: 'Buyurtmalaringiz haqidagi SMS tasdiqlangan raqamga keladi.', orderRecorded: 'Buyurtma kabinetingizda saqlandi. Holati haqida SMS orqali xabar beramiz.',
      bonusUnavailable: 'Hozircha bonuslar yoʻq.', accountLoadError: 'Buyurtmalar yuklanmadi.', retry: 'Takrorlash', st_cancelled: 'Bekor qilindi', st_review: 'Tafsilotlar aniqlanmoqda',
      captchaRequired: 'SMS yuborishdan oldin tekshiruvdan oʻting.', codeExpires: 'Kod 5 daqiqa amal qiladi. Uni hech kimga bermang.',
      smsPending: p => `${p} uchun kod soʻraldi. SMS kelmasa, bir daqiqadan keyin yangi kod soʻrang.`,
    },
    en: {
      vipLink: 'VIP client? Sign in with login', vipTitle: 'VIP client sign-in', vipIntro: 'Your login and password are issued by a SOFIZAR manager.', vipLogin: 'Login', vipPassword: 'Password', vipSubmit: 'Sign in', vipBack: 'Sign in by SMS',
      vipInvalid: 'Incorrect login or password.', vipUnavailable: 'VIP sign-in is currently unavailable. Please try again later.', vipNoPhone: 'Your client record has no phone number. Please contact a SOFIZAR manager.', vipBadge: 'VIP client',
      signIn: 'Sign in', authTitle: 'Sign in to your account', authIntro: 'Enter your phone number. The first time we confirm it with an SMS code, then you sign in with a password.',
      continueBtn: 'Continue', pwTitle: 'Enter your password', pwFor: p => `Signing in as ${p}`, password: 'Password', signInBtn: 'Sign in', forgotPw: 'Forgot password? Sign in by SMS', showPw: 'Show password',
      setPwTitle: 'Create a password', setPwIntro: 'Next time sign in with your phone number and password, no SMS needed.', resetPwTitle: 'New password', resetPwIntro: 'Set a new password — other devices will need to sign in again.', newPw: 'New password', pwHint: 'At least 8 characters. Digits only — at least 12.', savePw: 'Save password',
      passwordInvalid: 'Incorrect number or password.', passwordWeak: 'Password is too simple: at least 8 characters, digits only — at least 12, and not your phone number.',
      sendCode: 'Get code', verifyCode: 'Verify', smsCode: 'SMS code', codeSent: p => `Code sent to ${p}`, resendCode: 'Send again', resendIn: s => `Resend in ${s}s`, changePhone: 'Change number',
      welcomeProfile: 'Let’s get acquainted', optionalProfile: 'Fill this in now or come back later. Your first and last name are required for an order.', later: 'Later', saveContinue: 'Save and continue',
      authLoading: 'Loading your account…', guestAccount: 'Your account', loginNeeded: 'Sign in to see your orders, addresses and profile.', customer: 'Customer', profileOptional: 'Optional',
      authUnavailable: 'SMS sign-in is currently unavailable. Please try again later or contact us.', codeInvalid: 'Incorrect code. Check the SMS and try again.', codeExpired: 'The code has expired or the attempt limit was reached. Request a new code.',
      phoneInvalid: 'Enter an Uzbekistan number: +998 and 9 digits.', rateLimit: 'Too many attempts. Please wait before trying again.', authGeneric: 'The request failed. Check your connection and try again.',
      profileInvalid: 'Check your profile details.', emailInvalid: 'Check your email.', birthdayInvalid: 'Check your date of birth.', profileRequired: 'Enter your first and last name to place an order.',
      addressRequired: 'Enter your full delivery address.', paymentUnavailable: 'Checkout opens together with online payment — very soon.', cartChanged: 'Price or availability has changed. Refresh your cart.', orderRetry: 'No response received. Retry safely — a second order will not be created.',
      transactionalSms: 'Order status messages are sent to your verified phone number.', orderRecorded: 'Your order is saved in your account. We will send status updates by SMS.',
      bonusUnavailable: 'No bonus points earned yet.', accountLoadError: 'Could not load your orders.', retry: 'Retry', st_cancelled: 'Cancelled', st_review: 'Confirming details',
      captchaRequired: 'Complete the verification before requesting an SMS.', codeExpires: 'The code is valid for 5 minutes. Do not share it.',
      smsPending: p => `A code was requested for ${p}. If the SMS does not arrive, request another code in a minute.`,
    },
  });
  let user = null, csrf = null, refreshPromise, dialog, complete, cooldownTimer, challenge, cooldown = 0, widget, turnstileToken = '', resetFlow = false, pendingNew = false;
  const listeners = new Set();
  const broadcast = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('sz-identity') : null;
  const notify = () => listeners.forEach(fn => fn(user));
  const errorMessage = error => {
    const key = ({ PHONE_INVALID: 'phoneInvalid', CODE_INVALID: 'codeInvalid', CODE_EXPIRED: 'codeExpired', RATE_LIMIT: 'rateLimit',
      PROFILE_REQUIRED: 'profileRequired', PROFILE_INVALID: 'profileInvalid', EMAIL_INVALID: 'emailInvalid', BIRTHDAY_INVALID: 'birthdayInvalid',
      ADDRESS_REQUIRED: 'addressRequired', ADDRESS_INVALID: 'addressRequired', STOCK_CHANGED: 'cartChanged', PAYMENT_UNAVAILABLE: 'paymentUnavailable', PRICE_CHANGED: 'cartChanged',
      SMS_UNAVAILABLE: 'authUnavailable', PASSWORD_INVALID: 'passwordInvalid', PASSWORD_WEAK: 'passwordWeak', VIP_INVALID: 'vipInvalid', VIP_UNAVAILABLE: 'vipUnavailable', VIP_NO_PHONE: 'vipNoPhone', SERVICE_UNAVAILABLE: 'authUnavailable', CAPTCHA_REQUIRED: 'captchaRequired', AUTH_REQUIRED: 'loginNeeded' })[error?.code];
    return t(key || 'authGeneric');
  };
  async function api(path, { method = 'GET', body, headers = {} } = {}) {
    let response, data;
    try {
      response = await fetch('/api' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: { 'X-SZ-Request': '1', ...(body ? { 'Content-Type': 'application/json' } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(40000) });
      data = await response.json();
    } catch { throw Object.assign(new Error('NETWORK'), { code: 'NETWORK', uncertain: method === 'POST' }); }
    if (!response.ok) {
      if (response.status === 401) { user = null; csrf = null; notify(); }
      throw Object.assign(new Error(data.error?.code || 'API_ERROR'), { ...data.error, status: response.status, uncertain: response.status >= 500 });
    }
    return data;
  }
  async function refresh() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = api('/session').then(data => { user = data.user; csrf = data.csrf; notify(); return user; }).finally(() => { refreshPromise = null; });
    return refreshPromise;
  }
  const ready = refresh().catch(() => { notify(); return null; });
  async function saveProfile(values) {
    const result = await api('/profile', { method: 'PUT', body: { ...user, ...values } });
    user = result.user; notify(); return user;
  }
  function setError(error) { $('#authError', dialog).textContent = error ? errorMessage(error) : ''; }
  function step(name) {
    $('[data-auth-step="phone"]', dialog).hidden = name !== 'phone';
    $('[data-auth-step="code"]', dialog).hidden = name !== 'code';
    $('[data-auth-step="profile"]', dialog).hidden = name !== 'profile';
    $('[data-auth-step="vip"]', dialog).hidden = name !== 'vip';
    $('[data-auth-step="password"]', dialog).hidden = name !== 'password';
    $('[data-auth-step="setpw"]', dialog).hidden = name !== 'setpw';
    setError(null);
  }
  function finish() { const resolve = complete; complete = null; dialog.close(); resolve?.(user); }
  // Страница собрана с VIP-товарами или без них. Вошёл или вышел VIP-клиент — перечитываем её один раз.
  function syncVipItems() {
    const key = 'sz-vip-reload', want = String(!!user?.vip);
    try {
      if (want === String(!!window.SZ_VIP)) { sessionStorage.removeItem(key); return; }
      if (dialog?.open || sessionStorage.getItem(key) === want) return;
      sessionStorage.setItem(key, want); location.reload();
    } catch { /* Без sessionStorage не перезагружаем: иначе возможен бесконечный цикл. */ }
  }
  function updateCooldown() {
    const left = Math.max(0, Math.ceil((cooldown - Date.now()) / 1000)), button = $('#authResend', dialog);
    button.disabled = left > 0; button.textContent = left ? t('resendIn', left) : t('resendCode');
  }
  async function sendCode(form) {
    const result = await api('/auth/request', { method: 'POST', body: { phone: $('#authPhone', dialog).value, lang: state.lang, turnstile: turnstileToken } });
    challenge = result; cooldown = Date.now() + result.retryAfter * 1000;
    $('#authDestination', dialog).textContent = t(result.smsPending ? 'smsPending' : 'codeSent', result.phone);
    $('#authCode', dialog).value = ''; step('code'); updateCooldown();
    clearInterval(cooldownTimer); cooldownTimer = setInterval(updateCooldown, 1000);
    $('#authCode', dialog).focus();
    if (widget != null) window.turnstile?.reset(widget);
    turnstileToken = '';
  }
  async function busy(form, action) {
    const buttons = [...form.querySelectorAll('button')];
    form.setAttribute('aria-busy', 'true'); buttons.forEach(b => { b.disabled = true; }); setError(null);
    try { await action(); } catch (error) { if (error.retryAfter) cooldown = Date.now() + error.retryAfter * 1000; setError(error); }
    finally { form.removeAttribute('aria-busy'); buttons.forEach(b => { b.disabled = false; }); if (challenge) updateCooldown(); }
  }
  async function mount() {
    if (dialog) return;
    document.body.insertAdjacentHTML('beforeend', `<dialog class="modal auth-modal" id="authDialog" aria-labelledby="authTitle">
      <div class="modal-body"><button type="button" class="icon-btn auth-close" aria-label="${esc(t('cancel'))}"><svg class="ico" aria-hidden="true"><use href="#i-close"/></svg></button>
      <form data-auth-step="phone" novalidate><h2 id="authTitle">${t('authTitle')}</h2><p class="modal-sub">${t('authIntro')}</p>
        <div class="field"><label for="authPhone">${t('coPhone')}</label><input id="authPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+998 90 123 45 67" maxlength="24" required></div>
        <div id="authCaptcha"></div><button class="btn btn-dark btn-block" type="submit">${t('continueBtn')}</button>
        <div class="auth-secondary" id="authVipRow" hidden><button type="button" class="btn-text" id="authVipOpen">${t('vipLink')}</button></div></form>
      <form data-auth-step="password" hidden novalidate><h2>${t('pwTitle')}</h2><p class="modal-sub" id="authPwFor"></p>
        <div class="field"><label for="authPassword">${t('password')}</label><input id="authPassword" type="password" autocomplete="current-password" maxlength="128" required>
        <label class="auth-show"><input type="checkbox" data-show="authPassword"> ${t('showPw')}</label></div>
        <button class="btn btn-dark btn-block" type="submit">${t('signInBtn')}</button>
        <div class="auth-secondary"><button type="button" class="btn-text" id="authForgot">${t('forgotPw')}</button><button type="button" class="btn-text" data-auth-change>${t('changePhone')}</button></div></form>
      <form data-auth-step="setpw" hidden novalidate><h2 id="authSetPwTitle">${t('setPwTitle')}</h2><p class="modal-sub" id="authSetPwIntro">${t('setPwIntro')}</p>
        <input type="text" id="authPwUser" autocomplete="username" hidden>
        <div class="field"><label for="authNewPassword">${t('newPw')}</label><input id="authNewPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><small class="hint">${t('pwHint')}</small>
        <label class="auth-show"><input type="checkbox" data-show="authNewPassword"> ${t('showPw')}</label></div>
        <button class="btn btn-dark btn-block" type="submit">${t('savePw')}</button></form>
      <form data-auth-step="vip" hidden novalidate><h2>${t('vipTitle')}</h2><p class="modal-sub">${t('vipIntro')}</p>
        <div class="field"><label for="authVipLogin">${t('vipLogin')}</label><input id="authVipLogin" autocomplete="username" maxlength="100" required></div>
        <div class="field"><label for="authVipPassword">${t('vipPassword')}</label><input id="authVipPassword" type="password" autocomplete="current-password" maxlength="200" required></div>
        <button class="btn btn-dark btn-block" type="submit">${t('vipSubmit')}</button>
        <div class="auth-secondary"><button type="button" class="btn-text" id="authVipBack">${t('vipBack')}</button></div></form>
      <form data-auth-step="code" hidden novalidate><h2>${t('smsCode')}</h2><p class="modal-sub" id="authDestination"></p>
        <div class="field"><label class="sr" for="authCode">${t('smsCode')}</label><input id="authCode" class="otp-input" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required><small class="hint">${t('codeExpires')}</small></div>
        <button class="btn btn-dark btn-block" type="submit">${t('verifyCode')}</button>
        <div class="auth-secondary"><button type="button" class="btn-text" id="authResend"></button><button type="button" class="btn-text" id="authChange">${t('changePhone')}</button></div></form>
      <form data-auth-step="profile" hidden novalidate><h2>${t('welcomeProfile')}</h2><p class="modal-sub">${t('optionalProfile')}</p>
        <div class="form-grid"><div class="field"><label for="authFirst">${t('firstName')}</label><input id="authFirst" autocomplete="given-name" maxlength="70"></div>
        <div class="field"><label for="authLast">${t('lastName')}</label><input id="authLast" autocomplete="family-name" maxlength="70"></div>
        <div class="field"><label for="authEmail">${t('email')}</label><input id="authEmail" type="email" autocomplete="email" maxlength="150"></div>
        <div class="field"><label for="authBirthday">${t('bday')}</label><input id="authBirthday" type="date" autocomplete="bday"></div></div>
        <div class="modal-actions"><button type="button" class="btn btn-light" id="authLater">${t('later')}</button><button type="submit" class="btn btn-dark">${t('saveContinue')}</button></div></form>
      <p class="auth-error" id="authError" role="alert" aria-live="polite"></p></div></dialog>`);
    dialog = $('#authDialog');
    dialog.addEventListener('close', () => { setTimeout(syncVipItems); clearInterval(cooldownTimer); const resolve = complete; complete = null; resolve?.(null); });
    $('.auth-close', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    // номер → пароль, если он уже задан; иначе — код из SMS
    $('[data-auth-step="phone"]', dialog).addEventListener('submit', e => { e.preventDefault(); busy(e.target, async () => {
      resetFlow = false;
      const check = await api('/auth/check', { method: 'POST', body: { phone: $('#authPhone', dialog).value } });
      if (check.method === 'password') {
        $('#authPwFor', dialog).textContent = t('pwFor', check.phone.replace(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/, '+998 $1 $2 $3 $4')); $('#authPassword', dialog).value = '';
        step('password'); $('#authPassword', dialog).focus();
      } else await sendCode(e.target);
    }); });
    $('[data-auth-step="password"]', dialog).addEventListener('submit', e => { e.preventDefault(); busy(e.target, async () => {
      const result = await api('/auth/login', { method: 'POST', body: { phone: $('#authPhone', dialog).value, password: $('#authPassword', dialog).value, lang: state.lang } });
      $('#authPassword', dialog).value = '';
      user = result.user; csrf = result.csrf; notify(); broadcast?.postMessage('changed'); finish();
    }); });
    $('#authForgot', dialog).addEventListener('click', e => {
      resetFlow = true;
      if (widget != null && !turnstileToken) { step('phone'); return; }
      busy(e.target.closest('form'), () => sendCode(e.target.closest('form')));
    });
    dialog.querySelectorAll('[data-auth-change]').forEach(b => b.addEventListener('click', () => { challenge = null; resetFlow = false; clearInterval(cooldownTimer); step('phone'); $('#authPhone', dialog).focus(); }));
    dialog.querySelectorAll('[data-show]').forEach(box => box.addEventListener('change', () => { $('#' + box.dataset.show, dialog).type = box.checked ? 'text' : 'password'; }));
    $('[data-auth-step="setpw"]', dialog).addEventListener('submit', e => { e.preventDefault(); busy(e.target, async () => {
      const result = await api('/auth/password', { method: 'POST', body: { password: $('#authNewPassword', dialog).value } });
      $('#authNewPassword', dialog).value = ''; resetFlow = false;
      user = result.user; notify();
      if (pendingNew) { pendingNew = false; step('profile'); $('#authFirst', dialog).focus(); } else finish();
    }); });
    $('[data-auth-step="code"]', dialog).addEventListener('submit', e => {
      e.preventDefault(); busy(e.target, async () => {
        const result = await api('/auth/verify', { method: 'POST', body: { challengeId: challenge.challengeId, code: $('#authCode', dialog).value.trim(), lang: state.lang } });
        user = result.user; csrf = result.csrf; notify(); broadcast?.postMessage('changed');
        // после SMS — задать пароль: при первом входе, если его ещё нет, и при восстановлении
        if (!user.hasPassword || resetFlow) {
          pendingNew = !!result.isNew;
          $('#authSetPwTitle', dialog).textContent = t(resetFlow && user.hasPassword ? 'resetPwTitle' : 'setPwTitle');
          $('#authSetPwIntro', dialog).textContent = t(resetFlow && user.hasPassword ? 'resetPwIntro' : 'setPwIntro');
          $('#authPwUser', dialog).value = user.phone;
          step('setpw'); $('#authNewPassword', dialog).focus();
        } else if (result.isNew) { step('profile'); $('#authFirst', dialog).focus(); } else finish();
      });
    });
    $('#authResend', dialog).addEventListener('click', e => {
      if (widget != null && !turnstileToken) { step('phone'); return; }
      busy(e.target.closest('form'), () => sendCode(e.target.closest('form')));
    });
    $('#authChange', dialog).addEventListener('click', () => { challenge = null; resetFlow = false; clearInterval(cooldownTimer); step('phone'); $('#authPhone', dialog).focus(); });
    $('[data-auth-step="profile"]', dialog).addEventListener('submit', e => { e.preventDefault(); busy(e.target, async () => {
      await saveProfile({ first: $('#authFirst', dialog).value, last: $('#authLast', dialog).value, email: $('#authEmail', dialog).value, bday: $('#authBirthday', dialog).value, lang: state.lang }); finish();
    }); });
    $('#authVipOpen', dialog).addEventListener('click', () => { step('vip'); $('#authVipLogin', dialog).focus(); });
    $('#authVipBack', dialog).addEventListener('click', () => { step('phone'); $('#authPhone', dialog).focus(); });
    $('[data-auth-step="vip"]', dialog).addEventListener('submit', e => {
      e.preventDefault(); busy(e.target, async () => {
        const result = await api('/auth/vip', { method: 'POST', body: { login: $('#authVipLogin', dialog).value.trim(), password: $('#authVipPassword', dialog).value, lang: state.lang } });
        $('#authVipPassword', dialog).value = '';
        user = result.user; csrf = result.csrf; notify(); broadcast?.postMessage('changed');
        if (result.isNew) { step('profile'); $('#authFirst', dialog).focus(); } else finish();
      });
    });
    $('#authLater', dialog).addEventListener('click', e => busy(e.target.closest('form'), async () => { await saveProfile({}); finish(); }));
    const config = await api('/config').catch(() => ({}));
    $('#authVipRow', dialog).hidden = !config.vipEnabled;
    if (config.turnstileSiteKey) {
      const script = document.createElement('script'); script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; script.async = true;
      script.onload = () => { widget = window.turnstile.render('#authCaptcha', { sitekey: config.turnstileSiteKey, action: 'sms-login', callback: value => { turnstileToken = value; }, 'expired-callback': () => { turnstileToken = ''; } }); };
      document.head.append(script);
    }
  }
  async function requireUser() {
    await ready;
    if (user) return user;
    await mount();
    if (dialog.open) return null;
    challenge = null; step('phone'); dialog.showModal(); $('#authPhone', dialog).focus();
    return new Promise(resolve => { complete = resolve; });
  }
  async function logout() { await api('/auth/logout', { method: 'POST' }); user = null; csrf = null; notify(); broadcast?.postMessage('changed'); }
  broadcast?.addEventListener('message', () => { refresh().catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh().catch(() => {}); });
  addEventListener('pageshow', event => { if (event.persisted) refresh().catch(() => {}); });
  listeners.add(syncVipItems);
  window.SZAuth = { get user() { return user; }, ready, require: requireUser, api, refresh, saveProfile, logout, errorMessage, onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); } };
})();
