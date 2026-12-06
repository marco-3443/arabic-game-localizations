import { getSiteSettings } from '../core/theme-engine.js';
import { getSiteLang, t } from '../lib/i18n.js';

const BASE = import.meta.env.BASE_URL;

export const BRAND_LOGO_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300" fill="none" class="w-full h-full" aria-hidden="true">
    <defs>
      <linearGradient id="aglBrandGoldBright" x1="60" y1="20" x2="260" y2="280" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="45%" stop-color="#f59e0b" />
        <stop offset="100%" stop-color="#b45309" />
      </linearGradient>
      <linearGradient id="aglBrandGoldRim" x1="160" y1="14" x2="160" y2="286" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fbbf24" />
        <stop offset="60%" stop-color="#d97706" />
        <stop offset="100%" stop-color="#92400e" />
      </linearGradient>
      <linearGradient id="aglBrandShieldLeft" x1="70" y1="30" x2="160" y2="260" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#222021" />
        <stop offset="100%" stop-color="#111216" />
      </linearGradient>
      <linearGradient id="aglBrandShieldRight" x1="160" y1="30" x2="250" y2="260" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#14151a" />
        <stop offset="100%" stop-color="#0a0b0e" />
      </linearGradient>
      <linearGradient id="aglBrandDotGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fbbf24" />
        <stop offset="100%" stop-color="#d97706" />
      </linearGradient>
    </defs>
    <path d="M160 14 C192 34 228 42 256 46 V152 H282 V224 H248 C230 250 198 272 160 286 C122 272 90 250 72 224 C58 228 44 224 38 224 V170 H64 V46 C92 42 128 34 160 14Z" fill="#0d0e12" stroke="url(#aglBrandGoldRim)" stroke-width="2.5" stroke-linejoin="round" />
    <path d="M160 28 C189 45 220 53 245 56 V158 C245 210 209 248 160 268 C111 248 75 210 75 158 V56 C100 53 131 45 160 28Z" fill="#0b0c10" stroke="url(#aglBrandGoldBright)" stroke-width="7" stroke-linejoin="round" />
    <path d="M160 35 C133 50 105 58 82 61 V158 C82 204 114 239 160 258 V35Z" fill="url(#aglBrandShieldLeft)" />
    <path d="M160 35 V258 C206 239 238 204 238 158 V61 C215 58 187 50 160 35Z" fill="url(#aglBrandShieldRight)" />
    <rect x="100" y="68" width="18" height="20" rx="4" fill="url(#aglBrandGoldBright)" />
    <polygon points="109,73 104,82 114,82" fill="#111216" />
    <rect x="100" y="114" width="18" height="20" rx="4" fill="url(#aglBrandGoldBright)" />
    <polygon points="109,129 104,120 114,120" fill="#111216" />
    <rect x="76" y="92" width="20" height="18" rx="4" fill="url(#aglBrandGoldBright)" />
    <polygon points="81,101 90,96 90,106" fill="#111216" />
    <rect x="122" y="92" width="20" height="18" rx="4" fill="url(#aglBrandGoldBright)" />
    <polygon points="137,101 128,96 128,106" fill="#111216" />
    <rect x="204" y="70" width="16" height="16" rx="3" transform="rotate(45 212 78)" fill="url(#aglBrandGoldBright)" />
    <rect x="204" y="116" width="16" height="16" rx="3" transform="rotate(45 212 124)" fill="url(#aglBrandGoldBright)" />
    <rect x="181" y="93" width="16" height="16" rx="3" transform="rotate(45 189 101)" fill="url(#aglBrandGoldBright)" />
    <rect x="227" y="93" width="16" height="16" rx="3" transform="rotate(45 235 101)" fill="url(#aglBrandGoldBright)" />
    <path d="M144 162 L140 144 L152 153 L160 139 L168 153 L180 144 L176 162 Z" fill="url(#aglBrandGoldBright)" stroke="#111216" stroke-width="1.5" stroke-linejoin="round" />
    <rect x="144" y="164" width="32" height="3.5" rx="1.5" fill="url(#aglBrandGoldBright)" />
    <path d="M44 176 H234 V156 H276 V218 H194 C185 238 168 244 144 242 V224 H94 C88 232 76 232 70 220 H44 Z" fill="#0c0d11" />
    <rect x="250" y="176" width="15" height="36" rx="2" fill="#ffffff" />
    <rect x="176" y="197" width="89" height="15" rx="2" fill="#ffffff" />
    <path d="M196 177 L209 200 L222 177" stroke="#ffffff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M182 204 V212 C182 226 171 233 156 233 H151" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" />
    <rect x="122" y="180" width="14" height="32" rx="2" fill="#ffffff" />
    <rect x="54" y="197" width="82" height="15" rx="2" fill="#ffffff" />
    <rect x="54" y="180" width="14" height="32" rx="2" fill="#ffffff" />
    <circle cx="249" cy="166" r="5" fill="url(#aglBrandDotGold)" />
    <circle cx="263" cy="166" r="5" fill="url(#aglBrandDotGold)" />
    <circle cx="121" cy="222" r="5" fill="url(#aglBrandDotGold)" />
    <circle cx="135" cy="222" r="5" fill="url(#aglBrandDotGold)" />
    <circle cx="84" cy="222" r="5" fill="url(#aglBrandDotGold)" />
  </svg>
`;

function escapeAttr(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderBrandLogo({ href = BASE, compact = false } = {}) {
  const settings = getSiteSettings();
  const isEn = getSiteLang() === 'en';
  const defaultBrand = t('brand_default');
  const brandName = escapeAttr(
    isEn && settings.site_brand_name === 'تعريب' ? defaultBrand : settings.site_brand_name || defaultBrand
  );
  const devTag = escapeAttr(settings.site_developer_tag || 'wessam alghamdy63');
  const sizePx = compact ? Math.min(40, settings.logo_size_px || 48) : (settings.logo_size_px || 48);
  const titleSize = compact ? 'text-base' : 'text-lg';

  const customUrl = /^https?:\/\//i.test(settings.custom_logo_url || '')
    ? settings.custom_logo_url
    : `${BASE}logo.svg`;

  let iconHtml = '';
  if (settings.logo_mode === 'custom_url') {
    iconHtml = `<span class="taarib-crest-glow shrink-0"><img src="${escapeAttr(customUrl)}" alt="${brandName}" style="width:${sizePx}px;height:${sizePx}px;" class="relative z-10 rounded-xl border border-white/[0.08] bg-[#08090d] p-0.5 object-contain group-hover:border-[var(--border-accent)] transition" /></span>`;
  } else if (settings.logo_mode === 'svg_crest') {
    iconHtml = `<span class="taarib-crest-glow shrink-0"><img src="${BASE}logo.svg" alt="${brandName}" style="width:${sizePx}px;height:${sizePx}px;" class="relative z-10 rounded-xl border border-white/[0.08] bg-[#08090d] p-0.5 object-contain group-hover:border-[var(--border-accent)] transition" /></span>`;
  }

  return `
    <a href="${href}" class="inline-flex items-center gap-3 group shrink-0">
      ${iconHtml}
      <span class="whitespace-nowrap text-start">
        <span class="block ${titleSize} font-black tracking-tight text-white group-hover:text-[var(--accent-secondary)] transition leading-tight">${brandName}</span>
        <span class="block text-xs font-bold text-slate-400 leading-tight">${devTag}</span>
      </span>
    </a>
  `;
}
