// Everything that used to sit inline in index.html, so _headers can refuse inline scripts altogether.
// Loaded without defer, right after the splash: the theme and the splash are set before anything is drawn.
document.documentElement.classList.add('js');
document.body.dataset.theme = matchMedia('(prefers-color-scheme: light)').matches ? 'white' : 'dark';
try {
  if (localStorage.getItem('spark.session')) {
    const sp = document.getElementById('splash');
    if (localStorage.getItem('temida.splash')) sp.className += ' quiet'; else localStorage.setItem('temida.splash', '1');
    sp.hidden = false;
  }
} catch (e) { /* private mode */ }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

document.addEventListener('DOMContentLoaded', () => {
  // script.js, which owns setActiveCase, only loads after sign-in; these buttons are hidden until then.
  document.querySelectorAll('.cs-btn').forEach(b => b.addEventListener('click', () => window.briefOpenCase && window.briefOpenCase(b.dataset.case)));
  document.querySelector('.strip .print-btn').addEventListener('click', () => window.print());
});
