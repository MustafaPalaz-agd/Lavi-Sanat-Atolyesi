const header = document.querySelector<HTMLElement>('[data-header]');

function onScroll() {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
}

onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* ---------- diyaloglar -------------------------------------------------- */

function openDialog(id: string) {
  const dialog = document.querySelector<HTMLDialogElement>(`[data-dialog="${id}"]`);
  if (!dialog) return;
  const mobile = document.querySelector<HTMLDialogElement>('[data-mobile-menu]');
  if (mobile?.open) {
    mobile.classList.remove('is-open');
    mobile.close();
    document.body.style.overflow = '';
    document.querySelector('[data-burger]')?.setAttribute('aria-expanded', 'false');
  }
  if (!dialog.open) dialog.showModal();
  document.body.style.overflow = 'hidden';
}

document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.addEventListener('close', () => {
    if (!document.querySelector('dialog[open]')) document.body.style.overflow = '';
  });
});

document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement | null;
  if (!target) return;

  const opener = target.closest<HTMLElement>('[data-open-dialog]');
  if (opener) {
    event.preventDefault();
    openDialog(opener.dataset.openDialog || '');
    return;
  }

  const closer = target.closest<HTMLElement>('[data-close-dialog]');
  if (closer) {
    const dialog = closer.closest<HTMLDialogElement>('dialog');
    dialog?.close();
    return;
  }

  if (target instanceof HTMLDialogElement && target.classList.contains('dialog')) {
    target.close();
  }
});

/* ---------- SSS --------------------------------------------------------- */

document.querySelectorAll<HTMLButtonElement>('.faq__q').forEach((button) => {
  button.addEventListener('click', () => {
    const item = button.closest<HTMLElement>('.faq__item');
    if (!item) return;
    const open = item.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
  });
});

/* ---------- harita: tıklayınca yükle ----------------------------------- */

document.querySelectorAll<HTMLButtonElement>('[data-load-map]').forEach((button) => {
  button.addEventListener('click', () => {
    const source = button.dataset.src;
    const holder = button.closest<HTMLElement>('.map');
    if (!source || !holder) return;
    const iframe = document.createElement('iframe');
    iframe.src = source;
    iframe.title = 'LAVİ Sanat Atölyesi konumu, Google Maps';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.allowFullscreen = true;
    holder.replaceChildren(iframe);
  });
});
