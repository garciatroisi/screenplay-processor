// Prevent flash of wrong theme on page load
(function () {
  try {
    let t = localStorage.getItem('liquid-xo-theme');
    if (t !== 'light' && t !== 'dark') t = 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
