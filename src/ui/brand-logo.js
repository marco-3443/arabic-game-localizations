const BASE = import.meta.env.BASE_URL;

export const BRAND_LOGO_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 260" fill="none" class="w-full h-full" aria-hidden="true">
    <defs>
      <linearGradient id="aglBrandGold" x1="28" y1="18" x2="212" y2="242" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fbbf24" />
        <stop offset="55%" stop-color="#eab308" />
        <stop offset="100%" stop-color="#d97706" />
      </linearGradient>
      <linearGradient id="aglBrandMetal" x1="120" y1="10" x2="120" y2="250" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#1b1c22" />
        <stop offset="100%" stop-color="#09090b" />
      </linearGradient>
    </defs>
    <path d="M120 12L216 44V128C216 186 175 227 120 246C65 227 24 186 24 128V44L120 12Z" fill="url(#aglBrandMetal)" stroke="#2e313d" stroke-width="5" />
    <path d="M120 24L204 52V127C204 178 168 214 120 232C72 214 36 178 36 127V52L120 24Z" fill="none" stroke="url(#aglBrandGold)" stroke-width="3" stroke-opacity="0.82" />
    <path d="M62 84H75V71H89V84H102V98H89V111H75V98H62V84Z" fill="url(#aglBrandGold)" />
    <path d="M156 68L165 77L156 86L147 77Z" fill="url(#aglBrandGold)" />
    <path d="M172 84L181 93L172 102L163 93Z" fill="url(#aglBrandGold)" />
    <path d="M156 100L165 109L156 118L147 109Z" fill="url(#aglBrandGold)" />
    <path d="M140 84L149 93L140 102L131 93Z" fill="url(#aglBrandGold)" />
    <path d="M176 152V172H118V192H106" stroke="#ffffff" stroke-width="8" stroke-linecap="square" stroke-linejoin="miter" />
    <path d="M152 172V158H136V172" stroke="#ffffff" stroke-width="8" stroke-linecap="square" stroke-linejoin="miter" />
    <path d="M96 154V172H56V154" stroke="#ffffff" stroke-width="8" stroke-linecap="square" stroke-linejoin="miter" />
    <rect x="169" y="136" width="6" height="6" fill="#f59e0b" />
    <rect x="177" y="136" width="6" height="6" fill="#f59e0b" />
    <rect x="89" y="182" width="6" height="6" fill="#f59e0b" />
    <rect x="97" y="182" width="6" height="6" fill="#f59e0b" />
    <rect x="73" y="182" width="6" height="6" fill="#f59e0b" />
  </svg>
`;

export function renderBrandLogo({ href = BASE, compact = false } = {}) {
  const iconSize = compact ? 'w-10 h-10' : 'w-12 h-12';
  const titleSize = compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl';

  return `
    <a href="${href}" class="inline-flex items-center gap-3 group shrink-0">
      <span class="${iconSize} rounded-xl border border-white/10 bg-[var(--bg-card)] group-hover:border-[var(--border-accent)] transition grid place-items-center p-1 shrink-0">
        ${BRAND_LOGO_SVG}
      </span>
      <span class="whitespace-nowrap text-start">
        <span class="block ${titleSize} font-black tracking-tight text-white group-hover:text-[var(--accent-primary)] transition leading-tight">تعريب</span>
        <span class="block text-xs font-bold text-[var(--accent-secondary)] leading-tight">wessam alghamdy63</span>
      </span>
    </a>
  `;
}
