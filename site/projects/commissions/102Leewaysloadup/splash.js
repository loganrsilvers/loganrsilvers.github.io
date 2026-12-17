// Click the spiky to slide the splash up and reveal the site.
(function () {
  var splash = document.getElementById('splash');
  var button = document.getElementById('splashButton');
  if (!splash || !button) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function finish() {
    splash.classList.add('is-gone');
    document.body.classList.remove('splash-open');
  }

  button.addEventListener('click', function () {
    button.disabled = true;
    if (reduce) { finish(); return; }
    splash.addEventListener('transitionend', finish, { once: true });
    splash.classList.add('is-leaving');
  });
})();
