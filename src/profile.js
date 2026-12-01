import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import { renderBioIconHtml } from './bioIcons.js';

const BASE = import.meta.env.BASE_URL;

const profileBody = document.getElementById('profileBody');
const profileBannerWrap = document.getElementById('profileBannerWrap');
const profileBannerImg = document.getElementById('profileBannerImg');
const profileAdminBtn = document.getElementById('profileAdminBtn');
const profileAvatarRing = document.getElementById('profileAvatarRing');
const profileAvatarInner = document.getElementById('profileAvatarInner');
const profileDisplayName = document.getElementById('profileDisplayName');
const profileHandle = document.getElementById('profileHandle');
const profileBioText = document.getElementById('profileBioText');
const profileCategoriesBar = document.getElementById('profileCategoriesBar');
const profileLinksContainer = document.getElementById('profileLinksContainer');

const THEME_BACKGROUNDS = {
  obsidian: 'radial-gradient(circle at top center, rgba(251, 191, 36, 0.08), transparent 45%), #060911',
  midnight: 'radial-gradient(circle at top center, rgba(56, 189, 248, 0.14), transparent 50%), #030712',
  emerald: 'radial-gradient(circle at top center, rgba(16, 185, 129, 0.14), transparent 50%), #020b09',
  crimson: 'radial-gradient(circle at top center, rgba(244, 63, 94, 0.14), transparent 50%), #0c0407',
};

let currentProfile = {
  display_name: 'wessam alghamdy63',
  handle: '@wessam_alghamdy63',
  bio_text: 'مطوّر أنظمة ومُعرّب ألعاب بالذكاء الاصطناعي والهندسة العكسية',
  avatar_url: '',
  banner_url: '',
  accent_color: '#fbbf24',
  bg_theme: 'obsidian',
};
let allVisibleLinks = [];
let activeCategory = 'الكل';

function hexToRgba(hex, alpha = 0.35) {
  const cleaned = String(hex || '#fbbf24').replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(251, 191, 36, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyProfileTheme(profile) {
  const accent = profile.accent_color || '#fbbf24';
  const bgTheme = THEME_BACKGROUNDS[profile.bg_theme] || THEME_BACKGROUNDS.obsidian;
  profileBody.style.background = bgTheme;
  profileBody.style.setProperty('--bio-accent', accent);

  profileAvatarRing.style.border = `3px solid ${accent}`;
  profileAvatarRing.style.boxShadow = `0 0 32px ${hexToRgba(accent, 0.38)}`;
  profileHandle.style.color = accent;

  if (profile.banner_url) {
    profileBannerImg.src = profile.banner_url;
    profileBannerImg.classList.remove('hidden');
  } else {
    profileBannerImg.classList.add('hidden');
    profileBannerWrap.style.background = `linear-gradient(135deg, ${hexToRgba(accent, 0.24)} 0%, #0f1626 55%, #060911 100%)`;
  }

  if (profile.avatar_url) {
    profileAvatarInner.innerHTML = `<img src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(
      profile.display_name
    )}" class="w-full h-full object-cover" />`;
  } else {
    const initial = escapeHtml((String(profile.display_name || 'W').trim()[0] || 'W').toUpperCase());
    profileAvatarInner.innerHTML = `<span class="text-4xl font-black text-white">${initial}</span>`;
  }

  profileDisplayName.textContent = profile.display_name || 'wessam alghamdy63';
  profileHandle.textContent = profile.handle || '@wessam_alghamdy63';
  profileBioText.textContent = profile.bio_text || '';
}

function buildLinkCardHtml(link, accent) {
  const safeUrl = escapeHtml(link.url);
  const safeTitle = escapeHtml(link.title);
  const safeDesc = escapeHtml(link.description || '');
  const safeBadge = escapeHtml(link.badge_text || '');
  const iconHtml = renderBioIconHtml(
    link.icon_type,
    link.icon_value,
    link.icon_color || '#ffffff',
    link.title,
    'w-8 h-8'
  );

  return `
    <div class="group relative surface-card rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#131c31]" style="border-color: #1e293b;" data-link-wrapper="${escapeHtml(link.id)}">
      <a
        href="${safeUrl}"
        target="_blank"
        rel="noopener noreferrer"
        data-bio-link-id="${escapeHtml(link.id)}"
        class="flex items-center gap-4 p-4 sm:p-5 pr-4 pl-16 sm:pl-20 rounded-2xl focus:outline-none"
      >
        <div class="w-14 h-14 rounded-2xl bg-[#060911] border border-[#1e293b] group-hover:border-[var(--bio-accent)] grid place-items-center shrink-0 transition-colors shadow-inner">
          ${iconHtml}
        </div>
        <div class="min-w-0 flex-1 text-right">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-base sm:text-lg font-extrabold text-white group-hover:text-[var(--bio-accent)] transition-colors break-words">
              ${safeTitle}
            </h2>
            ${
              safeBadge
                ? `<span class="px-2.5 py-0.5 rounded-full text-xs font-black text-[#060911] shrink-0" style="background-color: ${escapeHtml(
                    accent
                  )};">${safeBadge}</span>`
                : ''
            }
          </div>
          ${
            safeDesc
              ? `<p class="mt-1 text-sm font-semibold text-slate-300 leading-snug break-words">${safeDesc}</p>`
              : ''
          }
        </div>
      </a>

      <div class="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
        <button
          type="button"
          data-copy-url="${safeUrl}"
          title="نسخ الرابط"
          class="px-2.5 py-1.5 rounded-xl text-xs font-extrabold bg-[#060911] hover:bg-[#1e293b] text-slate-200 border border-[#1e293b] transition cursor-pointer"
        >
          نسخ
        </button>
        <span class="hidden sm:inline-flex text-slate-400 group-hover:text-[var(--bio-accent)] transition-transform group-hover:-translate-x-0.5 pointer-events-none">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5"></path>
            <path d="m12 19-7-7 7-7"></path>
          </svg>
        </span>
      </div>
    </div>
  `;
}

function renderCategories() {
  const categories = Array.from(
    new Set(allVisibleLinks.map((l) => (l.category || 'عام').trim()).filter(Boolean))
  );

  if (categories.length <= 1) {
    profileCategoriesBar.classList.add('hidden');
    profileCategoriesBar.innerHTML = '';
    return;
  }

  profileCategoriesBar.classList.remove('hidden');
  profileCategoriesBar.classList.add('flex');

  const accent = currentProfile.accent_color || '#fbbf24';
  const allTabs = ['الكل', ...categories];
  profileCategoriesBar.innerHTML = allTabs
    .map((cat) => {
      const isActive = cat === activeCategory;
      const style = isActive
        ? `background-color: ${escapeHtml(accent)}; border-color: ${escapeHtml(accent)}; color: #060911;`
        : '';
      return `<button
        type="button"
        data-cat-filter="${escapeHtml(cat)}"
        style="${style}"
        class="px-4 py-2 rounded-xl text-sm font-extrabold transition cursor-pointer ${
          isActive
            ? 'shadow-lg'
            : 'bg-[#0f1626] text-slate-200 border border-[#1e293b] hover:border-slate-500'
        }"
      >${escapeHtml(cat)}</button>`;
    })
    .join('');

  profileCategoriesBar.querySelectorAll('[data-cat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.getAttribute('data-cat-filter') || 'الكل';
      renderCategories();
      renderLinks();
    });
  });
}

function renderLinks() {
  const accent = currentProfile.accent_color || '#fbbf24';
  const filtered =
    activeCategory === 'الكل'
      ? allVisibleLinks
      : allVisibleLinks.filter((l) => (l.category || 'عام').trim() === activeCategory);

  if (filtered.length === 0) {
    profileLinksContainer.innerHTML = `
      <div class="surface-card rounded-2xl p-8 text-center space-y-2">
        <div class="text-3xl">🔗</div>
        <p class="text-base font-extrabold text-white">لا توجد روابط مضافة حالياً.</p>
        <p class="text-sm text-slate-400">سيتم عرض روابط المشاريع والحسابات هنا فور إضافتها.</p>
      </div>
    `;
    return;
  }

  const categories = Array.from(
    new Set(filtered.map((l) => (l.category || 'عام').trim()).filter(Boolean))
  );

  if (activeCategory === 'الكل' && categories.length > 1) {
    profileLinksContainer.innerHTML = categories
      .map((cat) => {
        const groupLinks = filtered.filter((l) => (l.category || 'عام').trim() === cat);
        return `
          <div class="space-y-3">
            <div class="flex items-center gap-2 px-1">
              <span class="w-2 h-2 rounded-full" style="background-color: ${escapeHtml(accent)};"></span>
              <h3 class="text-sm sm:text-base font-black text-slate-200">${escapeHtml(cat)}</h3>
            </div>
            <div class="space-y-3">
              ${groupLinks.map((link) => buildLinkCardHtml(link, accent)).join('')}
            </div>
          </div>
        `;
      })
      .join('');
  } else {
    profileLinksContainer.innerHTML = `
      <div class="space-y-3">
        ${filtered.map((link) => buildLinkCardHtml(link, accent)).join('')}
      </div>
    `;
  }

  // Click tracking via safe RPC
  profileLinksContainer.querySelectorAll('[data-bio-link-id]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
      const linkId = anchor.getAttribute('data-bio-link-id');
      if (linkId) {
        void supabase.rpc('increment_bio_link_click', { link_id: linkId });
      }
    });
  });

  // Copy link button
  profileLinksContainer.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const url = btn.getAttribute('data-copy-url') || '';
      try {
        await navigator.clipboard.writeText(url);
        const orig = btn.textContent;
        btn.textContent = 'تم النسخ ✓';
        btn.classList.add('text-emerald-300', 'border-emerald-400/50');
        setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove('text-emerald-300', 'border-emerald-400/50');
        }, 1600);
      } catch {
        // Fallback ignored silently
      }
    });
  });
}

async function loadProfilePage() {
  const [user] = await Promise.all([
    initNavbarAuth(),
    Promise.resolve(initFooter()),
  ]);

  if (isAdminUser(user)) {
    profileAdminBtn.href = `${BASE}profile-admin.html`;
    profileAdminBtn.classList.remove('hidden');
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    if (isAdminUser(session?.user ?? null)) {
      profileAdminBtn.classList.remove('hidden');
    } else {
      profileAdminBtn.classList.add('hidden');
    }
  });

  try {
    const [{ data: profileData }, { data: linksData, error: linksError }] = await Promise.all([
      supabase.from('bio_profile').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('bio_links')
        .select('*')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
    ]);

    if (profileData) {
      currentProfile = { ...currentProfile, ...profileData };
    }
    applyProfileTheme(currentProfile);

    if (linksError) {
      profileLinksContainer.innerHTML =
        '<div class="surface-card rounded-2xl p-6 text-center text-red-300 font-bold">تعذر تحميل الروابط حالياً.</div>';
      return;
    }

    allVisibleLinks = linksData || [];
    renderCategories();
    renderLinks();
  } catch {
    applyProfileTheme(currentProfile);
    profileLinksContainer.innerHTML =
      '<div class="surface-card rounded-2xl p-6 text-center text-red-300 font-bold">حدث خطأ غير متوقع أثناء تحميل الملف الشخصي.</div>';
  }
}

void loadProfilePage();
