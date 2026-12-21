const photos = [...document.querySelectorAll('.archive-item')];
const viewer = document.querySelector('.archive-viewer');
const viewerImage = viewer.querySelector('img');
const caption = viewer.querySelector('figcaption');
let current = 0;
let opener;

function showPhoto(index) {
  current = (index + photos.length) % photos.length;
  const source = photos[current].querySelector('img');
  viewerImage.src = source.src;
  viewerImage.alt = source.alt;
  caption.textContent = `${photos[current].dataset.caption}  ·  ${current + 1} / ${photos.length}`;
}
photos.forEach((photo, index) => photo.addEventListener('click', () => {
  opener = photo;
  showPhoto(index);
  viewer.showModal();
  viewer.querySelector('.archive-close').focus();
}));
viewer.querySelector('.archive-close').addEventListener('click', () => viewer.close());
viewer.querySelector('.archive-prev').addEventListener('click', () => showPhoto(current - 1));
viewer.querySelector('.archive-next').addEventListener('click', () => showPhoto(current + 1));
viewer.addEventListener('close', () => opener?.focus());
viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1);
  if (event.key === 'ArrowRight') showPhoto(current + 1);
});
