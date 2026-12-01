import './style.css';
import { initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';

const BASE = import.meta.env.BASE_URL;
const root = document.getElementById('gamePageRoot');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CACHE_BUSTER = Date.now();

function resolveAsset(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}?v=${CACHE_BUSTER}`;
}

function renderNotFound(message) {
  root.innerHTML = `
    <div class="text-center py-16 px-6 glass-card rounded-3xl space-y-5 max-w-2xl mx-auto">
      <h2 class="text-2xl sm:text-3xl font-extrabold text-[#f8fafc]">تعذر العثور على اللعبة المطلوبة</h2>
      <p class="text-base sm:text-lg text-[#e2e8f0] leading-relaxed">${escapeHtml(message)}</p>
      <a href="${escapeHtml(BASE)}" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-base font-extrabold bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:brightness-110 transition">
        ← العودة للرئيسية
      </a>
    </div>
  `;
}

function renderGamePage(game) {
  document.title = `${game.title_en} — تعريبات wessam alghamdy63`;
  const isDone = game.status === 'مكتمل' || Number(game.progress) === 100;
  const hasWorkHours = Number(game.progress) === 100 && Number(game.workHours) > 0;
  const contain = game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
  const coverUrl = resolveAsset(game.cover);

  const statusBadgeCls = isDone
    ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
    : 'bg-amber-500/25 text-amber-200 border-amber-400/50';

  const featuresHtml = (game.features || ['تعريب احترافي متكامل.'])
    .map(
      (f) => `
      <li class="flex items-start gap-3 text-base text-[#e2e8f0] leading-relaxed">
        <span class="w-6 h-6 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-300 grid place-items-center text-sm shrink-0 mt-1">✦</span>
        <span>${escapeHtml(f)}</span>
      </li>`
    )
    .join('');

  const stepsHtml = (game.install_steps || [])
    .map(
      (s, i) => `
      <li class="flex items-start gap-4 bg-[#060b16]/85 border border-white/10 rounded-2xl p-4 sm:p-5">
        <span class="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 font-black text-lg grid place-items-center shrink-0 shadow-md shadow-amber-500/20">
          ${i + 1}
        </span>
        <span class="text-base text-[#e2e8f0] leading-relaxed pt-1">${escapeHtml(s)}</span>
      </li>`
    )
    .join('');

  const logs =
    game.changelog && game.changelog.length
      ? game.changelog
      : [{ version: game.version, date: game.updated_at, notes: game.stage_note || 'تحديث.' }];

  const changelogHtml = logs
    .map(
      (entry) => `
      <li class="bg-[#060b16]/75 border border-white/10 rounded-2xl p-4 space-y-2">
        <div class="flex flex-wrap items-center gap-3">
          <span class="px-3 py-1 rounded-full text-sm font-extrabold bg-sky-500/20 text-sky-200 border border-sky-400/40">${escapeHtml(entry.version)}</span>
          <span class="text-sm font-semibold text-slate-300">${escapeHtml(entry.date)}</span>
        </div>
        <p class="text-base text-[#e2e8f0] leading-relaxed">${escapeHtml(entry.notes)}</p>
      </li>`
    )
    .join('');

  const screenshots = Array.isArray(game.screenshots) ? game.screenshots.filter(Boolean) : [];
  const screenshotsSectionHtml = screenshots.length
    ? `
      <section class="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
        <h3 class="text-xl sm:text-2xl font-extrabold text-[#f8fafc] flex items-center gap-2.5">
          <span aria-hidden="true">🖼️</span>
          <span>لقطات من داخل التعريب</span>
        </h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${screenshots
            .map(
              (src, idx) => `
              <a href="${escapeHtml(resolveAsset(src))}" target="_blank" rel="noopener noreferrer" class="group block rounded-2xl overflow-hidden border border-white/15 bg-[#050811] aspect-video">
                <img src="${escapeHtml(resolveAsset(src))}" alt="${escapeHtml(game.title_en)} - لقطة ${idx + 1}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" loading="lazy" />
              </a>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const hasDownload = Boolean(game.download_url && game.download_url.trim() !== '' && game.download_url !== '#');
  const downloadCtaHtml = hasDownload
    ? `<a
        href="${escapeHtml(game.download_url)}"
        target="_blank"
        rel="noopener noreferrer"
        class="flex flex-col items-center justify-center gap-1 w-full text-center py-4 px-6 rounded-2xl text-lg font-black bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-slate-950 hover:brightness-110 transition shadow-xl shadow-amber-500/25"
      >
        <span class="flex items-center gap-2">
          <span aria-hidden="true">⬇️</span>
          <span>تحميل التعريب مباشر</span>
        </span>
        <span class="text-sm font-bold text-slate-900/90">حجم الحزمة: ${escapeHtml(game.file_size || 'غير محدد')}</span>
      </a>`
    : `<button
        type="button"
        disabled
        aria-disabled="true"
        class="block w-full text-center py-4 px-6 rounded-2xl text-base font-extrabold bg-slate-800/90 text-slate-300 border border-slate-600 cursor-not-allowed opacity-85"
      >
        قريباً — بانتظار رفع الملف
      </button>`;

  const reportHref = `${BASE}reports.html?game=${encodeURIComponent(game.id)}`;

  root.innerHTML = `
    <div class="space-y-8">
      <!-- Cinematic Hero Header -->
      <section class="relative rounded-3xl overflow-hidden border border-white/15 bg-[#060b16] shadow-2xl min-h-[300px] sm:min-h-[380px] flex flex-col justify-between">
        ${
          contain
            ? `<div class="absolute inset-0 bg-gradient-to-br from-[#0b1328] via-[#070b16] to-[#111936]"></div>
               <img src="${escapeHtml(coverUrl)}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover opacity-20 blur-xl scale-110" />
               <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(game.title_en)}" class="relative z-0 mx-auto max-h-[260px] sm:max-h-[320px] w-auto object-contain pt-8 px-6 opacity-95" />`
            : `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(game.title_en)}" class="absolute inset-0 w-full h-full object-cover object-center" />`
        }
        <div class="absolute inset-0 bg-gradient-to-t from-[#050811] via-[#050811]/75 to-[#050811]/35"></div>
        <div class="absolute inset-0 bg-gradient-to-l from-[#050811]/85 via-transparent to-transparent"></div>

        <div class="relative z-10 p-6 sm:p-8 flex items-center justify-between gap-4">
          <a href="${escapeHtml(BASE)}" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-base font-bold bg-[#050811]/80 hover:bg-sky-500/20 text-[#f8fafc] border border-white/20 backdrop-blur-md transition">
            ← العودة للرئيسية
          </a>
          <span class="px-4 py-1.5 rounded-full text-sm font-extrabold backdrop-blur-md border ${statusBadgeCls}">
            ${escapeHtml(game.status)} • ${Number(game.progress)}%
          </span>
        </div>

        <div class="relative z-10 p-6 sm:p-10 pt-10 space-y-4">
          <div class="flex flex-wrap items-center gap-3">
            <span class="px-3.5 py-1.5 rounded-full text-sm font-extrabold bg-sky-500/25 text-sky-200 border border-sky-400/45 backdrop-blur-md">
              الإصدار ${escapeHtml(game.version)}
            </span>
            ${
              game.genre
                ? `<span class="px-3.5 py-1.5 rounded-full text-sm font-bold bg-violet-500/25 text-violet-200 border border-violet-400/40 backdrop-blur-md">
                    🎮 ${escapeHtml(game.genre)}
                  </span>`
                : ''
            }
            ${
              hasWorkHours
                ? `<span class="px-3.5 py-1.5 rounded-full text-sm font-extrabold bg-amber-500/25 text-amber-200 border border-amber-400/45 backdrop-blur-md">
                    ⏱️ مدة العمل: ${Number(game.workHours)} ساعة
                  </span>`
                : ''
            }
          </div>

          <h1 dir="ltr" class="text-3xl md:text-5xl font-extrabold text-[#f8fafc] tracking-tight text-start drop-shadow-lg">
            ${escapeHtml(game.title_en)}
          </h1>
        </div>
      </section>

      <!-- Two-Column Layout: Main 65% (8 cols) + Sticky Download Sidebar 35% (4 cols) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <!-- Main Column (Right in RTL) -->
        <div class="lg:col-span-8 space-y-6">
          <!-- Description & AI Quality Badge -->
          <section class="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 class="text-xl sm:text-2xl font-extrabold text-[#f8fafc] flex items-center gap-2.5">
              <span aria-hidden="true">📖</span>
              <span>وصف اللعبة والتعريب</span>
            </h2>
            <p class="text-[17px] sm:text-lg text-[#e2e8f0] leading-relaxed">
              ${escapeHtml(game.description || '')}
            </p>
            <div class="rounded-2xl bg-gradient-to-r from-sky-500/20 via-indigo-500/15 to-violet-500/20 border border-sky-400/45 px-5 py-4 text-base font-extrabold text-sky-100 leading-relaxed shadow-inner">
              ✨ مُعرَّب باحترافية باستخدام تقنيات الذكاء الاصطناعي المتقدمة مع التدقيق الشامل وضبط الخطوط
            </div>
          </section>

          <!-- Features -->
          <section class="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
            <h3 class="text-xl sm:text-2xl font-extrabold text-[#f8fafc] flex items-center gap-2.5">
              <span aria-hidden="true">⚡</span>
              <span>مميزات التعريب</span>
            </h3>
            <ul class="space-y-3.5">
              ${featuresHtml}
            </ul>
          </section>

          <!-- Numbered Install Steps -->
          <section class="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
            <h3 class="text-xl sm:text-2xl font-extrabold text-[#f8fafc] flex items-center gap-2.5">
              <span aria-hidden="true">🛠️</span>
              <span>خطوات التثبيت</span>
            </h3>
            <ol class="space-y-4">
              ${stepsHtml}
            </ol>
          </section>

          <!-- Screenshots (if any) -->
          ${screenshotsSectionHtml}

          <!-- Changelog -->
          <section class="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
            <h3 class="text-xl sm:text-2xl font-extrabold text-[#f8fafc] flex items-center gap-2.5">
              <span aria-hidden="true">📝</span>
              <span>سجل التغييرات (Changelog)</span>
            </h3>
            <ul class="space-y-3.5">
              ${changelogHtml}
            </ul>
          </section>
        </div>

        <!-- Sticky Download & Alerts Sidebar (Left in RTL) -->
        <aside class="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div class="glass-card border border-sky-400/35 rounded-3xl p-6 space-y-6 shadow-2xl">
            <!-- Big Gold Download Button -->
            ${downloadCtaHtml}

            <!-- Progress & Technical Info -->
            <div class="space-y-4 pt-1">
              <div>
                <div class="flex justify-between items-center text-sm sm:text-base text-[#e2e8f0] mb-2 gap-2">
                  <span class="font-semibold">${escapeHtml(game.stage_note || game.status)}</span>
                  <strong class="text-amber-300 font-black shrink-0">${Number(game.progress)}%</strong>
                </div>
                <div class="h-3 rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
                  <div class="h-full rounded-full bg-gradient-to-r from-amber-400 via-sky-400 to-violet-400" style="width: ${Number(game.progress)}%"></div>
                </div>
              </div>

              <dl class="grid grid-cols-2 gap-3">
                <div class="bg-[#060b16]/85 border border-white/10 rounded-2xl p-3.5">
                  <dt class="text-sm font-semibold text-slate-300">رقم الإصدار</dt>
                  <dd class="text-base font-extrabold text-[#f8fafc] mt-1">${escapeHtml(game.version)}</dd>
                </div>
                <div class="bg-[#060b16]/85 border border-white/10 rounded-2xl p-3.5">
                  <dt class="text-sm font-semibold text-slate-300">حجم الملف</dt>
                  <dd class="text-base font-extrabold text-[#f8fafc] mt-1">${escapeHtml(game.file_size || 'غير محدد')}</dd>
                </div>
                <div class="bg-[#060b16]/85 border border-white/10 rounded-2xl p-3.5">
                  <dt class="text-sm font-semibold text-slate-300">المحرك</dt>
                  <dd class="text-base font-extrabold text-[#f8fafc] mt-1">${escapeHtml(game.engine || '-')}</dd>
                </div>
                <div class="bg-[#060b16]/85 border border-white/10 rounded-2xl p-3.5">
                  <dt class="text-sm font-semibold text-slate-300">آخر تحديث</dt>
                  <dd class="text-base font-extrabold text-[#f8fafc] mt-1">${escapeHtml(game.updated_at || '-')}</dd>
                </div>
                ${
                  hasWorkHours
                    ? `<div class="col-span-2 bg-amber-500/15 border border-amber-400/45 rounded-2xl p-4 flex items-center justify-between">
                        <dt class="text-base font-extrabold text-amber-200">⏱️ مدة العمل</dt>
                        <dd class="text-lg font-black text-amber-300">${Number(game.workHours)} ساعة</dd>
                      </div>`
                    : ''
                }
              </dl>
            </div>

            <!-- Continuous Updates Alert Box -->
            <div class="rounded-2xl bg-sky-500/15 border border-sky-400/45 p-5 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-base font-extrabold text-[#f8fafc]">🔄 تحديثات مستمرة ودعم فني</h4>
                <button
                  id="copyGameLinkBtn"
                  type="button"
                  class="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-bold text-[#f8fafc] transition cursor-pointer shrink-0"
                >
                  📋 نسخ الرابط
                </button>
              </div>
              <p class="text-[15px] sm:text-base text-[#e2e8f0] leading-relaxed">
                ملفات التعريب قابلة للتحديث المستمر لتحسين جودة الترجمة وإصلاح أي أخطاء تقنية. احرص دائماً على تحميل التعريب ومتابعة آخر الإصدارات من موقعنا الرسمي (<span dir="ltr" class="text-sky-300 font-extrabold">marco-3443.github.io/arabic-game-localizations</span>) لضمان الحصول على أفضل جودة وتجربة لعب خالية من المشاكل.
              </p>
            </div>

            <!-- Quick Action Buttons -->
            <div class="space-y-3 pt-1">
              <a
                href="${escapeHtml(reportHref)}"
                class="flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-2xl text-base font-extrabold bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-400/40 transition"
              >
                <span aria-hidden="true">🛠️</span>
                <span>الإبلاغ عن مشكلة في هذه اللعبة</span>
              </a>

              <div class="pt-3 border-t border-white/10 space-y-2.5">
                <p class="text-sm text-slate-300 text-center leading-relaxed">
                  جميع التعريبات مجانية بالكامل — الدعم اختياري ويساعدنا على الاستمرار
                </p>
                <a
                  href="https://www.patreon.com/cw/wessam_alghamdy63"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-2xl text-base font-extrabold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/45 transition"
                >
                  <span aria-hidden="true">❤️</span>
                  <span>ادعمنا على Patreon</span>
                </a>
              </div>
            </div>

            <p class="text-sm text-slate-300 text-center pt-1">
              بإشراف: <strong class="text-[#f8fafc]">wessam alghamdy63</strong> • وسم: <code class="text-sky-300 font-bold">${escapeHtml(game.release_tag)}</code>
            </p>
          </div>
        </aside>
      </div>
    </div>
  `;

  const copyBtn = document.getElementById('copyGameLinkBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        copyBtn.textContent = '✓ تم النسخ!';
        setTimeout(() => {
          copyBtn.textContent = '📋 نسخ الرابط';
        }, 2000);
      } catch {
        // Ignore clipboard errors
      }
    });
  }
}

async function init() {
  void initNavbarAuth();
  initFooter();
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) {
    renderNotFound('لم يتم تحديد معرّف اللعبة في الرابط (?id=...).');
    return;
  }

  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/games.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const games = Array.isArray(data.games) ? data.games : [];
    const game = games.find((g) => g.id === id);
    if (!game) {
      renderNotFound(`لا توجد لعبة مسجلة بالمعرّف "${id}".`);
      return;
    }
    renderGamePage(game);
  } catch (err) {
    renderNotFound(`تعذر تحميل البيانات: ${err.message}`);
  }
}

init();
