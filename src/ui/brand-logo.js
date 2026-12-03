const BASE = import.meta.env.BASE_URL;

export function renderBrandLogo({ href = BASE, compact = false } = {}) {
  const iconSize = compact ? 'w-9 h-9' : 'w-11 h-11';
  const titleSize = compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl';

  return `
    <a href="${href}" class="inline-flex items-center gap-3 group shrink-0">
      <span class="${iconSize} rounded-xl border border-white/10 bg-[var(--bg-card)] group-hover:border-[var(--border-accent)] transition grid place-items-center p-1 shrink-0">
        <img src="${BASE}logo.svg" alt="شعار تعريب" class="w-full h-full object-contain" />
      </span>
      <span class="whitespace-nowrap text-start">
        <span class="block ${titleSize} font-black tracking-tight text-white group-hover:text-[var(--accent-primary)] transition leading-tight">تعريب</span>
        <span class="block text-xs font-bold text-[var(--accent-secondary)] leading-tight">wessam alghamdy63</span>
      </span>
    </a>
  `;
}
