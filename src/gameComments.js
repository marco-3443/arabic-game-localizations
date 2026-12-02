import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml } from './authNav.js';
import { wasmCheckRateLimit, wasmSanitizeText } from './securityWasm.js';

const BASE = import.meta.env.BASE_URL;

const RATING_LABELS = {
  1: '1/5 - ضعيف',
  2: '2/5 - مقبول',
  3: '3/5 - جيد',
  4: '4/5 - ممتاز',
  5: '5/5 - أسطوري',
};

function renderStaticCircles(score, sizeCls = 'w-4 h-4') {
  const filledCount = Math.round(Number(score) || 0);
  let html = '<div class="inline-flex items-center gap-1.5" dir="ltr">';
  for (let i = 1; i <= 5; i++) {
    const filled = i <= filledCount;
    html += `<span class="${sizeCls} rounded-full inline-block transition ${
      filled
        ? 'bg-[var(--accent-primary)] border-2 border-[var(--accent-primary)] shadow-[0_0_8px_var(--glow-shadow)]'
        : 'border-2 border-slate-600 bg-slate-900/60'
    }"></span>`;
  }
  html += '</div>';
  return html;
}

export async function mountGameComments({ container, gameId }) {
  if (!container) return;

  const { data: userData } = await supabase.auth.getUser();
  const currentUser = userData?.user ?? null;
  const isAdmin = isAdminUser(currentUser);

  let selectedRating = 5;
  let hoverRating = 0;

  async function loadAndRender() {
    const { data: comments, error: cErr } = await supabase
      .from('game_comments')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });

    if (cErr) {
      container.innerHTML = `<div class="surface-card rounded-2xl p-5 text-red-200 font-bold">تعذر تحميل التعليقات: ${escapeHtml(cErr.message)}</div>`;
      return;
    }

    const list = comments || [];
    const commentIds = list.map((c) => c.id);
    const repliesMap = new Map();

    if (commentIds.length > 0) {
      const { data: replies } = await supabase
        .from('game_comment_replies')
        .select('*')
        .in('comment_id', commentIds)
        .order('created_at', { ascending: true });

      for (const r of replies || []) {
        const arr = repliesMap.get(r.comment_id) || [];
        arr.push(r);
        repliesMap.set(r.comment_id, arr);
      }
    }

    const totalCount = list.length;
    const avgScore =
      totalCount > 0
        ? (list.reduce((sum, c) => sum + Number(c.rating || 0), 0) / totalCount).toFixed(1)
        : '0.0';

    const myExistingComment = currentUser
      ? list.find((c) => c.user_id === currentUser.id)
      : null;

    if (myExistingComment) {
      selectedRating = Number(myExistingComment.rating) || 5;
    }

    const loginRedirect = `game.html?id=${encodeURIComponent(gameId)}`;
    const authHref = `${BASE}auth.html?redirect=${encodeURIComponent(loginRedirect)}`;

    const formHtml = !currentUser
      ? `<div class="rounded-xl bg-[#060911] border border-[#1e293b] p-4 flex flex-wrap items-center justify-between gap-3">
          <p class="text-base font-bold text-slate-200">سجّل دخولك لتتمكن من تقييم التعريب بـ 5 دوائر وإضافة تعليقك.</p>
          <a href="${escapeHtml(authHref)}" class="btn-gold text-sm sm:text-base">
            تسجيل الدخول لإضافة تقييمك وتعليقك
          </a>
        </div>`
      : `<form id="gameCommentForm" class="rounded-xl bg-[#060911] border border-[#1e293b] p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <span class="text-sm sm:text-base font-extrabold text-white">
              ${myExistingComment ? 'تعديل تقييمك وتعليقك:' : 'تقييمك للتعريب:'}
            </span>
            <div class="flex items-center gap-3">
              <div id="circleRatingPicker" class="inline-flex items-center gap-2" dir="ltr" role="radiogroup" aria-label="التقييم من 1 إلى 5 دوائر">
                ${[1, 2, 3, 4, 5]
                  .map(
                    (n) => `
                    <button
                      type="button"
                      data-circle="${n}"
                      aria-label="${RATING_LABELS[n]}"
                      class="w-7 h-7 rounded-full border-2 transition cursor-pointer"
                    ></button>`
                  )
                  .join('')}
              </div>
              <span id="circleRatingLabel" class="text-sm sm:text-base font-black text-[#fbbf24] min-w-[115px]">
                ${RATING_LABELS[selectedRating]}
              </span>
            </div>
          </div>

          <textarea
            id="gameCommentText"
            rows="3"
            required
            placeholder="اكتب رأيك الصادق حول جودة التعريب والخطوط والحوارات..."
            class="ui-input"
          >${myExistingComment ? escapeHtml(myExistingComment.comment_text) : ''}</textarea>

          <div id="commentFormFeedback" class="hidden text-sm font-bold rounded-xl p-3 border"></div>

          <div class="flex flex-wrap items-center justify-between gap-2">
            <button id="submitCommentBtn" type="submit" class="btn-gold py-2 px-5 text-sm sm:text-base">
              ${myExistingComment ? 'حفظ التعديل' : 'نشر التقييم والتعليق'}
            </button>
          </div>
        </form>`;

    const commentsHtml =
      list.length === 0
        ? `<div class="rounded-xl bg-[#060911] border border-[#1e293b] p-5 text-center text-base font-bold text-slate-300">
            لا توجد تعليقات حتى الآن — كن أول من يقيّم هذا التعريب!
          </div>`
        : list
            .map((c) => {
              const canDeleteComment =
                currentUser && (currentUser.id === c.user_id || isAdmin);
              const canReply =
                currentUser && (isAdmin || currentUser.id === c.user_id);
              const replies = repliesMap.get(c.id) || [];
              const displayName =
                c.user_name ||
                (c.user_email ? c.user_email.split('@')[0] : 'لاعب');

              const repliesHtml = replies.length
                ? `<div class="mt-3 pt-3 border-t border-[#1e293b] space-y-2.5 pr-4 border-r-2 border-r-[#fbbf24]/50">
                    ${replies
                      .map((r) => {
                        const canDeleteReply =
                          currentUser && (currentUser.id === r.sender_id || isAdmin);
                        return `
                        <div class="rounded-xl bg-[#0f1626] border border-[#1e293b] p-3 space-y-1">
                          <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                              ${
                                r.is_admin
                                  ? `<span class="px-2.5 py-0.5 rounded-lg text-xs font-black bg-[#fbbf24] text-[#060911]">👑 مطور التعريب</span>
                                     <span class="text-sm font-extrabold text-[#fbbf24]">wessam alghamdy63</span>`
                                  : `<span class="text-sm font-extrabold text-[#38bdf8]">${escapeHtml(r.sender_email ? r.sender_email.split('@')[0] : 'صاحب التعليق')}</span>`
                              }
                              <span class="text-xs text-slate-400 font-semibold">${new Date(r.created_at).toLocaleString('ar-SA')}</span>
                            </div>
                            ${
                              canDeleteReply
                                ? `<button type="button" data-del-reply="${escapeHtml(r.id)}" class="text-xs font-bold text-red-300 hover:text-red-200 cursor-pointer">حذف</button>`
                                : ''
                            }
                          </div>
                          <p class="text-sm sm:text-base text-white whitespace-pre-wrap">${escapeHtml(r.reply_text)}</p>
                        </div>`;
                      })
                      .join('')}
                  </div>`
                : '';

              const replyFormHtml = canReply
                ? `<form data-reply-form="${escapeHtml(c.id)}" class="mt-3 pt-3 border-t border-[#1e293b] flex items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="${isAdmin ? 'اكتب رد المطور على هذا التعليق...' : 'اكتب ردك للمطور...'}"
                      class="ui-input flex-1 min-w-0 py-2 text-sm"
                    />
                    <button type="submit" class="btn-sky py-2 px-4 text-sm shrink-0">
                      إرسال الرد
                    </button>
                  </form>`
                : '';

              return `
              <article class="rounded-xl bg-[#060911] border border-[#1e293b] p-4 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2.5">
                    <span class="text-base font-black text-white">${escapeHtml(displayName)}</span>
                    ${renderStaticCircles(c.rating, 'w-3.5 h-3.5')}
                    <span class="text-xs sm:text-sm font-extrabold text-[#fbbf24]">${RATING_LABELS[c.rating] || `${c.rating}/5`}</span>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-xs text-slate-300 font-semibold">${new Date(c.created_at).toLocaleDateString('ar-SA')}</span>
                    ${
                      canDeleteComment
                        ? `<button type="button" data-del-comment="${escapeHtml(c.id)}" class="px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-400/40 text-xs font-extrabold text-red-200 hover:bg-red-500/25 cursor-pointer">
                            حذف
                          </button>`
                        : ''
                    }
                  </div>
                </div>
                <p class="text-base text-white whitespace-pre-wrap">${escapeHtml(c.comment_text)}</p>
                ${repliesHtml}
                ${replyFormHtml}
              </article>`;
            })
            .join('');

    container.innerHTML = `
      <div class="surface-card rounded-2xl p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e293b] pb-3">
          <h3 class="text-xl font-black text-white">💬 آراء اللاعبين وتقييم التعريب</h3>
          <div class="flex items-center gap-2.5 bg-[#060911] border border-[#1e293b] rounded-xl px-3.5 py-2">
            ${renderStaticCircles(avgScore, 'w-4 h-4')}
            <strong class="text-base font-black text-[#fbbf24]" dir="ltr">${avgScore} / 5</strong>
            <span class="text-xs sm:text-sm text-slate-300 font-bold">(${totalCount} تقييم)</span>
          </div>
        </div>

        ${formHtml}

        <div class="space-y-3">
          ${commentsHtml}
        </div>
      </div>
    `;

    // Bind 5-circle rating picker
    const picker = document.getElementById('circleRatingPicker');
    const labelEl = document.getElementById('circleRatingLabel');
    const paintPicker = (activeVal) => {
      if (!picker) return;
      picker.querySelectorAll('button[data-circle]').forEach((btn) => {
        const val = Number(btn.getAttribute('data-circle'));
        if (val <= activeVal) {
          btn.className =
            'w-7 h-7 rounded-full border-2 border-[#fbbf24] bg-[#fbbf24] shadow-[0_0_10px_rgba(251,191,36,0.5)] transition cursor-pointer';
        } else {
          btn.className =
            'w-7 h-7 rounded-full border-2 border-slate-600 bg-slate-900/60 transition cursor-pointer';
        }
      });
      if (labelEl) {
        labelEl.textContent = RATING_LABELS[activeVal] || '';
      }
    };

    if (picker) {
      paintPicker(selectedRating);
      picker.querySelectorAll('button[data-circle]').forEach((btn) => {
        const val = Number(btn.getAttribute('data-circle'));
        btn.addEventListener('mouseenter', () => {
          hoverRating = val;
          paintPicker(hoverRating);
        });
        btn.addEventListener('mouseleave', () => {
          hoverRating = 0;
          paintPicker(selectedRating);
        });
        btn.addEventListener('click', () => {
          selectedRating = val;
          paintPicker(selectedRating);
        });
      });
    }

    // Bind comment submit
    const form = document.getElementById('gameCommentForm');
    if (form && currentUser) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const textEl = document.getElementById('gameCommentText');
        const btnEl = document.getElementById('submitCommentBtn');
        const fbEl = document.getElementById('commentFormFeedback');
        const rawText = textEl.value.trim();
        if (!rawText) return;

        const remaining = wasmCheckRateLimit(30000);
        if (remaining > 0) {
          fbEl.textContent = `يرجى الانتظار ${Math.ceil(remaining / 1000)} ثانية قبل الإرسال مجدداً.`;
          fbEl.className = 'text-sm font-bold rounded-xl p-3 border bg-red-500/15 border-red-400/50 text-red-200';
          fbEl.classList.remove('hidden');
          return;
        }

        btnEl.disabled = true;
        const cleanText = wasmSanitizeText(rawText);
        const userName = currentUser.email ? currentUser.email.split('@')[0] : 'لاعب';

        try {
          const { error } = await supabase.from('game_comments').upsert(
            {
              game_id: gameId,
              user_id: currentUser.id,
              user_email: currentUser.email,
              user_name: userName,
              rating: selectedRating,
              comment_text: cleanText,
            },
            { onConflict: 'game_id,user_id' }
          );
          if (error) throw error;
          await loadAndRender();
        } catch (err) {
          fbEl.textContent = `تعذر حفظ التقييم: ${err.message}`;
          fbEl.className = 'text-sm font-bold rounded-xl p-3 border bg-red-500/15 border-red-400/50 text-red-200';
          fbEl.classList.remove('hidden');
          btnEl.disabled = false;
        }
      });
    }

    // Bind delete comment
    container.querySelectorAll('[data-del-comment]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('هل تريد حذف هذا التعليق؟')) return;
        const id = btn.getAttribute('data-del-comment');
        const { error } = await supabase.from('game_comments').delete().eq('id', id);
        if (error) alert(`تعذر الحذف: ${error.message}`);
        else await loadAndRender();
      });
    });

    // Bind reply forms
    container.querySelectorAll('form[data-reply-form]').forEach((replyForm) => {
      replyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) return;
        const commentId = replyForm.getAttribute('data-reply-form');
        const input = replyForm.querySelector('input');
        const submitBtn = replyForm.querySelector('button[type="submit"]');
        const rawReply = input.value.trim();
        if (!rawReply) return;

        const remaining = wasmCheckRateLimit(10000);
        if (remaining > 0) {
          alert(`يرجى الانتظار ${Math.ceil(remaining / 1000)} ثانية قبل إرسال رد آخر.`);
          return;
        }

        submitBtn.disabled = true;
        const cleanReply = wasmSanitizeText(rawReply);
        try {
          const { error } = await supabase.from('game_comment_replies').insert({
            comment_id: commentId,
            sender_id: currentUser.id,
            sender_email: currentUser.email,
            is_admin: isAdmin,
            reply_text: cleanReply,
          });
          if (error) throw error;
          await loadAndRender();
        } catch (err) {
          alert(`تعذر إرسال الرد: ${err.message}`);
          submitBtn.disabled = false;
        }
      });
    });

    // Bind delete reply
    container.querySelectorAll('[data-del-reply]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('هل تريد حذف هذا الرد؟')) return;
        const id = btn.getAttribute('data-del-reply');
        const { error } = await supabase.from('game_comment_replies').delete().eq('id', id);
        if (error) alert(`تعذر الحذف: ${error.message}`);
        else await loadAndRender();
      });
    });
  }

  await loadAndRender();
}
