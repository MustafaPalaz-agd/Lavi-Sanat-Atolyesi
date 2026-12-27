import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- başlık satırlarını böl -------------------------------------- */

function splitIntoLines(element: HTMLElement): HTMLElement[] {
  const source = element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  if (!source) return [];

  const words = source.split(' ');
  element.textContent = '';
  const probe: HTMLElement[] = [];
  words.forEach((word, index) => {
    const span = document.createElement('span');
    span.className = 'w';
    span.textContent = word;
    span.style.display = 'inline-block';
    element.appendChild(span);
    if (index < words.length - 1) element.appendChild(document.createTextNode(' '));
    probe.push(span);
  });

  const rows: HTMLElement[][] = [];
  let currentTop: number | null = null;
  for (const span of probe) {
    const top = span.offsetTop;
    if (currentTop === null || Math.abs(top - currentTop) > 2) {
      rows.push([]);
      currentTop = top;
    }
    rows[rows.length - 1].push(span);
  }

  element.textContent = '';
  const inners: HTMLElement[] = [];
  for (const row of rows) {
    const line = document.createElement('span');
    line.className = 'ln';
    const inner = document.createElement('span');
    inner.textContent = row.map((word) => word.textContent).join(' ');
    line.appendChild(inner);
    element.appendChild(line);
    inners.push(inner);
  }
  return inners;
}

if (!reduced) {
  /* ---------- sayfa açılışı -------------------------------------------- */

  const hero = document.querySelector<HTMLElement>('.hero');
  if (hero) {
    const titleChars = hero.querySelectorAll<HTMLElement>('.hero__title .ch');
    const items = hero.querySelectorAll<HTMLElement>('[data-hero-item]');
    const art = hero.querySelector<HTMLElement>('[data-hero-art]');
    const horizon = hero.querySelector<HTMLElement>('.hero__horizon');
    const sun = hero.querySelector<HTMLElement>('.hero__sun');
    const mirror = hero.querySelector<HTMLElement>('.hero__mirror');

    const timeline = gsap.timeline({ defaults: { ease: 'power4.out' } });

    if (horizon) {
      timeline.to(horizon, { scaleX: 1, duration: 1.2, ease: 'power3.inOut' }, 0);
    }

    if (sun) {
      timeline.to(sun, { y: 0, opacity: 1, duration: 1.35 }, 0.1);
    }

    if (titleChars.length) {
      timeline.to(
        titleChars,
        { y: 0, opacity: 1, rotate: 0, duration: 1.15, stagger: 0.075 },
        0.12,
      );
    }

    if (mirror) {
      timeline.to(mirror, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0.55);
    }

    if (art) {
      timeline.to(
        art,
        { opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 1.2, ease: 'power3.inOut' },
        0.2,
      );
    }

    if (items.length) {
      timeline.to(items, { y: 0, opacity: 1, duration: 0.9, stagger: 0.07 }, 0.5);
    }
  }

  /* ---------- bölüm girişleri ------------------------------------------ */

  gsap.utils.toArray<HTMLElement>('[data-reveal="image"]').forEach((element) => {
    gsap.fromTo(
      element,
      { clipPath: 'inset(0 0 100% 0)' },
      {
        clipPath: 'inset(0 0 0% 0)',
        duration: 1.15,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
      },
    );
  });

  gsap.utils.toArray<HTMLElement>('[data-reveal="line"]').forEach((element) => {
    gsap.to(element, {
      scaleX: 1,
      duration: 1.1,
      ease: 'power3.inOut',
      scrollTrigger: { trigger: element, start: 'top 92%', once: true },
    });
  });

  const revealTargets = gsap.utils.toArray<HTMLElement>('[data-reveal]:not([data-reveal="image"]):not([data-reveal="line"])');
  if (revealTargets.length) {
    gsap.set(revealTargets, { opacity: 0, y: 26 });
    ScrollTrigger.batch(revealTargets, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.85,
          ease: 'power3.out',
          stagger: 0.07,
          overwrite: true,
        });
      },
    });
  }

  /* ---------- satır satır başlıklar ------------------------------------ */

  document.querySelectorAll<HTMLElement>('[data-split]').forEach((element) => {
    const inners = splitIntoLines(element);
    if (!inners.length) return;
    inners.forEach((inner) => gsap.set(inner, { y: Math.ceil(inner.offsetHeight * 1.2 + 8) }));
    gsap.to(inners, {
      y: 0,
      duration: 1.05,
      ease: 'power4.out',
      stagger: 0.08,
      scrollTrigger: { trigger: element, start: 'top 86%', once: true },
    });
  });

  /* ---------- parallax -------------------------------------------------- */

  const parallax = gsap.matchMedia();
  parallax.add('(min-width: 780px)', () => {
    gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((element) => {
      const image = element.querySelector('img');
      if (!image) return;
      gsap.fromTo(
        image,
        { yPercent: -3, scale: 1.06 },
        {
          yPercent: 3,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: {
            trigger: element,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        },
      );
    });
  });

} else {
  gsap.set('[data-reveal], [data-hero-item]', { clearProps: 'all' });
}

root.dataset.animReady = '1';

/* ---------- görseller yüklendikten sonra ölçüleri düzelt ---------------- */

window.addEventListener('load', () => {
  ScrollTrigger.refresh();
});

let resizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
});

window.addEventListener('lavi:layout', () => ScrollTrigger.refresh());
