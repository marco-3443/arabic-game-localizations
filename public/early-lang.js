(function () {
  try {
    var root = document.documentElement;
    var lang = localStorage.getItem('site_lang') === 'en' ? 'en' : 'ar';
    root.lang = lang;
    root.dir = lang === 'en' ? 'ltr' : 'rtl';
    root.dataset.siteLang = lang;

    var layoutMode = 'sidebar_right';
    var sidebarWidth = '260px';
    try {
      var rawSettings = localStorage.getItem('site_runtime_settings');
      if (rawSettings) {
        var parsed = JSON.parse(rawSettings);
        if (parsed && parsed.layout_mode) layoutMode = parsed.layout_mode;
        if (parsed && parsed.sidebar_width_px) sidebarWidth = parsed.sidebar_width_px + 'px';
      }
    } catch (err) {
      // Ignore settings parse errors
    }
    root.dataset.layoutMode = layoutMode;
    root.style.setProperty('--sidebar-width', sidebarWidth);

    root.classList.add('shell-pending');
    var style = document.createElement('style');
    style.id = 'aglEarlyShellStyle';
    style.textContent =
      'html.shell-pending body{opacity:0 !important;visibility:hidden !important;}' +
      'html body{transition:opacity 0.12s ease;}';
    document.head.appendChild(style);

    setTimeout(function () {
      root.classList.remove('shell-pending');
      root.classList.remove('i18n-loading');
    }, 450);
  } catch (e) {
    // Ignore storage errors
  }
})();
