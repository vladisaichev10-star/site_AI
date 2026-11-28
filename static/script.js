/* =========================================================================
   script.js — единый скрипт для всех страниц (Flask + Jinja2)
   Содержит:
   - Утилиты (тосты, ошибки полей, задержка)
   - Чат-бот
   - Авторизация (логин + пароль)
   - Регистрация (имя, email, пароль, согласие)
   - Страница товара (пакеты, заказ)
   - Автоскрытие сообщений (тосты + flash из Flask)
   ========================================================================= */

(function () {
  'use strict';

  /* =======================================================================
     1. УТИЛИТЫ
     ======================================================================= */

  const delay = (ms) => new Promise(r => setTimeout(r, ms));
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  // Плавно скрыть элемент и удалить из DOM
  function hideElement(el, timeout = 0) {
    if (!el) return;
    const doHide = () => {
      el.classList.add('hide');
      setTimeout(() => el.remove(), 300);
    };
    if (timeout > 0) setTimeout(doHide, timeout);
    else doHide();
  }

  // Добавить крестик закрытия в элемент
  function attachCloseButton(el) {
    if (!el || el.querySelector('.toast-close')) return;
    const close = document.createElement('button');
    close.className = 'toast-close';
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Закрыть');
    close.addEventListener('click', () => hideElement(el));
    el.appendChild(close);
  }

  // Тост-уведомление (успех / ошибка) с автоскрытием и крестиком
  function showToast(text, isError = false, timeout = 4000) {
    const t = document.createElement('div');
    t.className = isError ? 'error-toast' : 'success-toast';
    t.textContent = text;
    attachCloseButton(t);
    document.body.appendChild(t);
    hideElement(t, timeout);
  }

  // Установка ошибки под полем (data-for должен совпадать с id поля)
  function setError(field, message) {
    const errorEl = document.querySelector('.field-error[data-for="' + field + '"]');
    const inputEl = document.getElementById(field);

    if (!errorEl) console.warn('[setError] Нет .field-error[data-for="' + field + '"]');
    if (!inputEl) console.warn('[setError] Нет поля с id="' + field + '"');

    if (errorEl) errorEl.textContent = message || '';
    if (inputEl) {
      inputEl.classList.toggle('invalid', !!message);
      inputEl.classList.toggle('valid', !message && inputEl.value.trim() !== '');
    }
  }


  /* =======================================================================
     2. АВТОСКРЫТИЕ FLASH-СООБЩЕНИЙ FLASK
     ======================================================================= */

  function initAutoHideMessages() {
    const SELECTOR = '.success-toast, .error-toast, .flash-container .success, .flash-container .error, .flash-container .info, .flash-container .warning';

    function attach(el) {
      if (el.dataset.autoHideAttached) return;
      el.dataset.autoHideAttached = '1';
      attachCloseButton(el);
      hideElement(el, 5000); // автоскрытие через 5 сек
    }

    // Уже существующие на странице
    document.querySelectorAll(SELECTOR).forEach(attach);

    // Новые (появившиеся динамически)
    const observer = new MutationObserver(muts => {
      muts.forEach(m => {
        m.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;
          if (node.matches && node.matches(SELECTOR)) attach(node);
          if (node.querySelectorAll) node.querySelectorAll(SELECTOR).forEach(attach);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }


  /* =======================================================================
     3. ЧАТ-БОТ
     ======================================================================= */

  function initChat() {
    const fab = document.getElementById('chatFab');
    const win = document.getElementById('chatWindow');
    const closeBtn = document.getElementById('chatClose');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('chatInput');
    const messages = document.getElementById('chatMessages');

    if (!fab || !win || !form) return;

    fab.addEventListener('click', () => {
      win.classList.toggle('open');
      if (win.classList.contains('open')) input.focus();
    });

    closeBtn && closeBtn.addEventListener('click', () => win.classList.remove('open'));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;

      addChatMessage(messages, text, 'user');
      input.value = '';
      addChatMessage(messages, '…', 'bot');

      const reply = await getBotReply(text);
      messages.lastElementChild && messages.lastElementChild.remove();
      addChatMessage(messages, reply, 'bot');
    });
  }

  function addChatMessage(container, text, who) {
    const div = document.createElement('div');
    div.className = 'msg ' + who;
    div.textContent = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  }

  // Демо-ответы. Замени на fetch('/api/chat', {...}) для реального ИИ.
  async function getBotReply(text) {
    await delay(500);
    const t = text.toLowerCase();
    if (t.includes('цен') || t.includes('стоим'))
      return 'Цены: сайт — от 30 000 ₽, бот — от 15 000 ₽, игра — от 50 000 ₽, консультация — от 3 000 ₽/час.';
    if (t.includes('срок'))
      return 'Сроки: бот — 1–2 недели, сайт — 2–4 недели, игра (MVP) — 1–2 месяца.';
    if (t.includes('игр'))
      return 'Разрабатываю игры на Unity и Godot: от прототипа до релиза в Steam и мобильных сторах.';
    if (t.includes('сайт'))
      return 'Делаю лендинги, магазины и веб-приложения на Next.js/React. Адаптив и SEO включены.';
    if (t.includes('бот'))
      return 'Разрабатываю ботов для Telegram, Discord и WhatsApp — с оплатой и админкой.';
    if (t.includes('консульт') || t.includes('аудит'))
      return 'Провожу аудит кода, помогаю с архитектурой и менторю. Час — 3 000 ₽.';
    if (t.includes('связ') || t.includes('контакт'))
      return 'Связаться: hello@example.com или Telegram @ivan_dev.';
    if (t.includes('привет') || t.includes('здравств'))
      return 'Здравствуйте! Чем могу помочь? Спросите про услуги, сроки или цены.';
    return 'Могу рассказать про игры, сайты, ботов или консультирование. Что вас интересует?';
  }


  /* =======================================================================
     4. АВТОРИЗАЦИЯ (login)
     ======================================================================= */

  function initLogin() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const loginInput = document.getElementById('login');
    const passInput = document.getElementById('password');
    const rememberInput = document.getElementById('remember');
    const togglePass = document.getElementById('togglePass');

    if (togglePass && passInput) {
      togglePass.addEventListener('click', () => {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';
        togglePass.textContent = isPass ? '🙈' : '👁';
      });
    }

    function validateLogin() {
      const v = loginInput.value.trim();
      if (v.length < 3) { setError('login', 'Логин должен быть не менее 3 символов'); return false; }
      setError('login', '');
      return true;
    }

    function validatePassword() {
      if (passInput.value.length < 1) { setError('password', 'Введите пароль'); return false; }
      setError('password', '');
      return true;
    }

    loginInput.addEventListener('blur', validateLogin);
    passInput.addEventListener('blur', validatePassword);

    // Flask: форма отправляется на /login
    form.addEventListener('submit', (e) => {
      if (!validateLogin() || !validatePassword()) {
        e.preventDefault();
      }
    });
  }


  /* =======================================================================
     5. РЕГИСТРАЦИЯ (register)
     ======================================================================= */

  function initRegister() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const passInput = document.getElementById('password');
    const pass2Input = document.getElementById('password2');
    const agreeInput = document.getElementById('agree');
    const strengthBar = document.getElementById('strengthBar');

    function validateName() {
      if (nameInput.value.trim().length < 2) { setError('name', 'Введите имя (минимум 2 символа)'); return false; }
      setError('name', ''); return true;
    }
    function validateEmail() {
      if (!isEmail(emailInput.value.trim())) { setError('email', 'Введите корректный email'); return false; }
      setError('email', ''); return true;
    }
    function validatePassword() {
      if (passInput.value.length < 8) { setError('password', 'Пароль должен быть не менее 8 символов'); return false; }
      setError('password', ''); return true;
    }
    function validatePassword2() {
      if (!pass2Input.value) { setError('password2', 'Повторите пароль'); return false; }
      if (pass2Input.value !== passInput.value) { setError('password2', 'Пароли не совпадают'); return false; }
      setError('password2', ''); return true;
    }
    function validateAgree() {
      if (!agreeInput.checked) { setError('agree', 'Необходимо согласие с условиями'); return false; }
      setError('agree', ''); return true;
    }

    passInput.addEventListener('input', () => {
      const v = passInput.value;
      let score = 0;
      if (v.length >= 8) score++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
      if (/\d/.test(v)) score++;
      if (/[^A-Za-z0-9]/.test(v)) score++;
      if (strengthBar) strengthBar.className = 'password-strength' + (score ? ' s' + score : '');
    });

    nameInput.addEventListener('blur', validateName);
    emailInput.addEventListener('blur', validateEmail);
    passInput.addEventListener('blur', validatePassword);
    pass2Input.addEventListener('blur', validatePassword2);
    agreeInput.addEventListener('change', validateAgree);

    // Flask: отправляем на /register, если всё ок
    form.addEventListener('submit', (e) => {
      const results = [
        validateName(),
        validateEmail(),
        validatePassword(),
        validatePassword2(),
        validateAgree()
      ];
      if (results.indexOf(false) !== -1) e.preventDefault();
    });
  }


  /* =======================================================================
     6. СТРАНИЦА ТОВАРА (product.html)
     ======================================================================= */

  const SERVICES = {
    games: {
      icon: '🎮', tag: 'Unity · Godot', title: 'Разработка игр',
      desc: 'Создаю игры от прототипа до релиза в Steam и мобильных сторах. Unity, Godot, C#.',
      priceFrom: 'от 50 000 ₽',
      packages: [
        { id: 'proto', name: 'Прототип', desc: '1 механика, 1 уровень, тест идеи', price: 50000, days: '2–3 нед.' },
        { id: 'mvp', name: 'MVP', desc: 'Полный цикл, 5–10 уровней, меню, звук', price: 150000, days: '1–2 мес.' },
        { id: 'full', name: 'Полная игра', desc: 'Релизная версия + публикация', price: 400000, days: '3+ мес.' }
      ],
      features: ['Геймдизайн-документ', 'Программирование', 'Интеграция ассетов', 'Тестирование и баг-фикс', 'Публикация в сторе'],
      specs: [['Платформы', 'PC, iOS, Android'], ['Движок', 'Unity / Godot'], ['Исходники', 'Передаются заказчику'], ['Поддержка', '30 дней после сдачи']]
    },
    websites: {
      icon: '🌐', tag: 'Next.js · React', title: 'Разработка сайтов',
      desc: 'Лендинги, интернет-магазины и веб-приложения. Адаптив, SEO, быстрый старт.',
      priceFrom: 'от 30 000 ₽',
      packages: [
        { id: 'landing', name: 'Лендинг', desc: '1 страница, дизайн, вёрстка', price: 30000, days: '1–2 нед.' },
        { id: 'shop', name: 'Интернет-магазин', desc: 'Каталог, корзина, оплата', price: 90000, days: '3–4 нед.' },
        { id: 'webapp', name: 'Веб-приложение', desc: 'Личные кабинеты, API, админка', price: 180000, days: '1–2 мес.' }
      ],
      features: ['Дизайн-макет', 'Адаптивная вёрстка', 'SEO-оптимизация', 'Подключение оплаты', 'Обучение админке'],
      specs: [['Стек', 'Next.js / React / Tailwind'], ['Скорость', 'Google PageSpeed 90+'], ['Хостинг', 'Vercel / VPS'], ['Поддержка', '30 дней после сдачи']]
    },
    bots: {
      icon: '🤖', tag: 'Python · Aiogram', title: 'Разработка ботов',
      desc: 'Telegram, Discord и WhatsApp-боты. Приём заказов, оплата, админ-панель.',
      priceFrom: 'от 15 000 ₽',
      packages: [
        { id: 'simple', name: 'Простой бот', desc: 'Команды, ответы, меню', price: 15000, days: '3–5 дней' },
        { id: 'order', name: 'Бот с оплатой', desc: 'Приём заказов, оплата, уведомления', price: 40000, days: '1–2 нед.' },
        { id: 'complex', name: 'Сложный бот', desc: 'Админка, база, интеграции, аналитика', price: 80000, days: '2–4 нед.' }
      ],
      features: ['Разработка логики', 'Подключение платежей', 'Админ-панель', 'Хостинг и запуск', 'Инструкция по использованию'],
      specs: [['Платформы', 'Telegram, Discord, WhatsApp'], ['Стек', 'Python / Aiogram / Node.js'], ['База', 'PostgreSQL / SQLite'], ['Поддержка', '30 дней после сдачи']]
    },
    consulting: {
      icon: '💡', tag: 'Аудит · Менторство', title: 'Консультирование',
      desc: 'Аудит кода, помощь с архитектурой, выбор стека, менторство и разбор задач.',
      priceFrom: 'от 3 000 ₽/час',
      packages: [
        { id: 'hour', name: 'Час консультации', desc: 'Разбор задачи, рекомендации', price: 3000, days: '1 час' },
        { id: 'audit', name: 'Аудит проекта', desc: 'Проверка кода, отчёт с замечаниями', price: 15000, days: '3–5 дней' },
        { id: 'mentor', name: 'Менторство (месяц)', desc: '4 встречи + чат-поддержка', price: 40000, days: '1 мес.' }
      ],
      features: ['Разбор текущего кода', 'Письменный отчёт', 'Рекомендации по улучшению', 'Ответы на вопросы в чате'],
      specs: [['Формат', 'Онлайн (Zoom / Telegram)'], ['Языки', 'Python, JS, C#, SQL'], ['Отчёт', 'PDF + исходники'], ['Запись встреч', 'По запросу']]
    }
  };

  function initProduct() {
    if (!document.getElementById('productMedia')) return;

    // Flask отдаёт /product/<service> — берём из pathname, а не из query
    const parts = location.pathname.split('/').filter(Boolean);
    const key = parts[1] || 'games';
    const data = SERVICES[key] || SERVICES.games;

    document.title = data.title + ' — Владислав Dev';

    const $ = (id) => document.getElementById(id);

    if ($('crumbCurrent')) $('crumbCurrent').textContent = data.title;
    if ($('productMedia')) $('productMedia').textContent = data.icon;
    if ($('productTag')) $('productTag').textContent = data.tag;
    if ($('productTitle')) $('productTitle').textContent = data.title;
    if ($('productDesc')) $('productDesc').textContent = data.desc;
    if ($('productPrice')) $('productPrice').textContent = data.priceFrom;

    const pkgList = $('packageList');
    if (pkgList) {
      pkgList.innerHTML = '';
      data.packages.forEach(function (pkg, i) {
        const el = document.createElement('div');
        el.className = 'package-option' + (i === 0 ? ' selected' : '');
        el.dataset.id = pkg.id;
        el.innerHTML =
          '<div>' +
            '<div class="pkg-name">' + pkg.name + '</div>' +
            '<div class="pkg-desc">' + pkg.desc + ' · ' + pkg.days + '</div>' +
          '</div>' +
          '<div class="pkg-price">' + pkg.price.toLocaleString('ru-RU') + ' ₽</div>';
        el.addEventListener('click', function () {
          pkgList.querySelectorAll('.package-option').forEach(function (o) {
            o.classList.remove('selected');
          });
          el.classList.add('selected');
          if ($('productPrice')) $('productPrice').textContent = pkg.price.toLocaleString('ru-RU') + ' ₽';
        });
        pkgList.appendChild(el);
      });
    }

    if ($('productFeatures')) {
      $('productFeatures').innerHTML = data.features.map(function (f) {
        return '<li>' + f + '</li>';
      }).join('');
    }

    if ($('specTable')) {
      $('specTable').innerHTML = data.specs.map(function (row) {
        return '<tr><th style="width:200px">' + row[0] + '</th><td>' + row[1] + '</td></tr>';
      }).join('');
    }

    const orderBtn = $('orderBtn');
    if (orderBtn) {
      orderBtn.addEventListener('click', function () {
        const selected = pkgList && pkgList.querySelector('.package-option.selected');
        if (!selected) return alert('Выберите пакет');
        const pkg = data.packages.filter(function (p) { return p.id === selected.dataset.id; })[0];
        const text = encodeURIComponent(
          'Здравствуйте! Хочу заказать «' + data.title + '» — пакет «' + pkg.name + '» (' + pkg.price.toLocaleString('ru-RU') + ' ₽).'
        );
        window.open('https://t.me/ivan_dev?text=' + text, '_blank');
      });
    }
  }


  /* =======================================================================
     7. СТАРТ
     ======================================================================= */

  document.addEventListener('DOMContentLoaded', function () {
    initAutoHideMessages();
    initChat();
    initLogin();
    initRegister();
    initProduct();
  });

})();