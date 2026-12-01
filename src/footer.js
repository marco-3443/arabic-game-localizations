import { PATREON_URL } from './authNav.js';

export function initFooter(footerId = 'siteFooter') {
  const footer = document.getElementById(footerId);
  if (!footer) return;

  const year = new Date().getFullYear();
  footer.className = 'border-t border-white/10 bg-[#050811]/80 backdrop-blur-md py-7 text-xs sm:text-sm text-slate-400 mt-auto';
  footer.innerHTML = `
    <div class="max-w-[1700px] w-[94%] mx-auto flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1">
        <div>جميع الحقوق محفوظة © ${year} — <strong class="text-sky-300">wessam alghamdy63</strong></div>
        <p class="text-xs text-slate-500">
          جميع التعريبات مجانية ومطوّرة بأحدث تقنيات الذكاء الاصطناعي والهندسة العكسية — تابع موقعنا الرسمي دائماً للحصول على أحدث التحديثات والإصلاحات.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <a
          href="${PATREON_URL}"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/35 text-xs font-bold transition"
        >
          <span aria-hidden="true">❤️</span>
          <span>ادعمنا على Patreon</span>
        </a>
      </div>
    </div>
  `;
}
