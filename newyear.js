(function () {
  'use strict';

  var ENABLE_NEWYEAR = true;
  var layer = document.getElementById('newyear-layer');
  if (!ENABLE_NEWYEAR) {
    if (layer) layer.remove();
    return;
  }

  if (!layer) return;

  var output = document.getElementById('newyear-countdown');
  var decorations = layer.querySelector('.newyear-decorations');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timerId;

  if (!output) return;

  if (!reducedMotion && decorations) {
    var symbols = ['❄️', '🎄', '🎁'];
    for (var i = 0; i < 10; i++) {
      var decoration = document.createElement('span');
      decoration.className = 'newyear-decoration';
      decoration.textContent = symbols[i % symbols.length];
      decoration.style.setProperty('--x', (Math.random() * 96) + 'vw');
      decoration.style.setProperty('--duration', (14 + Math.random() * 12) + 's');
      decoration.style.setProperty('--delay', (-Math.random() * 24) + 's');
      decoration.style.setProperty('--size', (14 + Math.random() * 8) + 'px');
      decorations.appendChild(decoration);
    }
  }

  function updateCountdown() {
    var now = new Date();
    var newYear = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
    var remaining = newYear.getTime() - now.getTime();

    if (remaining < 24 * 60 * 60 * 1000) {
      output.textContent = 'С Новым годом! 🎉';
      return;
    }

    var totalSeconds = Math.max(0, Math.floor(remaining / 1000));
    var days = Math.floor(totalSeconds / 86400);
    var hours = Math.floor((totalSeconds % 86400) / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;

    output.textContent = days + ' дней ' +
      String(hours).padStart(2, '0') + ':' +
      String(minutes).padStart(2, '0') + ':' +
      String(seconds).padStart(2, '0');
  }

  updateCountdown();
  timerId = window.setInterval(updateCountdown, 1000);
  window.addEventListener('pagehide', function () {
    window.clearInterval(timerId);
  }, { once: true });
})();
