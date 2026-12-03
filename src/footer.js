import { PATREON_URL } from './authNav.js';

export function initFooter(footerId = 'siteFooter') {
  const footer = document.getElementById(footerId);
  if (!footer) return;

  const year = new Date().getFullYear();
  footer.className = 'border-t border-[var(--border-subtle)] bg-[var(--bg-main)] py-5 text-sm sm:text-base text-white mt-auto';
  footer.innerHTML = `
    <div class="site-container flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <div class="font-extrabold text-white">منصة <span class="text-[var(--accent-primary)]">تعريب</span> © ${year} — <span class="text-[var(--accent-secondary)]">wessam alghamdy63</span></div>
        <p class="text-sm text-slate-200 font-semibold">
          منصة تعريب لتعريب الألعاب والبرامج بالذكاء الاصطناعي والهندسة العكسية مجاناً — تابع موقعنا الرسمي دائماً للحصول على أحدث التحديثات.
        </p>
      </div>
      <a
        href="${PATREON_URL}"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/50 text-sm sm:text-base font-extrabold transition"
      >
        <span aria-hidden="true">❤️</span>
        <span>ادعمنا على Patreon</span>
      </a>
    </div>
  `;
}
