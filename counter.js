const counter = document.querySelector('.visitor-count');

if (location.hostname === 'realhecker.vercel.app') {
  fetch('https://hitscounter.dev/api/hit?url=https%3A%2F%2Frealhecker.vercel.app%2F&label=visits&icon=eye&color=%23bd8f30&message=&style=flat&tz=Asia%2FKolkata', { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error('Counter unavailable');
      return response.text();
    })
    .then((svg) => {
      const title = new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('title')?.textContent;
      const total = title?.match(/\/\s*([\d,]+)\s*$/)?.[1];
      if (!total) throw new Error('Unexpected counter response');
      counter.textContent = total;
    })
    .catch(() => { counter.textContent = 'counter unavailable'; });
} else {
  counter.textContent = 'available on the published site';
}
