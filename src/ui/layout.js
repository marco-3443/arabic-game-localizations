import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteSettings, initSiteTheme } from '../core/theme-engine.js';
import { autoTranslateToEn, hasArabicText } from '../lib/auto-translate.js';
import { applyStaticI18n, getSiteLang, setSiteLang, t } from '../lib/i18n.js';
import { getPerfBadgeText, initPerfWatchdog } from '../lib/perf-watchdog.js';

const BASE = import.meta.env.BASE_URL;
export const PATREON_URL = 'https://www.patreon.com/cw/wessam_alghamdy63';

initPerfWatchdog();

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderBrandLogo({ href = BASE, compact = false } = {}) {
  const settings = getSiteSettings();
  const isEn = getSiteLang() === 'en';
  const defaultBrand = t('brand_default');
  const brandName = escapeHtml(
    isEn && settings.site_brand_name === 'تعريب' ? defaultBrand : settings.site_brand_name || defaultBrand
  );
  const devTag = escapeHtml(settings.site_developer_tag || 'wessam alghamdy63');
  const sizePx = compact ? Math.min(36, settings.logo_size_px || 40) : Math.min(44, settings.logo_size_px || 44);

  const customUrl = /^https?:\/\//i.test(settings.custom_logo_url || '')
    ? settings.custom_logo_url
    : `${BASE}logo.svg`;

  let iconHtml = '';
  if (settings.logo_mode === 'custom_url') {
    iconHtml = `<img src="${escapeHtml(customUrl)}" alt="${brandName}" style="width:${sizePx}px;height:${sizePx}px;" class="rounded-lg border border-white/10 bg-[#09090b] p-0.5 object-contain shrink-0" />`;
  } else if (settings.logo_mode === 'svg_crest') {
    iconHtml = `<img src="${BASE}logo.svg" alt="${brandName}" style="width:${sizePx}px;height:${sizePx}px;" class="rounded-lg border border-white/10 bg-[#09090b] p-0.5 object-contain shrink-0" />`;
  }

  return `
    <a href="${href}" class="inline-flex items-center gap-2.5 group shrink-0">
      ${iconHtml}
      <span class="whitespace-nowrap text-start">
        <span class="block text-base font-black tracking-tight text-white group-hover:text-[var(--accent-secondary)] transition leading-tight">${brandName}</span>
        <span class="block text-[11px] font-bold text-zinc-400 leading-tight">${devTag}</span>
      </span>
    </a>
  `;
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
    info: 'bg-[var(--accent-primary)]/10 border-[var(--border-accent)] text-zinc-100',
    success: 'bg-emerald-500/10 border-emerald-500/35 text-emerald-100',
    warning: 'bg-amber-500/10 border-amber-500/35 text-amber-100',
    urgent: 'bg-rose-500/10 border-rose-500/40 text-rose-100',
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
      <div class="rounded-lg px-4 py-2.5 border border-amber-500/40 bg-amber-500/10 text-amber-100 text-xs sm:text-sm font-extrabold flex flex-wrap items-center justify-between gap-2">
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
      <div class="rounded-lg px-4 py-2.5 border ${cls} text-xs sm:text-sm font-extrabold flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 min-w-0">
          <span aria-hidden="true">${icon}</span>
          <span data-live-banner-text>${escapeHtml(bannerMsg || settings.banner_text)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${
            safeHref
              ? `<a href="${escapeHtml(safeHref)}" class="px-3 py-1 rounded-md bg-black/30 hover:bg-black/50 border border-white/10 text-xs font-black transition">${escapeHtml(linkLabel)}</a>`
              : ''
          }
          ${
            settings.banner_dismissible
              ? '<button type="button" data-dismiss-banner aria-label="Close" class="px-2 py-1 rounded-md bg-black/25 hover:bg-black/45 text-xs font-black cursor-pointer">✕</button>'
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
  modal.className = 'fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4';
  modal.innerHTML = `
    <div class="max-w-lg w-full bento-card p-6 space-y-4 border-[var(--border-accent)]">
      <div class="flex items-start justify-between gap-3">
        <h2 class="text-xl font-black text-white">${escapeHtml(modalTitle || '')}</h2>
        <button type="button" data-close-welcome class="btn-ghost px-2.5 py-1 text-xs">✕</button>
      </div>
      <p data-live-welcome-body class="text-sm text-zinc-200 font-bold leading-relaxed whitespace-pre-wrap">${escapeHtml(modalBody || settings.welcome_modal_body)}</p>
      <div class="pt-2 flex justify-end">
        <button type="button" data-close-welcome class="btn-primary text-sm px-5 py-2">${escapeHtml(t('welcome_continue'))}</button>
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
  overlay.className = 'fixed inset-0 z-[90] bg-[#09090b] flex items-center justify-center p-5';
  overlay.innerHTML = `
    <div class="max-w-lg w-full bento-card p-7 text-center space-y-4 border-[var(--border-accent)]">
      <div class="w-14 h-14 mx-auto rounded-xl bg-[var(--accent-primary)]/15 border border-[var(--border-accent)] grid place-items-center text-2xl">
        🛠️
      </div>
      <h1 data-maint-title class="text-2xl font-black text-white">${escapeHtml(maintTitle)}</h1>
      <p data-maint-msg class="text-sm sm:text-base text-zinc-300 font-bold leading-relaxed">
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
  const lang = getSiteLang();
  const isEn = lang === 'en';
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

  footer.className = 'border-t border-white/[0.08] bg-[#09090b] py-6 text-sm text-white mt-auto';
  footer.innerHTML = `
    <div class="site-container flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1.5 max-w-2xl">
        <div class="font-extrabold text-white flex flex-wrap items-center gap-2">
          <span>${escapeHtml(copyrightText)}</span>
          ${
            settings.show_security_badge
              ? `<span class="px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">${escapeHtml(t('security_badge'))}</span>`
              : ''
          }
          <span id="perfStatusBadge" class="px-2 py-0.5 rounded-md text-[11px] font-black bg-zinc-900 text-zinc-300 border border-white/10">
            ${escapeHtml(getPerfBadgeText(lang))}
          </span>
        </div>
        <p class="text-xs text-zinc-400 font-bold leading-relaxed">${escapeHtml(descText)}</p>
      </div>
      ${
        settings.nav_show_patreon
          ? `<a
              href="${PATREON_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 border border-rose-400/30 text-xs sm:text-sm font-extrabold transition shrink-0"
            >
              <span aria-hidden="true">❤️</span>
              <span>${escapeHtml(patreonLabel)}</span>
            </a>`
          : ''
      }
    </div>
  `;
}

if (typeof window !== 'undefined') {
  window.addEventListener('agl:perf-mode-changed', () => {
    const badge = document.getElementById('perfStatusBadge');
    if (badge) badge.textContent = getPerfBadgeText(getSiteLang());
  });
}

export async function initShell(headerId = 'siteHeader') {
  applyStaticI18n(document);
  const header = document.getElementById(headerId);
  if (!header) return null;

  header.className = 'sticky top-0 z-40';

  const currentPath = window.location.pathname;
  const isHome = currentPath === BASE || currentPath.endsWith('/index.html');
  const isMethodology = currentPath.endsWith('/methodology.html');
  const isSuggestions = currentPath.endsWith('/suggestions.html');
  const isReports = currentPath.endsWith('/reports.html');
  const isTickets = currentPath.endsWith('/tickets.html');
  const isAdminPage = currentPath.endsWith('/admin.html');
  const isSiteSettingsPage = currentPath.endsWith('/site-settings.html');

  let latestUser = null;

  const navLink = (href, label, active, badgeKey = '') => `
    <a href="${href}" class="top-nav-link ${active ? 'active' : ''}">
      <span>${escapeHtml(label)}</span>
      ${
        badgeKey
          ? `<span data-ticket-badge="${badgeKey}" class="hidden px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[var(--accent-secondary)] text-[#09090b] leading-none">0</span>`
          : ''
      }
    </a>
  `;

  const adminSubLink = (href, icon, label, active, badgeKey = '') => `
    <a href="${href}" class="admin-subnav-link ${active ? 'active' : ''}">
      <span aria-hidden="true">${icon}</span>
      <span>${escapeHtml(label)}</span>
      ${
        badgeKey
          ? `<span data-ticket-badge="${badgeKey}" class="hidden px-1.5 py-0.5 rounded-full text-[10px] font-black bg-[var(--accent-secondary)] text-[#09090b] leading-none">0</span>`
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

    const primaryLinksHtml = `
      ${navLink(BASE, t('nav_library'), isHome)}
      ${settings.nav_show_methodology ? navLink(`${BASE}methodology.html`, t('nav_methodology'), isMethodology) : ''}
      ${settings.nav_show_suggestions ? navLink(`${BASE}suggestions.html`, t('nav_suggestions'), isSuggestions) : ''}
      ${settings.nav_show_reports ? navLink(`${BASE}reports.html`, t('nav_reports'), isReports) : ''}
      ${!admin && user ? navLink(`${BASE}tickets.html`, t('nav_tickets'), isTickets, 'user') : ''}
    `;

    const patreonLabel =
      isEn && settings.patreon_btn_label === 'ادعمنا على Patreon'
        ? t('patreon_btn_default')
        : settings.patreon_btn_label || t('patreon_btn_default');

    const patreonBtnHtml = settings.nav_show_patreon
      ? `<a
          href="${PATREON_URL}"
          target="_blank"
          rel="noopener noreferrer"
          class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 border border-rose-400/30 text-xs font-extrabold transition shrink-0"
        >
          <span aria-hidden="true">❤️</span>
          <span>${escapeHtml(patreonLabel)}</span>
        </a>`
      : '';

    const accountHtml = user
      ? `<div class="flex items-center gap-1.5">
           <a href="${BASE}auth.html" title="${escapeHtml(user.email)}" class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#18181b] border border-white/10 hover:border-white/25 text-xs font-extrabold text-zinc-200 transition max-w-[160px]">
             <span aria-hidden="true">${admin ? '👑' : '👤'}</span>
             <span class="truncate">${escapeHtml(user.email.split('@')[0])}</span>
           </a>
           <button type="button" data-signout class="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs font-extrabold text-red-200 transition cursor-pointer">
             ${escapeHtml(t('sign_out_short'))}
           </button>
         </div>`
      : `<a href="${BASE}auth.html" class="btn-primary text-xs py-1.5 px-3.5 shrink-0">${escapeHtml(t('sign_in_btn'))}</a>`;

    const adminBarHtml = admin
      ? `
        <div class="border-b border-white/[0.08] bg-[#0e0e11]">
          <div class="site-container py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-[11px] font-black text-[var(--accent-secondary)]">
              <span aria-hidden="true">👑</span>
              <span>${escapeHtml(t('nav_admin_section'))}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              ${adminSubLink(`${BASE}tickets.html`, '💬', t('nav_tickets'), isTickets, 'admin')}
              ${adminSubLink(`${BASE}admin.html`, '🛠️', t('nav_admin_reports'), isAdminPage)}
              ${adminSubLink(`${BASE}site-settings.html`, '⚙️', t('nav_site_settings'), isSiteSettingsPage)}
            </div>
          </div>
        </div>
      `
      : '';

    header.innerHTML = `
      <div class="h-16 border-b border-white/[0.08] bg-[#09090b]/95 flex items-center">
        <div class="site-container flex items-center justify-between gap-3">
          <div class="flex items-center gap-5 min-w-0">
            ${renderBrandLogo({ href: BASE, compact: true })}
            <nav class="hidden lg:flex items-center gap-1" aria-label="Main Navigation">
              ${primaryLinksHtml}
            </nav>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            ${renderLangSwitch()}
            ${patreonBtnHtml}
            <div class="hidden md:flex items-center">${accountHtml}</div>
            <button id="navMobileToggle" type="button" aria-label="${escapeHtml(t('nav_open_menu'))}" class="lg:hidden btn-ghost px-2.5 py-1.5 text-xs">
              <span>☰</span>
            </button>
          </div>
        </div>
      </div>
      ${adminBarHtml}

      <div id="mobileNavPanel" class="hidden lg:hidden border-b border-white/[0.08] bg-[#111114] px-4 py-3 space-y-2.5">
        <nav class="flex flex-col gap-1" aria-label="Mobile Navigation">
          ${primaryLinksHtml}
        </nav>
        <div class="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          ${
            settings.nav_show_patreon
              ? `<a href="${PATREON_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-200 border border-rose-400/30 text-xs font-extrabold">❤️ ${escapeHtml(patreonLabel)}</a>`
              : '<span></span>'
          }
          ${accountHtml}
        </div>
      </div>
    `;

    const mobileToggle = document.getElementById('navMobileToggle');
    const mobilePanel = document.getElementById('mobileNavPanel');
    mobileToggle?.addEventListener('click', () => {
      mobilePanel?.classList.toggle('hidden');
    });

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
