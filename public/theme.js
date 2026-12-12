(function () {
  var shift;
  try { shift = localStorage.getItem('shift'); } catch (e) {}
  document.documentElement.dataset.shift = shift || (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day');
})();
