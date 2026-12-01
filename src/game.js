import './style.css';
import { initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';

const BASE = import.meta.env.BASE_URL;
const root = document.getElementById('gamePageRoot');
const yearNow = document.getElementById('yearNow');

if (yearNow) {
  yearNow.textContent = String(new Date().getFullYear());
}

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
    <div class="text-center py-16 px-6 bg-card border border-slate-800 rounded-2xl space-y-4">
      <h2 class="text-2xl font-extrabold text-white">تعذر العثور على اللعبة المطلوبة</h2>
      <p class="text-sm text-slate-400">${escapeHtml(message)}</p>
      <a href="${escapeHtml(BASE)}" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian">
        ← العودة للرئيسية
      </a>
    </div>
  `;
}

function renderGamePage(game) {
  document.title = `${game.title_en} — تعريبات wessam alghamdy63`;
  const isDone = game.status === 'مكتمل';
  const contain = game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
  const badgeCls = isDone
    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
    : 'bg-amber-500/20 text-amber-300 border-amber-400/40';
  const imgCls = contain
    ? 'w-full h-full object-contain p-8'
    : 'w-full h-full object-cover object-center';

  const featuresHtml = (game.features || ['تعريب احترافي متكامل.'])
    .map((f) => `<li class="flex items-start gap-2.5"><span class="text-sky-400 mt-1">✦</span><span>${escapeHtml(f)}</span></li>`)
    .join('');

  const stepsHtml = (game.install_steps || [])
    .map(
      (s, i) => `
      <li class="flex items-start gap-3.5 bg-obsidian/70 border border-slate-800 rounded-xl p-4">
        <span class="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/40 font-extrabold text-xs grid place-items-center shrink-0">
          ${i + 1}
        </span>
        <span class="text-sm sm:text-base text-slate-200 leading-relaxed">${escapeHtml(s)}</span>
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
      <li class="flex flex-wrap items-baseline gap-2 border-b border-slate-800/70 last:border-b-0 pb-2.5 last:pb-0">
        <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-400/15 text-sky-300 border border-sky-400/30">${escapeHtml(entry.version)}</span>
        <span class="text-xs text-slate-500">${escapeHtml(entry.date)}</span>
        <span class="text-sm text-slate-300 w-full sm:w-auto">${escapeHtml(entry.notes)}</span>
      </li>`
    )
    .join('');

  root.innerHTML = `
    <div class="mb-6">
      <a href="${escapeHtml(BASE)}" class="inline-flex items-center gap-2 text-sm font-bold text-sky-300 hover:text-amber-300 transition">
        ← العودة للرئيسية
      </a>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Right / Main Column: Cover + Description + Features + Steps -->
      <div class="lg:col-span-8 space-y-6">
        <div class="relative aspect-video w-full rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 to-[#090d16] border border-slate-800 shadow-2xl">
          <img src="${escapeHtml(resolveAsset(game.cover))}" alt="${escapeHtml(game.title_en)}" class="${imgCls}" />
          <span class="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border ${badgeCls}">
            ${escapeHtml(game.status)}
          </span>
        </div>

        <div class="bg-card border border-slate-800 rounded-2xl p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 dir="ltr" class="text-2xl sm:text-4xl font-extrabold text-white text-start">${escapeHtml(game.title_en)}</h2>
            <span class="px-3 py-1 rounded-full text-xs font-bold bg-sky-400/15 text-sky-300 border border-sky-400/30">${escapeHtml(game.version)}</span>
          </div>
          <p class="text-sm sm:text-base text-slate-300 leading-relaxed">${escapeHtml(game.description || '')}</p>
          <div class="rounded-xl bg-sky-400/10 border border-sky-400/25 px-4 py-2.5 text-xs sm:text-sm font-bold text-sky-200">
            ✨ مُعرَّب باحترافية باستخدام تقنيات الذكاء الاصطناعي المتقدمة مع التدقيق الشامل وضبط الخطوط
          </div>
        </div>

        <section class="bg-card border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 class="text-lg font-extrabold text-sky-300">مميزات التعريب</h3>
          <ul class="space-y-2.5 text-sm sm:text-base text-slate-300">${featuresHtml}</ul>
        </section>

        <section class="bg-card border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 class="text-lg font-extrabold text-amber-400">خطوات التركيب</h3>
          <ol class="space-y-3">${stepsHtml}</ol>
        </section>

        <section class="bg-card border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 class="text-lg font-extrabold text-slate-100">سجل التغييرات (Changelog)</h3>
          <ul class="space-y-3">${changelogHtml}</ul>
        </section>
      </div>

      <!-- Left / Sticky Sidebar: Quick Info + Download -->
      <aside class="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
        <div class="bg-card border border-sky-400/30 rounded-2xl p-6 space-y-5 shadow-xl">
          <h3 class="text-base font-extrabold text-white border-b border-slate-800 pb-3">معلومات سريعة</h3>

          <div>
            <div class="flex justify-between text-xs text-slate-400 mb-1.5">
              <span>${escapeHtml(game.stage_note || game.status)}</span>
              <strong class="text-amber-300">${Number(game.progress)}%</strong>
            </div>
            <div class="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-amber-500 to-sky-400" style="width: ${Number(game.progress)}%"></div>
            </div>
          </div>

          <dl class="grid grid-cols-2 gap-3 text-xs sm:text-sm">
            <div class="bg-obsidian/70 border border-slate-800 rounded-xl p-3">
              <dt class="text-[11px] text-slate-500">رقم الإصدار</dt>
              <dd class="font-bold text-slate-100 mt-0.5">${escapeHtml(game.version)}</dd>
            </div>
            <div class="bg-obsidian/70 border border-slate-800 rounded-xl p-3">
              <dt class="text-[11px] text-slate-500">حجم الملف</dt>
              <dd class="font-bold text-slate-100 mt-0.5">${escapeHtml(game.file_size || 'غير محدد')}</dd>
            </div>
            <div class="bg-obsidian/70 border border-slate-800 rounded-xl p-3">
              <dt class="text-[11px] text-slate-500">المحرك</dt>
              <dd class="font-bold text-slate-100 mt-0.5">${escapeHtml(game.engine || '-')}</dd>
            </div>
            <div class="bg-obsidian/70 border border-slate-800 rounded-xl p-3">
              <dt class="text-[11px] text-slate-500">آخر تحديث</dt>
              <dd class="font-bold text-slate-100 mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
            </div>
            ${
              Number(game.progress) === 100 && Number(game.workHours) > 0
                ? `<div class="col-span-2 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3 flex items-center justify-between">
                    <dt class="text-xs text-amber-200 font-bold">⏱️ مدة العمل</dt>
                    <dd class="font-extrabold text-amber-300">${Number(game.workHours)} ساعة</dd>
                  </div>`
                : ''
            }
          </dl>

          ${
            game.download_url && game.download_url.trim() !== '' && game.download_url !== '#'
              ? `<a
                  href="${escapeHtml(game.download_url)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="block w-full text-center py-3.5 px-5 rounded-xl text-base font-extrabold bg-gradient-to-r from-amber-500 to-amber-400 text-obsidian hover:brightness-110 transition shadow-lg shadow-amber-500/20"
                >
                  تحميل التعريب مباشر
                </a>`
              : `<button
                  type="button"
                  disabled
                  aria-disabled="true"
                  class="block w-full text-center py-3.5 px-5 rounded-xl text-sm font-bold bg-slate-800/80 text-slate-400 border border-slate-700 cursor-not-allowed opacity-80"
                >
                  قريباً — بانتظار رفع الملف
                </button>`
          }

          <a
            href="${escapeHtml(`${import.meta.env.BASE_URL}reports.html?game=${encodeURIComponent(game.id)}`)}"
            class="block w-full text-center py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-obsidian/80 hover:bg-slate-800 text-sky-300 border border-sky-400/30 transition"
          >
            الإبلاغ عن مشكلة في التعريب
          </a>

          <div class="rounded-2xl bg-sky-400/10 border border-sky-400/30 p-4 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-xs sm:text-sm font-extrabold text-sky-300">🔄 تحديثات مستمرة ودعم فني</h4>
              <button
                id="copyGameLinkBtn"
                type="button"
                class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white transition cursor-pointer shrink-0"
              >
                📋 نسخ الرابط
              </button>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
              ملفات التعريب قابلة للتحديث المستمر لتحسين جودة الترجمة وإصلاح أي أخطاء تقنية. احرص دائماً على تحميل التعريب ومتابعة آخر الإصدارات من موقعنا الرسمي هنا (<span dir="ltr" class="text-sky-300 font-semibold">marco-3443.github.io/arabic-game-localizations</span>) لضمان الحصول على أفضل جودة وتجربة لعب خالية من المشاكل.
            </p>
            <p class="text-[11px] text-slate-400">
              إذا واجهت مشكلة غير محلولة في الإصدار الحالي، يمكنك <a href="${escapeHtml(`${import.meta.env.BASE_URL}reports.html?game=${encodeURIComponent(game.id)}`)}" class="text-amber-300 underline hover:text-amber-200">الإبلاغ عن مشكلة</a> مباشرة.
            </p>
          </div>

          <div class="pt-3 border-t border-white/10 space-y-2.5">
            <p class="text-[11px] text-slate-400 text-center leading-relaxed">
              جميع التعريبات مجانية بالكامل — الدعم اختياري ويساعدنا على الاستمرار
            </p>
            <a
              href="https://www.patreon.com/cw/wessam_alghamdy63"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/35 transition"
            >
              <span aria-hidden="true">❤️</span>
              <span>ادعمنا على Patreon</span>
            </a>
          </div>

          <p class="text-[11px] text-slate-500 text-center">
            بإشراف: <strong class="text-slate-300">wessam alghamdy63</strong> • وسم: <code class="text-sky-300">${escapeHtml(game.release_tag)}</code>
          </p>
        </div>
      </aside>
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
