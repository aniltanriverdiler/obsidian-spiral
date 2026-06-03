const GALLERY_ITEMS = [
  {
    title: 'Obsidian Study',
    index: 'IDX 01 / 2026',
    shortCaption: 'Mineral light held against a restrained identity system.',
    image: '/images/img1.jpg',
    alt: 'Obsidian Study visual archive frame',
    variant: 'dominant',
    width: 1600,
    height: 1200,
    described: true,
  },
  {
    title: 'Nocturne Frames',
    index: 'IDX 02 / 2026',
    shortCaption: 'Late-hour motion language paced like a held breath.',
    image: '/images/img2.jpg',
    alt: 'Nocturne Frames campaign still',
    variant: 'vertical',
    width: 1200,
    height: 1600,
  },
  {
    title: 'Velvet Index',
    index: 'IDX 03 / 2025',
    shortCaption: 'Soft evidence for rooms, garments, and private rituals.',
    image: '/images/img3.jpg',
    alt: 'Velvet Index publication study',
    variant: 'compact',
    width: 1200,
    height: 1200,
  },
  {
    title: 'Eclipse Archive',
    index: 'IDX 04 / 2025',
    shortCaption: 'Captions, thresholds, and darkness arranged as one index.',
    image: '/images/img4.jpg',
    alt: 'Eclipse Archive exhibition system',
    variant: 'wide',
    width: 1800,
    height: 1100,
    described: true,
  },
  {
    title: 'Silent Motion',
    index: 'IDX 05 / 2025',
    shortCaption: 'Title frames for ritual, labour, and weather.',
    image: '/images/img5.jpg',
    alt: 'Silent Motion title sequence frame',
    variant: 'vertical',
    width: 1200,
    height: 1600,
  },
  {
    title: 'Ashen Room',
    index: 'IDX 06 / 2024',
    shortCaption: 'Spatial signals for a listening room with a low ceiling.',
    image: '/images/img6.jpg',
    alt: 'Ashen Room spatial identity',
    variant: 'compact',
    width: 1400,
    height: 1400,
  },
  {
    title: 'Blackwater Notes',
    index: 'IDX 07 / 2024',
    shortCaption: 'Printed rules for tasting rooms and numbered editions.',
    image: '/images/img7.jpg',
    alt: 'Blackwater Notes brand detail',
    variant: 'slim',
    width: 1200,
    height: 1200,
  },
  {
    title: 'Afterimage Atlas',
    index: 'IDX 08 / 2024',
    shortCaption: 'A cultural map designed to feel discovered rather than announced.',
    image: '/images/img8.jpg',
    alt: 'Afterimage Atlas cultural campaign',
    variant: 'wide',
    width: 1800,
    height: 1100,
    described: true,
  },
  {
    title: 'Mineral Signal',
    index: 'IDX 09 / 2023',
    shortCaption: 'Fragrance studies where typography behaves like a trace.',
    image: '/images/img9.jpg',
    alt: 'Mineral Signal identity frame',
    variant: 'vertical',
    width: 1200,
    height: 1600,
  },
  {
    title: 'Low Sun Register',
    index: 'IDX 10 / 2023',
    shortCaption: 'A seasonal essay sequence on appetite, residue, and return.',
    image: '/images/img10.jpg',
    alt: 'Low Sun Register editorial campaign',
    variant: 'letterbox',
    width: 1800,
    height: 900,
    described: true,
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

  existingCards.forEach((card) => {
    if (!GALLERY_ITEMS.some((item) => item.image === card.dataset.galleryImage)) {
      card.remove();
    }
  });

  return [...grid.querySelectorAll('.gallery__card')];
}

function syncCard(card, item) {
  card.className = `gallery__card gallery__card--${item.variant} gallery-reveal`;
  card.dataset.galleryIndex = item.index;
  card.dataset.galleryTitle = item.title;
  card.dataset.galleryImage = item.image;
  card.dataset.galleryAlt = item.alt;
  card.removeAttribute('role');
  card.removeAttribute('tabindex');
  card.removeAttribute('aria-label');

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

  const text = document.createElement('div');
  text.className = 'gallery__caption-main';

  const title = document.createElement('h3');
  title.textContent = item.title;
  text.appendChild(title);

  if (item.described) {
    const copy = document.createElement('p');
    copy.textContent = item.shortCaption;
    text.appendChild(copy);
  }

  const meta = document.createElement('span');
  meta.className = 'gallery__meta';
  meta.textContent = item.index;

  caption.append(text, meta);
}

export function initGallery() {
  const cards = normalizeGalleryGrid();
  const cleanupFns = [];

  cards.forEach((card) => {
    const img = card.querySelector('img');

    if (!img || (img.complete && img.naturalWidth > 0)) {
      card.classList.add('is-loaded');
      return;
    }

    const onLoad = () => card.classList.add('is-loaded');
    const onError = () => card.classList.add('is-loaded');

    img.addEventListener('load', onLoad, { once: true });
    img.addEventListener('error', onError, { once: true });
    cleanupFns.push(() => {
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
    });
  });

  return () => {
    cleanupFns.forEach((cleanup) => cleanup());
  };
}
