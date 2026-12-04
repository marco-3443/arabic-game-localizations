(function () {
  try {
    var lang = localStorage.getItem('site_lang') === 'en' ? 'en' : 'ar';
    var root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'en' ? 'ltr' : 'rtl';
    root.dataset.siteLang = lang;
    if (lang === 'en') {
      root.classList.add('i18n-loading');
      var style = document.createElement('style');
      style.id = 'aglEarlyI18nStyle';
      style.textContent = 'html.i18n-loading body{opacity:0 !important;}';
      document.head.appendChild(style);
      setTimeout(function () {
        root.classList.remove('i18n-loading');
      }, 300);
    }
  } catch (e) {
    // Ignore storage errors
  }
})();
