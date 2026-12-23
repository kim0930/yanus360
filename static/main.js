(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];

  const header = $('.header');
  const menu = $('.menu');
  function setMenu(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  menu.onclick = () => setMenu(!header.classList.contains('open'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e => {
    if (!header.contains(e.relatedTarget)) setMenu(false);
  });
  const links = all('#navigation a');
  const sections = links.map(link => $(link.hash));
  function highlight() {
    header.classList.toggle('scrolled', window.scrollY > 3);
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
    const current = atEnd ? sections.length - 1 :
      sections.reduce((prev, section, index) =>
        section.getBoundingClientRect().top <= header.offsetHeight + 60 ? index : prev, 0);
    links.forEach((link, index) => {
      link.classList.toggle('active', window.scrollY > 90 && current === index);
      if (current === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', highlight, {passive: true});
  highlight();

  const hero = $('.hero');
  const slides = all('.slide');
  const images = all('.scene-img');
  const overlay = $('#bim-switch');
  let active = 0;
  function showSlide(next) {
    active = (next + slides.length) % slides.length;
    hero.dataset.slide = active;
    slides.forEach((slide, index) => {
      slide.hidden = index !== active;
      slide.classList.toggle('enter', index === active);
    });
    $('.slide-n').textContent = String(active + 1).padStart(2, '0');
    $('.line span').style.transform = 'translateX(' + (100 * active) + '%)';
    overlay.hidden = active !== 0;
    showImage();
  }
  function showImage() {
    const physical = !active && overlay.getAttribute('aria-checked') === 'false';
    images.forEach((image, index) => image.classList.toggle('on', physical ? image.id === 'physical' : index === active));
  }
  $('#prev').onclick = () => showSlide(active - 1);
  $('#next').onclick = () => showSlide(active + 1);
  overlay.onclick = () => {
    overlay.setAttribute('aria-checked', String(overlay.getAttribute('aria-checked') !== 'true'));
    showImage();
  };
  let touch;
  hero.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive: true});
  hero.addEventListener('touchend', e => {
    if (!touch) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > 65 && Math.abs(dx) > 2 * Math.abs(end.clientY - touch.clientY)) {
      showSlide(active + (dx < 0 ? 1 : -1));
    }
    touch = null;
  }, {passive: true});

  const compare = $('.compare');
  const range = $('.compare input');
  const before = $('.before');
  range.oninput = () => {
    compare.style.setProperty('--split', range.value + '%');
    range.setAttribute('aria-valuetext', before.alt + ' ' + range.value + '%');
  };
  function showFeature(index) {
    all('.feature-menu button').forEach((button, n) => {
      button.setAttribute('aria-pressed', String(index === n));
    });
    all('.descriptions > div').forEach((item, n) => {item.hidden = index !== n;});
    $('#tour').hidden = index !== 0;
    compare.hidden = ![1, 2].includes(index);
    $('.notes').hidden = index !== 3;
    if (!compare.hidden) {
      const bim = index === 1;
      before.src = bim ? before.dataset.bim : before.dataset.early;
      before.alt = bim ? 'BIM 모델' : '5월 10일 · 설치 전';
      $('.compare .left').textContent = before.alt;
      $('.compare .right').textContent = bim ? '시공 현장' : '6월 15일 · 설치 후';
      range.value = 50;
      range.oninput();
    }
  }
  all('[data-feature]').forEach(button => {
    button.onclick = () => showFeature(Number(button.dataset.feature));
  });
  $('#explore').onclick = () => showFeature([0, 2, 3][active]);
  const points = all('.point');
  const owners = ['설비팀 · 검토 중', '안전팀 · 조치 완료', '시공팀 · 보완 요청'];
  points.forEach((point, index) => {
    point.onclick = () => {
      points.forEach(button => button.setAttribute('aria-pressed', String(button === point)));
      $('.note-info strong').textContent = point.getAttribute('aria-label');
      $('.note-info span').textContent = owners[index];
    };
  });

  const demo = $('#demo');
  const form = $('#demo-form');
  const submit = form.querySelector('.submit');
  const success = $('.success');
  const submitLabel = submit.innerHTML;
  all('[data-demo]').forEach(btn => {
    btn.onclick = () => {
      demo.showModal();
      demo.scrollTop = 0;
    };
  });
  all('[data-privacy]').forEach(btn => {
    btn.onclick = () => $('#privacy').showModal();
  });
  all('[data-close]').forEach(btn => {
    btn.onclick = () => btn.closest('dialog').close();
  });
  all('dialog').forEach(dialog => {
    dialog.addEventListener('click', e => {
      const r = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) {
        dialog.close();
      }
    });
  });
  demo.addEventListener('close', () => {
    if (!success.hidden) {
      success.hidden = true;
      form.hidden = false;
      demo.setAttribute('aria-labelledby', 'demo-title');
    }
  });

  if (!form.elements.company) return;
  const alert = $('#form-error');
  const controls = ['company', 'name', 'email', 'phone', 'message', 'consent'];
  function errorFor(field, message = '') {
    const input = form.elements[field];
    $('#' + field + '-error').textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
  controls.forEach(field => {
    form.elements[field].addEventListener('input', () => errorFor(field));
  });
  function displayErrors(errors) {
    let first;
    for (const field of controls) {
      errorFor(field, errors[field]?.[0]);
      if (errors[field] && !first) first = form.elements[field];
    }
    alert.textContent = errors.__all__?.[0] || '';
    first?.focus();
    return Boolean(first || alert.textContent);
  }
  function validate() {
    const errors = {};
    const fields = form.elements;
    if (!fields.company.value.trim()) errors.company = ['회사명을 입력해 주세요.'];
    if (!fields.name.value.trim()) errors.name = ['이름을 입력해 주세요.'];
    if (!fields.email.validity.valid) errors.email = ['올바른 이메일 주소를 입력해 주세요.'];
    if (!fields.consent.checked) errors.consent = ['개인정보 수집·이용에 동의해 주세요.'];
    return !displayErrors(errors);
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (submit.disabled || !validate()) return;
    submit.disabled = true;
    submit.textContent = '신청 접수 중…';
    form.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(form.action, {
        method: 'POST', body: new FormData(form),
        headers: {Accept: 'application/json'},
        signal: AbortSignal.timeout?.(20000)
      });
      const data = await response.json();
      if (!response.ok || data.ok !== true) {
        if (!data.errors || !displayErrors(data.errors)) throw new Error('Request failed');
        return;
      }
      form.reset();
      form.hidden = true;
      success.hidden = false;
      demo.setAttribute('aria-labelledby', 'success-title');
      if (demo.open) success.focus();
    } catch {
      alert.textContent = '접수 결과를 확인할 수 없습니다. 연결을 확인한 뒤 다시 시도해 주세요.';
    } finally {
      submit.disabled = false;
      submit.innerHTML = submitLabel;
      form.removeAttribute('aria-busy');
    }
  });
})();
