const GALLERY_ITEMS = [
  {
    title: 'Obsidian Study',
    index: '001 / 2026',
    caption: 'Image direction for a shadow-led identity system built around restraint and mineral light.',
    shortCaption: 'Shadow-led identity studies built around restraint and mineral light.',
    image: '/images/img1.jpg',
    alt: 'Obsidian Study visual archive frame',
    variant: 'lg',
    width: 1600,
    height: 1200,
  },
  {
    title: 'Nocturne Frames',
    index: '002 / 2026',
    caption: 'A motion language for a late-hour cinema programme, paced like a held breath.',
    shortCaption: 'Late-hour motion language paced like a held breath.',
    image: '/images/img2.jpg',
    alt: 'Nocturne Frames campaign still',
    variant: 'tall',
    width: 1200,
    height: 1600,
  },
  {
    title: 'Velvet Index',
    index: '003 / 2025',
    caption: 'Editorial fragments for a private collection of rooms, garments, and soft evidence.',
    shortCaption: 'Editorial fragments for rooms, garments, and soft evidence.',
    image: '/images/img3.jpg',
    alt: 'Velvet Index publication study',
    variant: 'sm',
    width: 1200,
    height: 1200,
  },
  {
    title: 'Eclipse Archive',
    index: '004 / 2025',
    caption: 'A gallery identity where captions, thresholds, and darkness form one continuous index.',
    shortCaption: 'Captions, thresholds, and darkness as one continuous index.',
    image: '/images/img4.jpg',
    alt: 'Eclipse Archive exhibition system',
    variant: 'wide',
    width: 1800,
    height: 1100,
  },
  {
    title: 'Silent Motion',
    index: '005 / 2025',
    caption: 'Title frames and transition rules for a documentary on ritual, labour, and weather.',
    shortCaption: 'Title frames for a documentary on ritual, labour, and weather.',
    image: '/images/img5.jpg',
    alt: 'Silent Motion title sequence frame',
    variant: 'tall',
    width: 1200,
    height: 1600,
  },
  {
    title: 'Ashen Room',
    index: '006 / 2024',
    caption: 'Spatial signals for a listening room with a low ceiling and a long memory.',
    shortCaption: 'Spatial signals for a listening room with a low ceiling.',
    image: '/images/img6.jpg',
    alt: 'Ashen Room spatial identity',
    variant: 'sm',
    width: 1400,
    height: 1400,
  },
  {
    title: 'Blackwater Notes',
    index: '007 / 2024',
    caption: 'A small printed system for tasting rooms, field notes, and numbered editions.',
    shortCaption: 'Printed rules for tasting rooms, field notes, and numbered editions.',
    image: '/images/img7.jpg',
    alt: 'Blackwater Notes brand detail',
    variant: 'sm',
    width: 1200,
    height: 1200,
  },
  {
    title: 'Afterimage Atlas',
    index: '008 / 2024',
    caption: 'Campaign frames for a cultural map designed to feel discovered rather than announced.',
    shortCaption: 'A cultural map designed to feel discovered rather than announced.',
    image: '/images/img8.jpg',
    alt: 'Afterimage Atlas cultural campaign',
    variant: 'wide',
    width: 1800,
    height: 1100,
  },
  {
    title: 'Mineral Signal',
    index: '009 / 2023',
    caption: 'Identity studies for a fragrance object where typography behaves like a trace.',
    shortCaption: 'Fragrance identity studies where typography behaves like a trace.',
    image: '/images/img9.jpg',
    alt: 'Mineral Signal identity frame',
    variant: 'tall',
    width: 1200,
    height: 1600,
  },
  {
    title: 'Low Sun Register',
    index: '010 / 2023',
    caption: 'An image sequence for a seasonal essay series on appetite, residue, and return.',
    shortCaption: 'A seasonal essay sequence on appetite, residue, and return.',
    image: '/images/img10.jpg',
    alt: 'Low Sun Register editorial campaign',
    variant: 'wide',
    width: 1800,
    height: 900,
  },
];

function normalizeGalleryGrid() {
  const grid = document.querySelector('.gallery__grid');
  if (!grid) return [];

  const existingCards = [...grid.querySelectorAll('.gallery__card')];
  const cardsByImage = new Map(existingCards.map((card) => [card.dataset.galleryImage, card]));

  GALLERY_ITEMS.forEach((item) => {
    const card = cardsByImage.get(item.image) ?? document.createElement('figure');

    syncCard(card, item);

    grid.appendChild(card);
  });

  return [...grid.querySelectorAll('.gallery__card')];
}

function syncCard(card, item) {
  card.className = `gallery__card gallery__card--${item.variant} gallery-reveal`;
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', `Open ${item.title} preview`);
  card.dataset.galleryIndex = item.index;
  card.dataset.galleryTitle = item.title;
  card.dataset.galleryCaption = item.caption;
  card.dataset.galleryImage = item.image;
  card.dataset.galleryAlt = item.alt;

  let image = card.querySelector('img');
  if (!image) {
    image = document.createElement('img');
    card.appendChild(image);
  }

  image.src = item.image;
  image.alt = item.alt;
  image.width = item.width;
  image.height = item.height;
  image.loading = 'lazy';
  image.decoding = 'async';

  let caption = card.querySelector('.gallery__caption');
  if (!caption) {
    caption = document.createElement('figcaption');
    caption.className = 'gallery__caption';
    card.appendChild(caption);
  }

  caption.innerHTML = '';

  const title = document.createElement('h3');
  title.textContent = item.title;
  const meta = document.createElement('span');
  meta.className = 'gallery__meta';
  meta.textContent = item.index;
  const copy = document.createElement('p');
  copy.textContent = item.shortCaption;

  caption.append(title, meta, copy);
}

export function initGallery({ onOpen, onClose } = {}) {
  const cards = normalizeGalleryGrid();
  const lightbox = document.querySelector('.lightbox');

  if (!cards.length || !lightbox) {
    return () => {};
  }

  const items = cards.map((card) => ({
    card,
    image: card.dataset.galleryImage,
    alt: card.dataset.galleryAlt,
    title: card.dataset.galleryTitle,
    index: card.dataset.galleryIndex,
    caption: card.dataset.galleryCaption,
  }));

  const refs = {
    backdrop: lightbox.querySelector('.lightbox__backdrop'),
    image: lightbox.querySelector('.lightbox__image'),
    meta: lightbox.querySelector('.lightbox__meta'),
    title: lightbox.querySelector('.lightbox__title'),
    caption: lightbox.querySelector('.lightbox__caption'),
    prev: lightbox.querySelector('.lightbox__button--prev'),
    next: lightbox.querySelector('.lightbox__button--next'),
    close: lightbox.querySelector('.lightbox__button--close'),
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canTilt = window.matchMedia('(hover: hover) and (pointer: fine)');
  let activeIndex = 0;
  let isOpen = false;
  let previousFocus = null;
  let closeTimer = 0;

  const cleanupFns = [];

  function setLoadedState(img) {
    const card = img.closest('.gallery__card');

    if (img.complete && img.naturalWidth > 0) {
      card?.classList.add('is-loaded');
      return;
    }

    const onLoad = () => card?.classList.add('is-loaded');
    const onError = () => card?.classList.add('is-loaded');

    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
    cleanupFns.push(() => {
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
    });
  }

  function renderItem(index) {
    const item = items[index];
    activeIndex = index;
    refs.image.classList.remove('is-loaded');
    refs.image.src = item.image;
    refs.image.alt = item.alt;
    if (refs.image.complete && refs.image.naturalWidth > 0) {
      refs.image.classList.add('is-loaded');
    }
    refs.meta.textContent = item.index;
    refs.title.textContent = item.title;
    refs.caption.textContent = item.caption;
    refs.prev.setAttribute('aria-label', `Previous image, currently ${item.title}`);
    refs.next.setAttribute('aria-label', `Next image, currently ${item.title}`);
  }

  function openLightbox(index) {
    window.clearTimeout(closeTimer);
    previousFocus = document.activeElement;
    renderItem(index);
    lightbox.hidden = false;
    lightbox.setAttribute('aria-hidden', 'false');
    lightbox.classList.add('is-open');
    document.body.classList.add('is-lightbox-open');
    onOpen?.();
    isOpen = true;

    requestAnimationFrame(() => {
      refs.close.focus();
    });
  }

  function closeLightbox() {
    if (!isOpen) return;

    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-lightbox-open');
    onClose?.();
    isOpen = false;

    closeTimer = window.setTimeout(() => {
      lightbox.hidden = true;
      refs.image.removeAttribute('src');
      refs.image.classList.remove('is-loaded');
    }, 260);

    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus();
    }
  }

  function showNext(direction) {
    const nextIndex = (activeIndex + direction + items.length) % items.length;
    renderItem(nextIndex);
  }

  function trapFocus(event) {
    if (event.key !== 'Tab' || !isOpen) return;

    const focusable = [...lightbox.querySelectorAll('button:not([disabled])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onKeydown(event) {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showNext(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showNext(-1);
    } else {
      trapFocus(event);
    }
  }

  function setTilt(card, event) {
    if (!canTilt.matches || reduceMotion.matches || isOpen) return;

    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    card.classList.add('is-tilting');
    card.style.setProperty('--tilt-x', `${(-y * 3).toFixed(2)}deg`);
    card.style.setProperty('--tilt-y', `${(x * 3).toFixed(2)}deg`);
    card.style.setProperty('--shift-x', `${(x * 5).toFixed(2)}px`);
    card.style.setProperty('--shift-y', `${(y * 5).toFixed(2)}px`);
  }

  function resetTilt(card) {
    card.classList.remove('is-tilting');
    card.style.removeProperty('--tilt-x');
    card.style.removeProperty('--tilt-y');
    card.style.removeProperty('--shift-x');
    card.style.removeProperty('--shift-y');
  }

  cards.forEach((card, index) => {
    const img = card.querySelector('img');
    if (img) setLoadedState(img);

    const onClick = () => openLightbox(index);
    const onCardKeydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      openLightbox(index);
    };
    const onPointerMove = (event) => setTilt(card, event);
    const onPointerLeave = () => resetTilt(card);

    card.addEventListener('click', onClick);
    card.addEventListener('keydown', onCardKeydown);
    card.addEventListener('pointermove', onPointerMove);
    card.addEventListener('pointerleave', onPointerLeave);

    cleanupFns.push(() => {
      card.removeEventListener('click', onClick);
      card.removeEventListener('keydown', onCardKeydown);
      card.removeEventListener('pointermove', onPointerMove);
      card.removeEventListener('pointerleave', onPointerLeave);
    });
  });

  const onLightboxImageLoad = () => refs.image.classList.add('is-loaded');
  refs.image.addEventListener('load', onLightboxImageLoad);
  const showPrevious = () => showNext(-1);
  const showFollowing = () => showNext(1);

  refs.backdrop.addEventListener('click', closeLightbox);
  refs.close.addEventListener('click', closeLightbox);
  refs.next.addEventListener('click', showFollowing);
  refs.prev.addEventListener('click', showPrevious);
  document.addEventListener('keydown', onKeydown);

  cleanupFns.push(() => {
    refs.image.removeEventListener('load', onLightboxImageLoad);
    refs.backdrop.removeEventListener('click', closeLightbox);
    refs.close.removeEventListener('click', closeLightbox);
    refs.next.removeEventListener('click', showFollowing);
    refs.prev.removeEventListener('click', showPrevious);
    document.removeEventListener('keydown', onKeydown);
  });

  return () => {
    closeLightbox();
    cleanupFns.forEach((cleanup) => cleanup());
    cards.forEach(resetTilt);
  };
}
