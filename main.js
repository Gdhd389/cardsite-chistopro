const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

if (!motionPreference.matches && 'IntersectionObserver' in window) {
  const sections = document.querySelectorAll('[data-reveal]');
  const reveal = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add('is-visible');
      observer.unobserve(target);
    });
  }, { threshold: 0.12 });

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top < innerHeight) return;
    section.classList.add('will-reveal');
    reveal.observe(section);
  });

  motionPreference.addEventListener('change', (event) => {
    if (!event.matches) return;
    reveal.disconnect();
    sections.forEach((section) => section.classList.add('is-visible'));
  }, { once: true });
}

const hero = document.querySelector('[data-hero-media]');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
if (hero && finePointer.matches) {
  hero.addEventListener('pointermove', (event) => {
    if (motionPreference.matches) return;
    const { left, top, width, height } = hero.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    hero.style.setProperty('--photo-x', `${x * -12}px`);
    hero.style.setProperty('--photo-y', `${y * -12}px`);
    hero.style.setProperty('--light-x', `${50 + x * 60}%`);
    hero.style.setProperty('--light-y', `${50 + y * 60}%`);
  });
  hero.addEventListener('pointerleave', () => {
    ['--photo-x', '--photo-y', '--light-x', '--light-y'].forEach((property) => {
      hero.style.removeProperty(property);
    });
  });
}

const faqItems = Array.from(document.querySelectorAll('.faq details'));
faqItems.forEach((item) => item.addEventListener('toggle', () => {
  if (!item.open) return;
  faqItems.forEach((sibling) => {
    if (sibling !== item) sibling.open = false;
  });
}));
