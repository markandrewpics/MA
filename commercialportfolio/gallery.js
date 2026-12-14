(() => {
  const figures = [...document.querySelectorAll('.gallery figure')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#count');
  const dialog = document.querySelector('#viewer');
  const fullPhoto = document.querySelector('#full-photo');
  const caption = document.querySelector('#caption');
  const position = document.querySelector('#position');
  const previous = document.querySelector('.previous');
  const next = document.querySelector('.next');
  let selected = 0;
  let returnFocus = null;
  const visiblePhotos = () => figures.filter(figure => !figure.hidden);

  document.querySelector('.filters').hidden = false;
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    figures.forEach(figure => { figure.hidden = button.dataset.filter !== 'All' && figure.dataset.category !== button.dataset.filter; });
    const amount = visiblePhotos().length;
    count.textContent = `${amount} photograph${amount === 1 ? '' : 's'}`;
  }));

  function displayPhoto(index) {
    const photos = visiblePhotos();
    selected = Math.max(0, Math.min(index, photos.length - 1));
    const figure = photos[selected];
    const image = figure.querySelector('img');
    fullPhoto.src = figure.querySelector('a').href;
    fullPhoto.alt = image.alt;
    caption.textContent = image.alt;
    position.textContent = `${selected + 1} of ${photos.length}`;
    previous.disabled = selected === 0;
    next.disabled = selected === photos.length - 1;
  }

  figures.forEach(figure => figure.querySelector('a').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    returnFocus = event.currentTarget;
    displayPhoto(visiblePhotos().indexOf(figure));
    dialog.showModal();
    document.body.classList.add('viewing');
    dialog.querySelector('.close').focus();
  }));
  previous.addEventListener('click', () => displayPhoto(selected - 1));
  next.addEventListener('click', () => displayPhoto(selected + 1));
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('viewing');
    returnFocus?.focus();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); displayPhoto(selected - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); displayPhoto(selected + 1); }
  });
  dialog.addEventListener('click', event => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
})();
