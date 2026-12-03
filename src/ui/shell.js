import { isAdminUser, supabase } from '../core/supabase.js';
import { getSiteSettings, initSiteTheme } from '../core/theme-engine.js';
import { renderBrandLogo } from './brand-logo.js';

const BASE = import.meta.env.BASE_URL;
export const PATREON_URL = 'https://www.patreon.com/cw/wessam_alghamdy63';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
        <span>🛠️ وضع الصيانة مُفعّل حالياً للزوار (أنت تتصفح بصلاحية المدير).</span>
        <a href="${BASE}site-settings.html" class="underline hover:text-white">إدارة الإعدادات ←</a>
      </div>
    `;
  }

  if (showAnnouncement) {
    const cls = typeStyles[settings.banner_type] || typeStyles.info;
    const icon = typeIcons[settings.banner_type] || '📢';
    const safeHref = sanitizeBannerHref(settings.banner_link);
    html += `
      <div class="rounded-xl px-4 py-3 border ${cls} text-xs sm:text-sm font-extrabold flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 min-w-0">
          <span aria-hidden="true">${icon}</span>
          <span>${escapeHtml(settings.banner_text)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${
            safeHref
              ? `<a href="${escapeHtml(safeHref)}" class="px-3 py-1 rounded-lg bg-black/25 hover:bg-black/40 border border-white/15 text-xs font-black transition">${escapeHtml(settings.banner_link_label || 'التفاصيل')} ←</a>`
              : ''
          }
          ${
            settings.banner_dismissible
              ? '<button type="button" data-dismiss-banner aria-label="إغلاق التنبيه" class="px-2 py-1 rounded-lg bg-black/20 hover:bg-black/40 text-xs font-black cursor-pointer">✕</button>'
              : ''
          }
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
  mainEl.parentNode.insertBefore(container, mainEl);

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

  const modal = document.createElement('div');
  modal.id = 'siteWelcomeModal';
  modal.setAttribute('dir', 'rtl');
  modal.className = 'fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4';
  modal.innerHTML = `
    <div class="max-w-lg w-full surface-card rounded-2xl p-6 sm:p-7 space-y-4 border-[var(--border-accent)]">
      <div class="flex items-start justify-between gap-3">
        <h2 class="text-xl sm:text-2xl font-black text-white">${escapeHtml(settings.welcome_modal_title || 'مرحباً بك')}</h2>
        <button type="button" data-close-welcome class="btn-ghost px-2.5 py-1 text-sm">✕</button>
      </div>
      <p class="text-sm sm:text-base text-slate-200 font-bold leading-relaxed whitespace-pre-wrap">${escapeHtml(settings.welcome_modal_body)}</p>
      <div class="pt-2 flex justify-end">
        <button type="button" data-close-welcome class="btn-gold text-sm px-5 py-2">حسناً، متابعة</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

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

  if (existing) {
    const titleEl = existing.querySelector('[data-maint-title]');
    const msgEl = existing.querySelector('[data-maint-msg]');
    if (titleEl) titleEl.textContent = settings.maintenance_title;
    if (msgEl) msgEl.textContent = settings.maintenance_message;
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'siteMaintenanceOverlay';
  overlay.setAttribute('dir', 'rtl');
  overlay.className = 'fixed inset-0 z-[90] bg-[#08090d]/98 backdrop-blur-md flex items-center justify-center p-5';
  overlay.innerHTML = `
    <div class="max-w-lg w-full surface-card rounded-2xl p-7 text-center space-y-4 border-[var(--border-accent)]">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent-primary)]/15 border border-[var(--border-accent)] grid place-items-center text-3xl">
        🛠️
      </div>
      <h1 data-maint-title class="text-2xl font-black text-white">${escapeHtml(settings.maintenance_title)}</h1>
      <p data-maint-msg class="text-sm sm:text-base text-slate-300 font-bold leading-relaxed">
        ${escapeHtml(settings.maintenance_message)}
      </p>
      <div class="pt-2">
        <a href="${BASE}auth.html" class="btn-ghost text-xs">تسجيل دخول الإدارة</a>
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
  footer.className = 'border-t border-white/[0.07] bg-[var(--bg-main)] py-6 text-sm text-white mt-auto';
  footer.innerHTML = `
    <div class="site-container flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1 max-w-2xl">
        <div class="font-extrabold text-white flex flex-wrap items-center gap-2">
          <span>${escapeHtml(settings.footer_copyright)}</span>
          ${
            settings.show_security_badge
              ? '<span class="px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">🛡️ محمي بـ Rust WASM</span>'
              : ''
          }
        </div>
        <p class="text-xs sm:text-sm text-slate-400 font-bold leading-relaxed">${escapeHtml(settings.footer_description)}</p>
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
              <span>${escapeHtml(settings.patreon_btn_label)}</span>
            </a>`
          : ''
      }
    </div>
  `;
}

export async function initShell(headerId = 'siteHeader') {
  document.body.classList.add('has-sidebar');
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

  const navLink = (href, icon, label, active, badgeCount = 0) => `
    <a href="${href}" class="sidebar-nav-link ${active ? 'active' : ''}">
      <span class="text-base shrink-0" aria-hidden="true">${icon}</span>
      <span class="flex-1 truncate">${label}</span>
      ${
        badgeCount > 0
          ? `<span class="px-2 py-0.5 rounded-full text-xs font-black bg-[var(--accent-secondary)] text-[#08090d] leading-none">${badgeCount}</span>`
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

  const render = async (user) => {
    latestUser = user;
    const settings = getSiteSettings();
    const admin = isAdminUser(user);
    const ticketCount = user ? await countOpenTickets(user, admin) : 0;

    const publicLinksHtml = `
      ${navLink(BASE, '🏠', 'المكتبة الرئيسية', isHome)}
      ${settings.nav_show_methodology ? navLink(`${BASE}methodology.html`, '📖', 'منهجية التعريب', isMethodology) : ''}
      ${settings.nav_show_suggestions ? navLink(`${BASE}suggestions.html`, '💡', 'اقتراح مشروع', isSuggestions) : ''}
      ${settings.nav_show_reports ? navLink(`${BASE}reports.html`, '🛠️', 'الإبلاغ عن مشكلة', isReports) : ''}
      ${!admin && user ? navLink(`${BASE}tickets.html`, '💬', 'تذاكري', isTickets, ticketCount) : ''}
    `;

    const adminSectionHtml = admin
      ? `
        <div class="pt-4 mt-4 border-t border-white/[0.07] space-y-1.5">
          <div class="px-3 pb-1 flex items-center justify-between text-xs font-black text-[var(--accent-secondary)] tracking-wide">
            <span>لوحة الإدارة</span>
            <span aria-hidden="true">👑</span>
          </div>
          ${navLink(`${BASE}tickets.html`, '💬', 'تذاكري', isTickets, ticketCount)}
          ${navLink(`${BASE}admin.html`, '🛠️', 'إدارة البلاغات', isAdminPage)}
          ${navLink(`${BASE}site-settings.html`, '⚙️', 'إدارة الموقع', isSiteSettingsPage)}
        </div>
      `
      : '';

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
              <span>${escapeHtml(settings.patreon_btn_label)}</span>
            </div>
            <span class="text-xs text-rose-300 group-hover:-translate-x-0.5 transition">↗</span>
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
              <span class="block text-[11px] font-bold text-slate-400">${admin ? 'حساب المدير' : 'عضو مسجل'}</span>
            </span>
          </a>
          <button
            type="button"
            data-signout
            class="w-full py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/30 text-xs font-extrabold text-red-200 transition cursor-pointer"
          >
            تسجيل الخروج
          </button>
        </div>
      `
      : `
        <a href="${BASE}auth.html" class="btn-gold w-full text-sm py-2.5">
          <span>تسجيل الدخول / حسابي</span>
        </a>
      `;

    if (settings.layout_mode === 'topbar') {
      header.innerHTML = `
        <div class="sticky top-0 z-30 border-b border-white/[0.07] bg-[var(--bg-card)]/95 backdrop-blur-md">
          <div class="site-container py-3 flex flex-wrap items-center justify-between gap-3">
            ${renderBrandLogo({ href: BASE, compact: true })}
            <nav class="flex flex-wrap items-center gap-1.5">${publicLinksHtml}</nav>
            <div class="flex items-center gap-2">
              ${admin ? `<a href="${BASE}site-settings.html" class="btn-sky text-xs py-2 px-3">⚙️ الإدارة</a>` : ''}
              ${
                user
                  ? `<button type="button" data-signout class="btn-ghost text-xs py-2 px-3 text-red-200">خروج</button>`
                  : `<a href="${BASE}auth.html" class="btn-gold text-xs py-2 px-3.5">دخول</a>`
              }
            </div>
          </div>
        </div>
      `;
    } else {
      const isLeft = settings.layout_mode === 'sidebar_left';
      const sidePositionCls = isLeft
        ? 'left-0 border-r -translate-x-full lg:translate-x-0'
        : 'right-0 border-l translate-x-full lg:translate-x-0';

      header.innerHTML = `
        <div class="lg:hidden sticky top-0 z-30 border-b border-white/[0.07] bg-[var(--bg-card)]/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3">
          ${renderBrandLogo({ href: BASE, compact: true })}
          <button id="navMobileToggle" type="button" aria-label="فتح القائمة" class="btn-ghost px-3.5 py-2 text-sm">
            <span>☰</span>
            <span>القائمة</span>
          </button>
        </div>

        <div id="sidebarBackdrop" class="hidden fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"></div>

        <aside
          id="siteSidebar"
          style="--tw-translate-x: 0;"
          class="fixed top-0 bottom-0 z-50 w-72 lg:w-[var(--sidebar-width)] bg-[var(--bg-card)] border-white/[0.07] flex flex-col transition-transform duration-200 ease-out ${sidePositionCls}"
        >
          <div class="p-4 border-b border-white/[0.07] flex items-center justify-between gap-2">
            ${renderBrandLogo({ href: BASE, compact: false })}
            <button id="sidebarCloseBtn" type="button" aria-label="إغلاق القائمة" class="lg:hidden btn-ghost px-2.5 py-1.5 text-sm">✕</button>
          </div>

          <nav class="flex-1 overflow-y-auto p-3.5 space-y-1.5" aria-label="التنقل الرئيسي">
            ${publicLinksHtml}
            ${adminSectionHtml}
          </nav>

          <div class="p-3.5 border-t border-white/[0.07] space-y-2.5">
            ${patreonCardHtml}
            ${userCardHtml}
          </div>
        </aside>
      `;

      const sidebar = document.getElementById('siteSidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      const toggleBtn = document.getElementById('navMobileToggle');
      const closeBtn = document.getElementById('sidebarCloseBtn');
      const hiddenClass = isLeft ? '-translate-x-full' : 'translate-x-full';

      if (window.innerWidth < 1024) {
        sidebar?.style.removeProperty('--tw-translate-x');
      }

      const openDrawer = () => {
        sidebar?.classList.remove(hiddenClass);
        backdrop?.classList.remove('hidden');
      };

      const closeDrawer = () => {
        sidebar?.classList.add(hiddenClass);
        backdrop?.classList.add('hidden');
      };

      toggleBtn?.addEventListener('click', openDrawer);
      closeBtn?.addEventListener('click', closeDrawer);
      backdrop?.addEventListener('click', closeDrawer);
    }

    header.querySelectorAll('[data-signout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.reload();
      });
    });

    applySettingsUi(settings);
  };

  window.addEventListener('agl:settings-updated', () => {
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
