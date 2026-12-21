const counter = document.querySelector('.visitor-count');

if (location.hostname === 'realhecker.vercel.app') {
  const badge = new Image();
  badge.alt = 'Website visits today and in total';
  badge.onload = () => counter.replaceChildren(badge);
  badge.onerror = () => { counter.textContent = 'counter unavailable'; };
  badge.src = 'https://hitscounter.dev/api/hit?url=https%3A%2F%2Frealhecker.vercel.app%2F&label=visits&icon=eye&color=%23bd8f30&message=&style=flat&tz=Asia%2FKolkata';
} else {
  counter.textContent = 'available on the published site';
}
