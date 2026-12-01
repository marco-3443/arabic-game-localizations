import { PATREON_URL } from './authNav.js';

export function initFooter(footerId = 'siteFooter') {
  const footer = document.getElementById(footerId);
  if (!footer) return;

  const year = new Date().getFullYear();
  footer.className = 'border-t border-white/10 bg-[#050811]/85 backdrop-blur-md py-8 text-[15px] sm:text-base text-[#e2e8f0] mt-auto';
  footer.innerHTML = `
    <div class="max-w-[1700px] w-[94%] mx-auto flex flex-wrap items-center justify-between gap-4">
      <div class="space-y-1.5">
        <div class="font-bold text-[#f8fafc]">جميع الحقوق محفوظة © ${year} — <strong class="text-sky-300">wessam alghamdy63</strong></div>
        <p class="text-[15px] sm:text-base text-[#cbd5e1] leading-relaxed">
          جميع التعريبات مجانية ومطوّرة بأحدث تقنيات الذكاء الاصطناعي والهندسة العكسية — تابع موقعنا الرسمي دائماً للحصول على أحدث التحديثات والإصلاحات.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <a
          href="${PATREON_URL}"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/40 text-base font-bold transition"
        >
          <span aria-hidden="true">❤️</span>
          <span>ادعمنا على Patreon</span>
        </a>
      </div>
    </div>
  `;
}
