const form = document.querySelector('#friend-form');
const confirmation = document.querySelector('.confirmation');
const galleryItems = [...document.querySelectorAll('.gallery-item')];
const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxCaption = document.querySelector('#lightbox-caption');
const heckerPopup = document.querySelector('#hecker-popup');
const popupTitle = document.querySelector('#hecker-popup-title');
const popupDetail = document.querySelector('.hecker-popup-detail');
const popupClose = document.querySelector('.hecker-popup-close');
let activeImage = 0;

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  confirmation.textContent = '';
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = 'sending to hecker...';

  try {
    const ajaxEndpoint = form.action.replace('https://formsubmit.co/', 'https://formsubmit.co/ajax/');
    const formValues = Object.fromEntries(new FormData(form).entries());
    const response = await fetch(ajaxEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(formValues),
    });
    if (!response.ok) throw new Error(`Submission failed: ${response.status}`);

    form.reset();
    popupTitle.textContent = 'hecker has received your application.';
    popupDetail.textContent = 'i will add you as friend when i am done hecking. maybe.';
    heckerPopup.classList.add('open');
    heckerPopup.setAttribute('aria-hidden', 'false');
    popupClose.focus();
  } catch (error) {
    popupTitle.textContent = 'hecker could not receive that.';
    popupDetail.textContent = 'the internet is being suspicious. try again in a moment.';
    heckerPopup.classList.add('open');
    heckerPopup.setAttribute('aria-hidden', 'false');
    popupClose.focus();
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'submit to hecker';
  }
});

function closeHeckerPopup() {
  heckerPopup.classList.remove('open');
  heckerPopup.setAttribute('aria-hidden', 'true');
  form.querySelector('button[type="submit"]').focus();
}

function showImage(index) {
  activeImage = (index + galleryItems.length) % galleryItems.length;
  const item = galleryItems[activeImage];
  const image = item.querySelector('img');
  lightboxImage.src = item.dataset.full;
  lightboxImage.alt = image.alt;
  lightboxCaption.textContent = item.dataset.caption;
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
}

function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  galleryItems[activeImage]?.focus();
}

galleryItems.forEach((item, index) => item.addEventListener('click', () => showImage(index)));
document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
popupClose.addEventListener('click', closeHeckerPopup);
document.querySelector('.previous').addEventListener('click', () => showImage(activeImage - 1));
document.querySelector('.next').addEventListener('click', () => showImage(activeImage + 1));
lightbox.addEventListener('click', (event) => { if (event.target === lightbox) closeLightbox(); });
heckerPopup.addEventListener('click', (event) => { if (event.target === heckerPopup) closeHeckerPopup(); });
document.addEventListener('keydown', (event) => {
  if (heckerPopup.classList.contains('open') && event.key === 'Escape') {
    closeHeckerPopup();
    return;
  }
  if (!lightbox.classList.contains('open')) return;
  if (event.key === 'Escape') closeLightbox();
  if (event.key === 'ArrowLeft') showImage(activeImage - 1);
  if (event.key === 'ArrowRight') showImage(activeImage + 1);
});
