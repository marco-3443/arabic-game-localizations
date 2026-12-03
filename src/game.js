import './style.css';
import { initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import { initSecurityWasm, wasmVerifyGameEntry } from './securityWasm.js';
import { verifyGamesJsonOrBlock } from './security/shield.js';
import { mountGameComments } from './gameComments.js';
import { supabase } from './supabaseClient.js';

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
  return `${BASE}${path.replace(/^\/+/, '')}?v=${CACHE_BUSTER}`;
}

function renderNotFound(message) {
  root.innerHTML = `
    <div class="text-center py-12 px-6 surface-card rounded-2xl space-y-4 max-w-2xl mx-auto">
      <h2 class="text-2xl font-black text-white">تعذر العثور على اللعبة المطلوبة</h2>
      <p class="text-base text-slate-200">${escapeHtml(message)}</p>
      <a href="${escapeHtml(BASE)}" class="btn-gold">← العودة للرئيسية</a>
    </div>
  `;
}

function renderGamePage(game) {
  document.title = `${game.title_en} — تعريبات wessam alghamdy63`;
  const isLocked = Boolean(game.is_locked) || game.id === 'pbz-ar' || game.id === 'phantom-blade-zero';
  const isDone = !isLocked && (game.status === 'مكتمل' || Number(game.progress) === 100);
  const workDurationLabel =
    !isLocked && Number(game.progress) === 100
      ? game.workDuration
        ? String(game.workDuration)
        : Number(game.workHours) > 0
          ? `${Number(game.workHours)} ساعة`
          : ''
      : '';
  const contain = game.cover_mode === 'contain' || (game.cover && game.cover.endsWith('.png'));
  const coverUrl = resolveAsset(game.cover);

  const statusBadgeCls = isLocked
    ? 'bg-[#1a1216] text-[#fda4af] border border-[#be123c]/50'
    : isDone
      ? 'bg-emerald-500 text-[#060911]'
      : 'bg-[#fbbf24] text-[#060911]';
  const heroStatusLabel = isLocked ? '🔒 تم إنهاء التعريب' : `${escapeHtml(game.status)} • ${Number(game.progress)}%`;

  const featuresHtml = (game.features || ['تعريب احترافي متكامل.'])
    .map(
      (f) => `
      <li class="flex items-start gap-2.5 text-base text-white">
        <span class="text-[#fbbf24] font-black shrink-0">✦</span>
        <span>${escapeHtml(f)}</span>
      </li>`
    )
    .join('');

  const stepsHtml = (game.install_steps || [])
    .map(
      (s, i) => `
      <li class="flex items-start gap-3 bg-[#060911] border border-[#1e293b] rounded-xl p-3.5">
        <span class="w-8 h-8 rounded-lg bg-[#fbbf24] text-[#060911] font-black text-base grid place-items-center shrink-0">
          ${i + 1}
        </span>
        <span class="text-base text-white pt-0.5">${escapeHtml(s)}</span>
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
      <li class="bg-[#060911] border border-[#1e293b] rounded-xl p-3.5 space-y-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="px-2.5 py-0.5 rounded-lg text-sm font-extrabold bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40">${escapeHtml(entry.version)}</span>
          <span class="text-sm font-bold text-slate-300">${escapeHtml(entry.date)}</span>
        </div>
        <p class="text-base text-white">${escapeHtml(entry.notes)}</p>
      </li>`
    )
    .join('');

  const screenshots = Array.isArray(game.screenshots) ? game.screenshots.filter(Boolean) : [];
  const screenshotsSectionHtml = screenshots.length
    ? `
      <section class="surface-card rounded-2xl p-5 space-y-3">
        <h3 class="text-xl font-black text-white">🖼️ لقطات من داخل التعريب</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${screenshots
            .map(
              (src, idx) => `
              <a href="${escapeHtml(resolveAsset(src))}" target="_blank" rel="noopener noreferrer" class="block rounded-xl overflow-hidden border border-[#1e293b] bg-[#060911] aspect-video">
                <img src="${escapeHtml(resolveAsset(src))}" alt="${escapeHtml(game.title_en)} - لقطة ${idx + 1}" class="w-full h-full object-cover hover:scale-105 transition duration-300" loading="lazy" />
              </a>`
            )
            .join('')}
        </div>
      </section>`
    : '';

  const lockMessageText =
    game.lock_message || 'تم انهاء التعريب. السبب: اللعبة طويلة جداً + اللعبة لا يملكها المطور.';
  const hasDownload = !isLocked && Boolean(game.download_url && game.download_url.trim() !== '' && game.download_url !== '#');
  const integrityOk = !isLocked && wasmVerifyGameEntry(game.download_url, game.sha256);
  const shaBoxHtml = !isLocked && game.sha256
    ? `<p class="text-xs sm:text-sm font-bold ${integrityOk ? 'text-emerald-300' : 'text-red-300'} text-center">
        ${integrityOk ? '🛡️ ملف موثّق ومفحوص تلقائياً' : '⚠ تعذر التحقق من سلامة الرابط'}
      </p>`
    : '';

  const downloadCtaHtml = isLocked
    ? `<div class="rounded-2xl bg-[#141013] border border-[#be123c]/60 p-5 text-center space-y-2 shadow-lg">
         <div class="text-2xl">🔒</div>
         <p class="text-base sm:text-lg font-black text-[#fda4af] leading-relaxed">
           ${escapeHtml(lockMessageText)}
         </p>
       </div>`
    : hasDownload && integrityOk
      ? `<a
          href="${escapeHtml(game.download_url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-gold w-full py-3.5 px-5 flex-col gap-0.5 text-lg shadow-lg"
        >
          <span>⬇️ تحميل التعريب مباشر</span>
          <span class="text-sm font-bold text-[#060911]/85">الحجم: ${escapeHtml(game.file_size || 'غير محدد')}</span>
        </a>`
      : `<button
          type="button"
          disabled
          class="w-full py-3.5 px-5 rounded-xl text-base font-extrabold bg-[#060911] text-slate-300 border border-[#1e293b] cursor-not-allowed"
        >
          ${hasDownload ? '⚠ تم حجب الرابط لعدم اجتياز التحقق الأمني' : 'قريباً — بانتظار رفع الملف'}
        </button>`;

  const reportHref = `${BASE}reports.html?game=${encodeURIComponent(game.id)}`;
  const reportBtnHtml = isLocked
    ? ''
    : `<a href="${escapeHtml(reportHref)}" class="btn-sky w-full py-3 px-4 rounded-xl text-base">
         🛠️ الإبلاغ عن مشكلة في هذا التعريب
       </a>`;

  root.innerHTML = `
    <div class="space-y-5">
      <!-- Compact Hero Banner -->
      <section class="relative rounded-2xl overflow-hidden border border-[#1e293b] bg-[#0f1626] min-h-[210px] py-5 flex flex-col justify-between">
        ${
          contain
            ? `<img src="${escapeHtml(coverUrl)}" alt="" aria-hidden="true" class="absolute inset-0 w-full h-full object-cover opacity-15 blur-xl scale-110" />
               <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(game.title_en)}" class="relative z-0 mx-auto max-h-[140px] w-auto object-contain px-6" />`
            : `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(game.title_en)}" class="absolute inset-0 w-full h-full object-cover object-center opacity-50" />`
        }
        <div class="absolute inset-0 bg-gradient-to-t from-[#060911] via-[#060911]/70 to-[#060911]/35"></div>

        <div class="relative z-10 px-5 flex items-center justify-between gap-3">
          <a href="${escapeHtml(BASE)}" class="btn-ghost py-1.5 px-3.5 text-sm">← العودة للرئيسية</a>
          <span class="px-3.5 py-1 rounded-lg text-sm font-black ${statusBadgeCls}">
            ${heroStatusLabel}
          </span>
        </div>

        <div class="relative z-10 px-5 pt-4 space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[#060911]/90 text-white border border-[#1e293b]">
              ${game.type === 'برنامج' ? '💻 برنامج' : '🎮 لعبة'}
            </span>
            <span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[#060911]/90 text-[#38bdf8] border border-[#38bdf8]/40">
              ${escapeHtml(game.version)}
            </span>
            ${
              game.genre
                ? `<span class="px-3 py-0.5 rounded-lg text-sm font-bold bg-[#060911]/90 text-white border border-[#1e293b]">${escapeHtml(game.genre)}</span>`
                : ''
            }
            ${
              workDurationLabel
                ? `<span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[#fbbf24] text-[#060911]">⏱️ مدة العمل: ${escapeHtml(workDurationLabel)}</span>`
                : ''
            }
          </div>
          <h1 dir="ltr" class="text-2xl sm:text-4xl font-black text-white text-start">
            ${escapeHtml(game.title_en)}
          </h1>
        </div>
      </section>

      ${
        isLocked
          ? `<div class="max-w-2xl mx-auto space-y-5">
              <div class="surface-card rounded-2xl p-5 space-y-4 border-[#be123c]/40">
                <div class="flex flex-col gap-2.5">
                  ${downloadCtaHtml}
                  <a href="https://www.patreon.com/cw/wessam_alghamdy63" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-base font-extrabold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/50 transition">
                    <span>❤️ ادعمنا على Patreon (اختياري)</span>
                  </a>
                </div>

                <div class="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                  <div class="flex justify-between text-sm font-bold text-white gap-2">
                    <span class="text-slate-300">حالة المشروع</span>
                    <span class="font-black text-[#fda4af]">تم إنهاء التعريب</span>
                  </div>
                  <dl class="grid grid-cols-2 gap-2.5">
                    <div class="bg-[#060911] border border-[#1e293b] rounded-xl p-2.5">
                      <dt class="text-xs font-bold text-slate-300">المحرك</dt>
                      <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.engine || '-')}</dd>
                    </div>
                    <div class="bg-[#060911] border border-[#1e293b] rounded-xl p-2.5">
                      <dt class="text-xs font-bold text-slate-300">آخر تحديث</dt>
                      <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
                    </div>
                  </dl>
                </div>

                <p class="text-xs sm:text-sm text-slate-300 text-center">
                  بإشراف: <strong class="text-white">wessam alghamdy63</strong> • <code class="text-[#38bdf8]">${escapeHtml(game.release_tag)}</code>
                </p>
              </div>

              <section id="gameCommentsSlot"></section>
            </div>`
          : `<!-- Two-Column Layout -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <!-- Right Column: Description, Features, Steps, Changelog -->
              <div class="lg:col-span-8 space-y-5">
                <section class="surface-card rounded-2xl p-5 space-y-3">
                  <h2 class="text-xl font-black text-white">📖 وصف المشروع والتعريب</h2>
                  <p class="text-base text-white">${escapeHtml(game.description || '')}</p>
                  <div class="rounded-xl bg-[#060911] border border-[#38bdf8]/40 px-4 py-2.5 text-sm sm:text-base font-extrabold text-[#38bdf8]">
                    ✨ مُعرَّب باحترافية باستخدام الذكاء الاصطناعي مع التدقيق الشامل وضبط الخطوط
                  </div>
                </section>

                <section class="surface-card rounded-2xl p-5 space-y-3">
                  <h3 class="text-xl font-black text-white">⚡ مميزات التعريب</h3>
                  <ul class="space-y-2">${featuresHtml}</ul>
                </section>

                <section class="surface-card rounded-2xl p-5 space-y-3">
                  <h3 class="text-xl font-black text-white">🛠️ خطوات التثبيت</h3>
                  <ol class="space-y-2.5">${stepsHtml}</ol>
                </section>

                ${screenshotsSectionHtml}

                <section class="surface-card rounded-2xl p-5 space-y-3">
                  <h3 class="text-xl font-black text-white">📝 سجل التغييرات (Changelog)</h3>
                  <ul class="space-y-2.5">${changelogHtml}</ul>
                  ${
                    game.sha256
                      ? `<details class="pt-2 border-t border-[#1e293b]">
                          <summary class="text-xs font-bold text-slate-400 hover:text-slate-200 cursor-pointer select-none">
                            بيانات التحقق (SHA-256)
                          </summary>
                          <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#060911] border border-[#1e293b] p-2.5">
                            <code dir="ltr" class="text-xs font-bold text-slate-300 break-all select-all">${escapeHtml(game.sha256)}</code>
                            <button id="copyShaBtn" type="button" class="px-2.5 py-1 rounded bg-[#0f1626] hover:bg-[#1e293b] text-xs font-bold text-white border border-[#1e293b] cursor-pointer shrink-0">
                              📋 نسخ
                            </button>
                          </div>
                        </details>`
                      : ''
                  }
                </section>

                <section id="gameCommentsSlot"></section>
              </div>

              <!-- Left Sticky Sidebar: Grouped Actions, Tech Info, Updates Alert -->
              <aside class="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
                <div class="surface-card rounded-2xl p-5 space-y-4 border-[#38bdf8]/40">
                  <!-- 1. Grouped Action Buttons -->
                  <div class="flex flex-col gap-2.5">
                    ${downloadCtaHtml}
                    ${shaBoxHtml}
                    ${reportBtnHtml}
                    <a href="https://www.patreon.com/cw/wessam_alghamdy63" target="_blank" rel="noopener noreferrer" class="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-base font-extrabold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/50 transition">
                      <span>❤️ ادعمنا على Patreon (اختياري)</span>
                    </a>
                  </div>

                  <!-- 2. Progress & Technical Info -->
                  <div class="space-y-3 pt-2 border-t border-[#1e293b]">
                    <div>
                      <div class="flex justify-between text-sm font-bold text-white mb-1.5 gap-2">
                        <span class="truncate text-slate-200">${escapeHtml(game.stage_note || game.status)}</span>
                        <strong class="text-[var(--accent-primary)] font-black shrink-0">${Number(game.progress)}%</strong>
                      </div>
                      <div class="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                        <div class="h-full rounded-full theme-progress-fill" style="width: ${Number(game.progress)}%"></div>
                      </div>
                    </div>

                    <dl class="grid grid-cols-2 gap-2.5">
                      <div class="bg-[#060911] border border-[#1e293b] rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">رقم الإصدار</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.version)}</dd>
                      </div>
                      <div class="bg-[#060911] border border-[#1e293b] rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">حجم الملف</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.file_size || 'غير محدد')}</dd>
                      </div>
                      <div class="bg-[#060911] border border-[#1e293b] rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">المحرك</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.engine || '-')}</dd>
                      </div>
                      <div class="bg-[#060911] border border-[#1e293b] rounded-xl p-2.5">
                        <dt class="text-xs font-bold text-slate-300">آخر تحديث</dt>
                        <dd class="text-sm font-extrabold text-white mt-0.5">${escapeHtml(game.updated_at || '-')}</dd>
                      </div>
                      ${
                        workDurationLabel
                          ? `<div class="col-span-2 bg-[#fbbf24]/15 border border-[#fbbf24]/50 rounded-xl p-2.5 flex items-center justify-between">
                              <dt class="text-sm font-extrabold text-[#fbbf24]">⏱️ مدة العمل</dt>
                              <dd class="text-base font-black text-[#fbbf24]">${escapeHtml(workDurationLabel)}</dd>
                            </div>`
                          : ''
                      }
                    </dl>
                  </div>

                  <!-- 3. Continuous Updates & Official Site Notice -->
                  <div class="rounded-xl bg-[#060911] border border-[#38bdf8]/50 p-3.5 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <h4 class="text-sm font-black text-[#38bdf8]">🔄 تحديثات مستمرة ودعم فني</h4>
                      <button id="copyGameLinkBtn" type="button" class="px-2.5 py-1 rounded-lg bg-[#0f1626] hover:bg-[#1e293b] text-xs font-bold text-white border border-[#1e293b] cursor-pointer shrink-0">
                        📋 نسخ الرابط
                      </button>
                    </div>
                    <p class="text-sm text-white">
                      احرص دائماً على التحميل من موقعنا الرسمي (<span dir="ltr" class="text-[#fbbf24] font-extrabold">marco-3443.github.io/arabic-game-localizations</span>) للحصول على أحدث الإصلاحات وأفضل جودة.
                    </p>
                  </div>

                  <p class="text-xs sm:text-sm text-slate-300 text-center">
                    بإشراف: <strong class="text-white">wessam alghamdy63</strong> • <code class="text-[#38bdf8]">${escapeHtml(game.release_tag)}</code>
                  </p>
                </div>
              </aside>
            </div>`
      }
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

  const copyShaBtn = document.getElementById('copyShaBtn');
  if (copyShaBtn && game.sha256) {
    copyShaBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(game.sha256);
        copyShaBtn.textContent = '✓ تم النسخ!';
        setTimeout(() => {
          copyShaBtn.textContent = '📋 نسخ';
        }, 2000);
      } catch {
        // Ignore clipboard errors
      }
    });
  }

  const commentsSlot = document.getElementById('gameCommentsSlot');
  if (commentsSlot) {
    if (isLocked) {
      commentsSlot.innerHTML = `
        <div class="surface-card rounded-2xl p-6 text-center space-y-2 border-[var(--border-subtle)]">
          <div class="text-2xl">🔒</div>
          <h3 class="text-lg font-black text-white">التعليقات والتقييم مغلقة</h3>
          <p class="text-sm sm:text-base font-bold text-slate-300">
            التعليقات والتقييم مغلقة لهذه اللعبة.
          </p>
        </div>
      `;
    } else {
      void mountGameComments({ container: commentsSlot, gameId: game.id });
    }
  }
}

function renderUpcomingGamePage(u) {
  document.title = `${u.title} — قريباً للتعريب — تعريب | wessam alghamdy63`;
  root.innerHTML = `
    <div class="space-y-5">
      <section class="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] min-h-[220px] py-5 flex flex-col justify-between">
        <img src="${escapeHtml(u.cover_url)}" alt="${escapeHtml(u.title)}" class="absolute inset-0 w-full h-full object-cover object-center opacity-50" />
        <div class="absolute inset-0 bg-gradient-to-t from-[var(--bg-main)] via-[var(--bg-main)]/75 to-[var(--bg-main)]/35"></div>

        <div class="relative z-10 px-5 flex items-center justify-between gap-3">
          <a href="${escapeHtml(BASE)}" class="btn-ghost py-1.5 px-3.5 text-sm">← العودة للرئيسية</a>
          <span class="px-3.5 py-1 rounded-lg text-sm font-black bg-[var(--bg-main)]/95 text-[var(--accent-primary)] border border-[var(--border-accent)]">
            ⏳ ${escapeHtml(u.status_badge || 'قريباً للتعريب')}
          </span>
        </div>

        <div class="relative z-10 px-5 pt-4 space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[var(--bg-main)]/90 text-white border border-[var(--border-subtle)]">
              🎮 لعبة
            </span>
            <span dir="ltr" class="px-3 py-0.5 rounded-lg text-sm font-extrabold bg-[var(--bg-main)]/90 text-[var(--accent-secondary)] border border-[var(--border-subtle)]">
              Steam #${escapeHtml(u.steam_app_id)}
            </span>
          </div>
          <h1 dir="ltr" class="text-2xl sm:text-4xl font-black text-white text-start">
            ${escapeHtml(u.title)}
          </h1>
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-8 space-y-5">
          <section class="surface-card rounded-2xl p-5 space-y-3">
            <h2 class="text-xl font-black text-white">⏳ حالة المشروع وملاحظة المطور</h2>
            <p class="text-base text-slate-200 leading-relaxed">
              ${escapeHtml(u.developer_note || 'هذه اللعبة مدرجة ضمن قائمة التعريبات القادمة على منصة تعريب. ترقّبوا صدور أول نسخة قريباً.')}
            </p>
            <div class="pt-1">
              <a href="${escapeHtml(u.steam_url)}" target="_blank" rel="noopener noreferrer" class="btn-sky text-sm">
                🔗 عرض صفحة اللعبة الرسمية في Steam
              </a>
            </div>
          </section>

          <section class="surface-card rounded-2xl p-6 text-center space-y-2 border-[var(--border-subtle)]">
            <div class="text-3xl">🔒</div>
            <h3 class="text-lg font-black text-white">التقييم والتعليقات مغلقة</h3>
            <p class="text-sm sm:text-base font-bold text-slate-300">
              التقييم والتعليقات مغلقة حتى صدور أول نسخة للتعريب.
            </p>
          </section>
        </div>

        <aside class="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div class="surface-card rounded-2xl p-5 space-y-4 border-[var(--border-accent)]">
            <button
              type="button"
              disabled
              class="w-full py-3.5 px-5 rounded-xl text-base font-extrabold bg-[var(--bg-elevated)] text-slate-300 border border-[var(--border-subtle)] cursor-not-allowed"
            >
              🔒 التعريب قيد التجهيز — التحميل مغلق حالياً
            </button>
            <p class="text-xs sm:text-sm font-bold text-slate-300 text-center">
              التحميل والتعليقات وفتح البلاغات غير متاحة قبل صدور الإصدار الأول.
            </p>
          </div>
        </aside>
      </div>
    </div>
  `;
}

async function init() {
  void initNavbarAuth();
  initFooter();
  await initSecurityWasm();
  const params = new URLSearchParams(window.location.search);
  const upcomingId = params.get('upcoming');
  if (upcomingId) {
    try {
      const { data, error } = await supabase
        .from('upcoming_games')
        .select('*')
        .eq('steam_app_id', upcomingId.trim())
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        renderNotFound(`لا توجد لعبة قادمة مسجلة بالمعرّف "${upcomingId}".`);
        return;
      }
      renderUpcomingGamePage(data);
    } catch (err) {
      renderNotFound(`تعذر تحميل بيانات اللعبة القادمة: ${err.message}`);
    }
    return;
  }

  const id = params.get('id');
  if (!id) {
    renderNotFound('لم يتم تحديد معرّف اللعبة في الرابط (?id=...).');
    return;
  }

  try {
    const res = await fetch(`${BASE}data/games.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rawText = await res.text();
    const data = await verifyGamesJsonOrBlock(rawText);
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
