import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteSettings, initSiteTheme } from '../core/theme-engine.js';
import { autoTranslateToEn, hasArabicText } from '../lib/auto-translate.js';
import { applyStaticI18n, getSiteLang, setSiteLang, t } from '../lib/i18n.js';
import { renderBrandLogo } from './brand-logo.js';
import { initSlidingPill } from './juice-engine.js';

const BASE = import.meta.env.BASE_URL;
export const PATREON_URL = 'https://www.patreon.com/cw/wessam_alghamdy63';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderLangSwitch() {
  const lang = getSiteLang();
  return `
    <div dir="ltr" class="lang-pill-switch" role="group" aria-label="Language Switch">
      <button type="button" data-lang-pick="ar" class="lang-pill-half ${lang === 'ar' ? 'active' : ''}" aria-pressed="${lang === 'ar'}">AR</button>
      <button type="button" data-lang-pick="en" class="lang-pill-half ${lang === 'en' ? 'active' : ''}" aria-pressed="${lang === 'en'}">EN</button>
    </div>
  `;
}

function sanitizeBannerHref(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw) || raw.startsWith('/') || raw.startsWith('./')) {
    return raw;
  }
  return '';
}

function applyAnnouncementBanner(settings, isAdmin) {
  const existing = document.getElementById('siteAnnouncementBanner');
  if (existing) existing.remove();

  const mainEl = document.querySelector('main');
  if (!mainEl) return;

  let dismissed = false;
  try {
    dismissed = sessionStorage.getItem('agl_banner_dismissed') === settings.banner_text;
  } catch {
    dismissed = false;
  }

  const showMaintAdminNotice = settings.maintenance_mode && isAdmin;
  const showAnnouncement =
    settings.banner_enabled && String(settings.banner_text || '').trim().length > 0 && !dismissed;

  if (!showMaintAdminNotice && !showAnnouncement) return;

  const typeStyles = {
    info: 'bg-[var(--accent-primary)]/15 border-[var(--border-accent)] text-slate-100',
    success: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-100',
    warning: 'bg-amber-500/15 border-amber-500/35 text-amber-100',
    urgent: 'bg-rose-500/15 border-rose-500/40 text-rose-100',
  };
  const typeIcons = {
    info: '📢',
    success: '✅',
    warning: '⚠️',
    urgent: '🚨',
  };

  const container = document.createElement('div');
  container.id = 'siteAnnouncementBanner';
  container.className = 'site-container pt-4 space-y-2';

  let html = '';
  if (showMaintAdminNotice) {
    html += `
      <div class="rounded-xl px-4 py-2.5 border border-amber-500/40 bg-amber-500/15 text-amber-100 text-xs sm:text-sm font-extrabold flex flex-wrap items-center justify-between gap-2">
        <span>${escapeHtml(t('maint_admin_notice'))}</span>
        <a href="${BASE}site-settings.html" class="underline hover:text-white">${escapeHtml(t('maint_manage_link'))}</a>
      </div>
    `;
  }

  if (showAnnouncement) {
    const isEn = getSiteLang() === 'en';
    const cls = typeStyles[settings.banner_type] || typeStyles.info;
    const icon = typeIcons[settings.banner_type] || '📢';
    const safeHref = sanitizeBannerHref(settings.banner_link);
    const linkLabel = isEn
      ? settings.banner_link_label_en || t('banner_details_default')
      : settings.banner_link_label || t('banner_details_default');
    const bannerMsg = isEn
      ? settings.banner_text_en || (hasArabicText(settings.banner_text) ? '' : settings.banner_text)
      : settings.banner_text;
    html += `
      <div class="rounded-xl px-4 py-3 border ${cls} text-xs sm:text-sm font-extrabold flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 min-w-0">
          <span aria-hidden="true">${icon}</span>
          <span data-live-banner-text>${escapeHtml(bannerMsg || settings.banner_text)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${
            safeHref
              ? `<a href="${escapeHtml(safeHref)}" class="px-3 py-1 rounded-lg bg-black/25 hover:bg-black/40 border border-white/15 text-xs font-black transition">${escapeHtml(linkLabel)}</a>`
              : ''
          }
          ${
            settings.banner_dismissible
              ? '<button type="button" data-dismiss-banner aria-label="Close" class="px-2 py-1 rounded-lg bg-black/20 hover:bg-black/40 text-xs font-black cursor-pointer">✕</button>'
              : ''
          }
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
  mainEl.parentNode.insertBefore(container, mainEl);

  if (getSiteLang() === 'en' && !settings.banner_text_en && hasArabicText(settings.banner_text)) {
    const textEl = container.querySelector('[data-live-banner-text]');
    void autoTranslateToEn(settings.banner_text, '').then((tr) => {
      if (tr && textEl) textEl.textContent = tr;
    });
  }

  const dismissBtn = container.querySelector('[data-dismiss-banner]');
  if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
      try {
        sessionStorage.setItem('agl_banner_dismissed', settings.banner_text || '');
      } catch {
        // Ignore storage error
      }
      container.remove();
    });
  }
}

function applyWelcomeModal(settings) {
  const existing = document.getElementById('siteWelcomeModal');
  if (existing) existing.remove();

  if (!settings.welcome_modal_enabled || !String(settings.welcome_modal_body || '').trim()) {
    return;
  }

  let seen = false;
  try {
    seen = sessionStorage.getItem('agl_welcome_seen') === `${settings.welcome_modal_title}|${settings.welcome_modal_body}`;
  } catch {
    seen = false;
  }
  if (seen) return;

  const isEn = getSiteLang() === 'en';
  const modalTitle = isEn ? settings.welcome_modal_title_en || settings.welcome_modal_title : settings.welcome_modal_title;
  const modalBody = isEn
    ? settings.welcome_modal_body_en || (hasArabicText(settings.welcome_modal_body) ? '' : settings.welcome_modal_body)
    : settings.welcome_modal_body;

  const modal = document.createElement('div');
  modal.id = 'siteWelcomeModal';
  modal.setAttribute('dir', isEn ? 'ltr' : 'rtl');
  modal.className = 'fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4';
  modal.innerHTML = `
    <div class="max-w-lg w-full surface-card rounded-2xl p-6 sm:p-7 space-y-4 border-[var(--border-accent)]">
      <div class="flex items-start justify-between gap-3">
        <h2 class="text-xl sm:text-2xl font-black text-white">${escapeHtml(modalTitle || '')}</h2>
        <button type="button" data-close-welcome class="btn-ghost px-2.5 py-1 text-sm">✕</button>
      </div>
      <p data-live-welcome-body class="text-sm sm:text-base text-slate-200 font-bold leading-relaxed whitespace-pre-wrap">${escapeHtml(modalBody || settings.welcome_modal_body)}</p>
      <div class="pt-2 flex justify-end">
        <button type="button" data-close-welcome class="btn-gold text-sm px-5 py-2">${escapeHtml(t('welcome_continue'))}</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  if (isEn && !settings.welcome_modal_body_en && hasArabicText(settings.welcome_modal_body)) {
    const bodyEl = modal.querySelector('[data-live-welcome-body]');
    void autoTranslateToEn(settings.welcome_modal_body, '').then((tr) => {
      if (tr && bodyEl) bodyEl.textContent = tr;
    });
  }

  modal.querySelectorAll('[data-close-welcome]').forEach((btn) => {
    btn.addEventListener('click', () => {
      try {
        sessionStorage.setItem('agl_welcome_seen', `${settings.welcome_modal_title}|${settings.welcome_modal_body}`);
      } catch {
        // Ignore storage error
      }
      modal.remove();
    });
  });
}

function applyMaintenanceGate(settings, isAdmin) {
  const existing = document.getElementById('siteMaintenanceOverlay');
  const isAuthPage = window.location.pathname.endsWith('/auth.html');
  const shouldBlock = settings.maintenance_mode && !isAdmin && !isAuthPage;

  if (!shouldBlock) {
    if (existing) existing.remove();
    return;
  }

  const isEn = getSiteLang() === 'en';
  const maintTitle = isEn ? settings.maintenance_title_en || settings.maintenance_title : settings.maintenance_title;
  const maintMessage = isEn
    ? settings.maintenance_message_en || settings.maintenance_message
    : settings.maintenance_message;

  if (existing) {
    const titleEl = existing.querySelector('[data-maint-title]');
    const msgEl = existing.querySelector('[data-maint-msg]');
    if (titleEl) titleEl.textContent = maintTitle;
    if (msgEl) msgEl.textContent = maintMessage;
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'siteMaintenanceOverlay';
  overlay.setAttribute('dir', isEn ? 'ltr' : 'rtl');
  overlay.className = 'fixed inset-0 z-[90] bg-[#08090d]/98 backdrop-blur-md flex items-center justify-center p-5';
  overlay.innerHTML = `
    <div class="max-w-lg w-full surface-card rounded-2xl p-7 text-center space-y-4 border-[var(--border-accent)]">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent-primary)]/15 border border-[var(--border-accent)] grid place-items-center text-3xl">
        🛠️
      </div>
      <h1 data-maint-title class="text-2xl font-black text-white">${escapeHtml(maintTitle)}</h1>
      <p data-maint-msg class="text-sm sm:text-base text-slate-300 font-bold leading-relaxed">
        ${escapeHtml(maintMessage)}
      </p>
      <div class="pt-2">
        <a href="${BASE}auth.html" class="btn-ghost text-xs">${escapeHtml(t('maint_login_admin'))}</a>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
}

async function countOpenTickets(user, admin) {
  if (!user) return 0;
  try {
    let query = supabase.from('reports').select('id, status, admin_reply');
    if (!admin) {
      query = query.eq('user_id', user.id);
    }
    const { data: reports } = await query;
    if (!reports || reports.length === 0) return 0;

    const active = reports.filter((r) => r.status !== 'مغلق');
    if (admin) return active.length;

    const ids = active.map((r) => r.id);
    const { data: msgs } = await supabase
      .from('report_messages')
      .select('report_id, is_admin')
      .in('report_id', ids)
      .eq('is_admin', true);

    const repliedIds = new Set((msgs || []).map((m) => m.report_id));
    return active.filter((r) => Boolean(r.admin_reply) || repliedIds.has(r.id)).length;
  } catch {
    return 0;
  }
}

export function initFooter(footerId = 'siteFooter') {
  const footer = document.getElementById(footerId);
  if (!footer) return;

  const settings = getSiteSettings();
  const isEn = getSiteLang() === 'en';
  const copyrightText = isEn
    ? settings.footer_copyright_en || 'Taarib © 2026 — wessam alghamdy63'
    : settings.footer_copyright;
  const descText = isEn
    ? settings.footer_description_en ||
      'Free high-quality Arabic localizations for games and software powered by AI and reverse engineering.'
    : settings.footer_description;
  const patreonLabel =
    isEn && settings.patreon_btn_label === 'ادعمنا على Patreon'
      ? t('patreon_btn_default')
      : settings.patreon_btn_label || t('patreon_btn_default');

  footer.className = 'border-t border-white/[0.07] bg-[var(--bg-main)] py-6 text-sm text-white mt-auto';
  footer.innerHTML = `
    <div class="site-container flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1 max-w-2xl">
        <div class="font-extrabold text-white flex flex-wrap items-center gap-2">
          <span>${escapeHtml(copyrightText)}</span>
          ${
            settings.show_security_badge
              ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${escapeHtml(t('security_badge'))}</span>`
              : ''
          }
        </div>
        <p class="text-xs sm:text-sm text-slate-400 font-bold leading-relaxed">${escapeHtml(descText)}</p>
      </div>
      ${
        settings.nav_show_patreon
          ? `<a
              href="${PATREON_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 border border-rose-400/30 text-xs sm:text-sm font-extrabold transition shrink-0"
            >
              <span aria-hidden="true">❤️</span>
              <span>${escapeHtml(patreonLabel)}</span>
            </a>`
          : ''
      }
    </div>
  `;
}

export async function initShell(headerId = 'siteHeader') {
  document.body.classList.add('has-sidebar');
  applyStaticI18n(document);
  const header = document.getElementById(headerId);
  if (!header) return null;

  header.className = 'contents';

  const currentPath = window.location.pathname;
  const isHome = currentPath === BASE || currentPath.endsWith('/index.html');
  const isMethodology = currentPath.endsWith('/methodology.html');
  const isSuggestions = currentPath.endsWith('/suggestions.html');
  const isReports = currentPath.endsWith('/reports.html');
  const isTickets = currentPath.endsWith('/tickets.html');
  const isAdminPage = currentPath.endsWith('/admin.html');
  const isSiteSettingsPage = currentPath.endsWith('/site-settings.html');

  let latestUser = null;

  const navLink = (href, icon, label, active, badgeKey = '') => `
    <a href="${href}" class="sidebar-nav-link ${active ? 'active' : ''}">
      <span class="text-base shrink-0" aria-hidden="true">${icon}</span>
      <span class="flex-1 truncate">${label}</span>
      ${
        badgeKey
          ? `<span data-ticket-badge="${badgeKey}" class="hidden px-2 py-0.5 rounded-full text-xs font-black bg-[var(--accent-secondary)] text-[#08090d] leading-none">0</span>`
          : ''
      }
    </a>
  `;

  const applySettingsUi = (settings) => {
    const admin = isAdminUser(latestUser);
    applyAnnouncementBanner(settings, admin);
    applyWelcomeModal(settings);
    applyMaintenanceGate(settings, admin);
    initFooter();
  };

  let revealedOnce = false;
  const revealShellAtomically = () => {
    if (revealedOnce) return;
    revealedOnce = true;
    applyStaticI18n(document);
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('shell-pending');
      document.documentElement.classList.remove('i18n-loading');
    });
  };

  const render = async (user) => {
    latestUser = user;
    const settings = getSiteSettings();
    const isEn = getSiteLang() === 'en';
    const admin = isAdminUser(user);

    const publicLinksHtml = `
      ${navLink(BASE, '🏠', t('nav_library'), isHome)}
      ${settings.nav_show_methodology ? navLink(`${BASE}methodology.html`, '📖', t('nav_methodology'), isMethodology) : ''}
      ${settings.nav_show_suggestions ? navLink(`${BASE}suggestions.html`, '💡', t('nav_suggestions'), isSuggestions) : ''}
      ${settings.nav_show_reports ? navLink(`${BASE}reports.html`, '🛠️', t('nav_reports'), isReports) : ''}
      ${!admin && user ? navLink(`${BASE}tickets.html`, '💬', t('nav_tickets'), isTickets, 'user') : ''}
    `;

    const adminSectionHtml = admin
      ? `
        <div class="pt-4 mt-4 border-t border-white/[0.07] space-y-1.5">
          <div class="px-3 pb-1 flex items-center justify-between text-xs font-black text-[var(--accent-secondary)] tracking-wide">
            <span>${escapeHtml(t('nav_admin_section'))}</span>
            <span aria-hidden="true">👑</span>
          </div>
          ${navLink(`${BASE}tickets.html`, '💬', t('nav_tickets'), isTickets, 'admin')}
          ${navLink(`${BASE}admin.html`, '🛠️', t('nav_admin_reports'), isAdminPage)}
          ${navLink(`${BASE}site-settings.html`, '⚙️', t('nav_site_settings'), isSiteSettingsPage)}
        </div>
      `
      : '';

    const patreonLabel =
      isEn && settings.patreon_btn_label === 'ادعمنا على Patreon'
        ? t('patreon_btn_default')
        : settings.patreon_btn_label || t('patreon_btn_default');

    const patreonCardHtml = settings.nav_show_patreon
      ? `
        <a
          href="${PATREON_URL}"
          target="_blank"
          rel="noopener noreferrer"
          class="block rounded-xl p-3 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-400/25 transition group"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-xs font-black text-rose-200">
              <span aria-hidden="true">❤️</span>
              <span>${escapeHtml(patreonLabel)}</span>
            </div>
            <span class="text-xs text-rose-300 transition">↗</span>
          </div>
          <div class="text-[11px] text-rose-200/75 font-bold mt-1">Patreon • wessam_alghamdy63</div>
        </a>
      `
      : '';

    const userCardHtml = user
      ? `
        <div class="rounded-xl p-3 bg-[var(--bg-elevated)] border border-white/[0.07] space-y-2.5">
          <a href="${BASE}auth.html" class="flex items-center gap-2.5 min-w-0 group" title="${escapeHtml(user.email)}">
            <span class="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/20 border border-[var(--border-accent)] grid place-items-center text-xs font-black text-[var(--accent-secondary)] shrink-0">
              ${admin ? '👑' : '👤'}
            </span>
            <span class="min-w-0">
              <span class="block text-xs font-black text-white truncate group-hover:text-[var(--accent-secondary)] transition">${escapeHtml(user.email)}</span>
              <span class="block text-[11px] font-bold text-slate-400">${escapeHtml(admin ? t('role_admin') : t('role_member'))}</span>
            </span>
          </a>
          <button
            type="button"
            data-signout
            class="w-full py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/30 text-xs font-extrabold text-red-200 transition cursor-pointer"
          >
            ${escapeHtml(t('sign_out'))}
          </button>
        </div>
      `
      : `
        <a href="${BASE}auth.html" class="btn-gold w-full text-sm py-2.5">
          <span>${escapeHtml(t('sign_in_account'))}</span>
        </a>
      `;

    if (settings.layout_mode === 'topbar') {
      header.innerHTML = `
        <div class="sticky top-0 z-30 border-b border-white/[0.07] bg-[var(--bg-card)]/95 backdrop-blur-md">
          <div class="site-container py-3 flex flex-wrap items-center justify-between gap-3">
            ${renderBrandLogo({ href: BASE, compact: true })}
            <nav class="flex flex-wrap items-center gap-1.5">${publicLinksHtml}</nav>
            <div class="flex items-center gap-2.5">
              ${renderLangSwitch()}
              ${admin ? `<a href="${BASE}site-settings.html" class="btn-sky text-xs py-2 px-3">⚙️ ${escapeHtml(t('nav_site_settings'))}</a>` : ''}
              ${
                user
                  ? `<button type="button" data-signout class="btn-ghost text-xs py-2 px-3 text-red-200">${escapeHtml(t('sign_out_short'))}</button>`
                  : `<a href="${BASE}auth.html" class="btn-gold text-xs py-2 px-3.5">${escapeHtml(t('sign_in_btn'))}</a>`
              }
            </div>
          </div>
        </div>
      `;
    } else {
      const isEndSide = settings.layout_mode === 'sidebar_left';
      const drawerHiddenCls = isEndSide
        ? isEn
          ? 'translate-x-full'
          : '-translate-x-full'
        : isEn
          ? '-translate-x-full'
          : 'translate-x-full';
      const sidePositionCls = isEndSide
        ? `end-0 border-s ${drawerHiddenCls} lg:translate-x-0`
        : `start-0 border-e ${drawerHiddenCls} lg:translate-x-0`;

      header.innerHTML = `
        <div class="lg:hidden sticky top-0 z-30 border-b border-white/[0.07] bg-[var(--bg-card)]/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3">
          ${renderBrandLogo({ href: BASE, compact: true })}
          <div class="flex items-center gap-2">
            ${renderLangSwitch()}
            <button id="navMobileToggle" type="button" aria-label="${escapeHtml(t('nav_open_menu'))}" class="btn-ghost px-3 py-2 text-sm">
              <span>☰</span>
              <span>${escapeHtml(t('nav_menu'))}</span>
            </button>
          </div>
        </div>

        <div id="sidebarBackdrop" class="hidden fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"></div>

        <aside
          id="siteSidebar"
          style="--tw-translate-x: 0;"
          class="fixed top-0 bottom-0 z-50 w-72 lg:w-[var(--sidebar-width)] bg-[var(--bg-card)]/95 backdrop-blur-xl border-white/[0.06] flex flex-col transition-transform duration-200 ease-out ${sidePositionCls}"
        >
          <div class="px-5 pt-5 pb-4 border-b border-white/[0.06] space-y-4">
            <div class="flex items-center justify-between gap-2">
              ${renderBrandLogo({ href: BASE, compact: false })}
              <button id="sidebarCloseBtn" type="button" aria-label="${escapeHtml(t('nav_close_menu'))}" class="lg:hidden btn-ghost px-2.5 py-1.5 text-sm">✕</button>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold text-slate-400 tracking-wide">${isEn ? 'Language' : 'اللغة'}</span>
              ${renderLangSwitch()}
            </div>
          </div>

          <nav id="sidebarNavTrack" class="flex-1 overflow-y-auto px-4 py-5 space-y-1.5" aria-label="Main Navigation">
            ${publicLinksHtml}
            ${adminSectionHtml}
          </nav>

          <div class="px-4 py-4 border-t border-white/[0.06] space-y-3">
            ${patreonCardHtml}
            ${userCardHtml}
          </div>
        </aside>
      `;

      const sidebar = document.getElementById('siteSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      const toggleBtn = document.getElementById('navMobileToggle');
      const closeBtn = document.getElementById('sidebarCloseBtn');

      if (window.innerWidth < 1024) {
        sidebar?.style.removeProperty('--tw-translate-x');
      }

      const openDrawer = () => {
        sidebar?.classList.remove(drawerHiddenCls);
        backdrop?.classList.remove('hidden');
      };

      const closeDrawer = () => {
        sidebar?.classList.add(drawerHiddenCls);
        backdrop?.classList.add('hidden');
      };

      toggleBtn?.addEventListener('click', openDrawer);
      closeBtn?.addEventListener('click', closeDrawer);
      backdrop?.addEventListener('click', closeDrawer);

      const navTrack = document.getElementById('sidebarNavTrack');
      if (navTrack) {
        initSlidingPill(navTrack, '.sidebar-nav-link', 'active', 'juice-sidebar-pill');
      }
    }

    header.querySelectorAll('[data-lang-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.getAttribute('data-lang-pick');
        if (nextLang) setSiteLang(nextLang);
      });
    });

    header.querySelectorAll('[data-signout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.reload();
      });
    });

    applySettingsUi(settings);
    revealShellAtomically();

    if (user) {
      void countOpenTickets(user, admin).then((ticketCount) => {
        if (ticketCount > 0) {
          header.querySelectorAll('[data-ticket-badge]').forEach((badge) => {
            badge.textContent = String(ticketCount);
            badge.classList.remove('hidden');
          });
        }
      });
    }
  };

  window.addEventListener('agl:settings-updated', () => {
    void render(latestUser);
  });

  window.addEventListener('agl:lang-updated', () => {
    void render(latestUser);
  });

  void initSiteTheme((_id, _custom, settings) => {
    if (settings) applySettingsUi(settings);
  });

  const { data } = await supabase.auth.getSession();
  const initialUser = data?.session?.user ?? null;
  await render(initialUser);

  supabase.auth.onAuthStateChange((_event, session) => {
    void render(session?.user ?? null);
  });

  return initialUser;
}
