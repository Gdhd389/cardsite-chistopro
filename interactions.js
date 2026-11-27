const menuToggle = document.querySelector('[data-menu-toggle]');
const menu = document.querySelector('[data-menu]');

function setMenu(open) {
  menuToggle?.setAttribute('aria-expanded', String(open));
  menuToggle?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  menuToggle?.classList.toggle('is-open', open);
  menu?.classList.toggle('is-open', open);
}

function menuIsOpen() {
  return menuToggle?.getAttribute('aria-expanded') === 'true';
}

if (menuToggle && menu) {
  setMenu(false);
  menuToggle.addEventListener('click', () => setMenu(!menuIsOpen()));

  document.addEventListener('click', (event) => {
    if (!menuIsOpen() || menuToggle.contains(event.target)) return;
    if (!menu.contains(event.target) || event.target.closest('a')) setMenu(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menuIsOpen()) return;
    setMenu(false);
    menuToggle.focus();
  });

  window.addEventListener('hashchange', () => setMenu(false));
  window.addEventListener('resize', () => {
    if (menuIsOpen() && !menuToggle.getClientRects().length) setMenu(false);
  }, { passive: true });
}

const contactTriggers = document.querySelectorAll('[data-contact-open]');

if (contactTriggers.length) {
  const services = [
    { title: 'Поддерживающая уборка', minimum: 2900, aliases: ['Поддерживающая', 'regular', 'support'] },
    { title: 'Генеральная уборка', minimum: 5500, aliases: ['Генеральная', 'deep', 'general'] },
    { title: 'Уборка после ремонта', minimum: 7900, aliases: ['После ремонта', 'post-renovation', 'renovation'] },
  ];
  const currency = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
  const contactEmail = document.body.dataset.contactEmail?.trim() || '';
  const hasEmail = /^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(contactEmail);
  const style = document.createElement('style');
  style.textContent = `
    body:has(.contact-dialog[open]) { overflow: hidden }
    .contact-dialog, .contact-dialog * { box-sizing: border-box }
    .contact-dialog {
      --contact-ink: #111b32;
      --contact-muted: #50607c;
      --contact-accent: #2452dc;
      width: min(36rem, calc(100% - 2rem));
      max-height: calc(100vh - 2rem);
      max-height: calc(100dvh - 2rem);
      padding: clamp(1.15rem, 5vw, 2.6rem);
      margin: auto;
      color: var(--contact-ink);
      background: #fff;
      border: 1px solid #dce7ff;
      border-radius: clamp(1.2rem, 5vw, 2rem);
      box-shadow: 0 30px 110px #0b1c5880;
      font: inherit;
      overscroll-behavior: contain;
    }
    .contact-dialog::backdrop { background: #0e1b3bbb; backdrop-filter: blur(8px) }
    .contact-dialog[open] { animation: contact-enter .32s cubic-bezier(.2,.8,.3,1) both }
    .contact-dialog[open]::backdrop { animation: contact-backdrop .24s ease both }
    @keyframes contact-enter { from { transform: translateY(12px) scale(.98); opacity: 0 } }
    @keyframes contact-backdrop { from { opacity: 0 } }
    .contact-dialog [hidden] { display: none !important }
    .contact-dialog__close {
      position: absolute;
      top: .8rem;
      right: .8rem;
      display: grid;
      width: 2.75rem;
      height: 2.75rem;
      place-items: center;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: #edf2ff;
      color: var(--contact-ink);
      font: 400 1.75rem/1 system-ui, sans-serif;
      cursor: pointer;
    }
    .contact-dialog__kicker {
      margin: 0 2.5rem .5rem 0;
      color: var(--contact-accent);
      font-size: .875rem;
      font-weight: 750;
      letter-spacing: .075em;
    }
    .contact-dialog h2 {
      margin: 0 1.5rem .65rem 0;
      font-size: clamp(1.85rem, 6.7vw, 2.65rem);
      font-weight: 760;
      line-height: 1.02;
      letter-spacing: -.055em;
    }
    .contact-dialog__intro { margin: 0 0 1.25rem; color: var(--contact-muted); line-height: 1.5 }
    .contact-dialog__grid { display: grid; grid-template-columns: 1fr 1.35fr; gap: .75rem }
    .contact-dialog__field { display: grid; gap: .35rem; margin: 0 0 .8rem; font-size: .9375rem; font-weight: 650 }
    .contact-dialog__field input, .contact-dialog__field select, .contact-dialog textarea {
      min-width: 0;
      min-height: 3rem;
      width: 100%;
      padding: .65rem .8rem;
      border: 1px solid #d6e0f4;
      border-radius: .7rem;
      background: #f9fbff;
      color: var(--contact-ink);
      font: inherit;
      font-size: 1rem;
      font-weight: 500;
    }
    .contact-dialog__field select {
      appearance: none;
      padding-right: 2.2rem;
      background: linear-gradient(45deg, transparent 50%, #47608e 50%) calc(100% - 1.12rem) 53% / .33rem .33rem no-repeat,
        linear-gradient(135deg, #47608e 50%, transparent 50%) calc(100% - .8rem) 53% / .33rem .33rem no-repeat #f9fbff;
    }
    .contact-dialog__field :is(input, select):focus, .contact-dialog textarea:focus { outline: 2px solid #7997ff; outline-offset: 1px }
    .contact-dialog__field [aria-invalid="true"] { border-color: #bc2445 }
    .contact-dialog__estimate {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: .2rem .8rem;
      margin: .1rem 0 .9rem;
      padding: .75rem .85rem;
      border-radius: .75rem;
      background: #edf3ff;
      color: #1b3d92;
      font-size: .9rem;
    }
    .contact-dialog__estimate output { font-size: 1.25rem; font-weight: 750; letter-spacing: -.035em }
    .contact-dialog__actions { display: flex; flex-wrap: wrap; gap: .55rem }
    .contact-dialog__action {
      display: inline-flex;
      justify-content: center;
      align-items: center;
      min-height: 3rem;
      padding: .6rem .95rem;
      border: 1px solid transparent;
      border-radius: .75rem;
      background: var(--contact-accent);
      color: #fff;
      font: inherit;
      font-size: .9375rem;
      font-weight: 700;
      text-align: center;
      text-decoration: none;
      cursor: pointer;
      transition: background .2s ease, transform .2s ease;
    }
    .contact-dialog__action--wide { width: 100% }
    .contact-dialog__action--muted { background: #edf2ff; color: #1b3d92 }
    .contact-dialog__action:hover { background: #1642c5 }
    .contact-dialog__action--muted:hover, .contact-dialog__close:hover { background: #dce7ff }
    .contact-dialog__action:active { transform: scale(.98) }
    .contact-dialog button:focus-visible, .contact-dialog a:focus-visible { outline: 2px solid #2452dc; outline-offset: 3px }
    .contact-dialog__note { margin: .65rem 0 0; font-size: .875rem; color: var(--contact-muted); line-height: 1.45 }
    .contact-dialog__status { min-height: 1.3em }
    .contact-dialog textarea { min-height: 8rem; resize: vertical; margin: 0 0 .75rem; line-height: 1.5 }
    @media (max-width: 380px) { .contact-dialog__grid { grid-template-columns: 1fr; gap: 0 } }
    @media (prefers-reduced-motion: reduce) {
      .contact-dialog[open], .contact-dialog[open]::backdrop { animation: none }
      .contact-dialog__action { transition: none }
    }
  `;
  document.head.append(style);

  const dialog = document.createElement('dialog');
  dialog.className = 'contact-dialog';
  dialog.setAttribute('aria-labelledby', 'contact-title');
  dialog.setAttribute('aria-describedby', 'contact-intro');
  dialog.innerHTML = `
    <button class="contact-dialog__close" type="button" data-contact-close aria-label="Закрыть">×</button>
    <p class="contact-dialog__kicker">ЧИСТО.ПРО</p>
    <h2 id="contact-title" tabindex="-1">Рассчитайте стоимость уборки</h2>
    <p class="contact-dialog__intro" id="contact-intro">Выберите тип уборки и укажите площадь.</p>
    <form data-contact-form>
      <label class="contact-dialog__field">
        Тип уборки
        <select name="service" required autofocus></select>
      </label>
      <div class="contact-dialog__grid">
        <label class="contact-dialog__field">
          Площадь, м²
          <input name="area" type="number" inputmode="decimal" min="1" step="any" placeholder="55" required>
        </label>
        <label class="contact-dialog__field">
          Телефон
          <input name="phone" type="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" maxlength="32" required>
        </label>
      </div>
      <div class="contact-dialog__estimate">
        <span>Стоимость по тарифу</span>
        <output name="estimate" aria-live="polite"></output>
      </div>
      <button class="contact-dialog__action contact-dialog__action--wide" type="submit">Подготовить заявку</button>
      <p class="contact-dialog__note">Точную стоимость определяют после уточнения деталей. ${hasEmail ? 'Заявку можно отправить из почтового приложения.' : 'Заявка формируется в браузере. Готовый текст можно скопировать или скачать.'}</p>
    </form>
    <div data-contact-result hidden>
      <textarea aria-label="Текст заявки" readonly></textarea>
      <div class="contact-dialog__actions">
        ${hasEmail ? '<a class="contact-dialog__action" data-contact-email>Открыть почту</a>' : ''}
        <button class="contact-dialog__action${hasEmail ? ' contact-dialog__action--muted' : ''}" type="button" data-contact-copy>Скопировать</button>
        <button class="contact-dialog__action contact-dialog__action--muted" type="button" data-contact-download>Скачать</button>
        <button class="contact-dialog__action contact-dialog__action--muted" type="button" data-contact-edit>Изменить</button>
      </div>
      <p class="contact-dialog__note contact-dialog__status" role="status" data-contact-status></p>
    </div>
  `;
  document.body.append(dialog);

  const title = dialog.querySelector('#contact-title');
  const intro = dialog.querySelector('#contact-intro');
  const form = dialog.querySelector('[data-contact-form]');
  const result = dialog.querySelector('[data-contact-result]');
  const service = form.elements.namedItem('service');
  const area = form.elements.namedItem('area');
  const phone = form.elements.namedItem('phone');
  const estimate = form.elements.namedItem('estimate');
  const draft = result.querySelector('textarea');
  const status = result.querySelector('[data-contact-status]');
  const copyButton = result.querySelector('[data-contact-copy]');
  let opener;
  let backdropPressed = false;

  for (const option of services) {
    service.add(new Option(option.title, option.title));
  }

  function selectedService() {
    return services.find((option) => option.title === service.value);
  }

  function updateEstimate() {
    estimate.value = `от ${currency.format(selectedService().minimum)} ₽`;
  }

  function showForm(focus = true) {
    title.textContent = 'Рассчитайте стоимость уборки';
    intro.textContent = 'Выберите тип уборки и укажите площадь.';
    copyButton.textContent = 'Скопировать';
    status.textContent = '';
    result.hidden = true;
    form.hidden = false;
    if (focus) service.focus();
  }

  function openDialog(trigger) {
    if (dialog.open) return;
    opener = trigger;
    const requestedService = trigger.dataset.service?.trim().toLocaleLowerCase('ru-RU');
    const choice = services.find((option) => [option.title, ...option.aliases]
      .some((name) => name.toLocaleLowerCase('ru-RU') === requestedService));
    if (choice) service.value = choice.title;
    updateEstimate();
    showForm(false);
    dialog.showModal();
    if (choice) area.focus();
    setMenu(false);
  }

  for (const trigger of contactTriggers) {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      openDialog(trigger);
    });
  }

  dialog.querySelector('[data-contact-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (opener?.getClientRects().length) opener.focus({ preventScroll: true });
    else if (menuToggle?.getClientRects().length) menuToggle.focus({ preventScroll: true });
  });

  function isBackdrop(event) {
    if (event.target !== dialog) return false;
    const bounds = dialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom;
  }

  dialog.addEventListener('pointerdown', (event) => { backdropPressed = isBackdrop(event); });
  dialog.addEventListener('pointerup', (event) => {
    if (backdropPressed && isBackdrop(event)) dialog.close();
    backdropPressed = false;
  });

  service.addEventListener('change', updateEstimate);
  phone.addEventListener('input', () => {
    phone.setCustomValidity('');
    phone.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const number = phone.value.trim();
    const digits = number.replace(/\D/g, '');
    if (!/^\+?[\d ()\-.]+$/.test(number) || digits.length < 10 || digits.length > 15) {
      phone.setCustomValidity('Укажите номер телефона с 10–15 цифрами.');
      phone.setAttribute('aria-invalid', 'true');
      phone.reportValidity();
      return;
    }

    draft.value = [
      'Заявка на уборку · ЧИСТО.ПРО',
      `Тип уборки: ${selectedService().title}`,
      `Площадь: ${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 }).format(area.valueAsNumber)} м²`,
      `Телефон: ${number}`,
      `Стоимость по тарифу: ${estimate.value}`,
    ].join('\n');

    if (hasEmail) {
      const subject = encodeURIComponent('Заявка на уборку · ЧИСТО.ПРО');
      const body = encodeURIComponent(draft.value);
      result.querySelector('[data-contact-email]').href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
    }

    title.textContent = 'Заявка подготовлена';
    intro.textContent = hasEmail ? 'Отправьте детали из почты или сохраните текст.' : 'Скопируйте или скачайте текст заявки.';
    form.hidden = true;
    result.hidden = false;
    title.focus();
  });

  copyButton.addEventListener('click', async () => {
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(draft.value);
        copied = true;
      } catch {
        // Selection is still available when clipboard access is restricted.
      }
    }

    if (!copied) {
      draft.focus();
      draft.select();
      try {
        copied = document.execCommand?.('copy') === true;
      } catch {
        // Keep the text selected for manual copying.
      }
    }

    status.textContent = copied ? 'Текст скопирован.' : 'Текст выделен и готов к копированию.';
    copyButton.textContent = copied ? 'Скопировано' : 'Скопировать';
    if (copied) copyButton.focus();
  });

  result.querySelector('[data-contact-download]').addEventListener('click', () => {
    const file = new Blob([draft.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const download = document.createElement('a');
    download.href = url;
    download.download = 'chisto-pro-zayavka.txt';
    download.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  result.querySelector('[data-contact-edit]').addEventListener('click', () => showForm());
}
