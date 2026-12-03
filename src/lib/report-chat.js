import { supabase } from './supabase.js';
import { escapeHtml } from './layout.js';
import {
  shieldSanitizeFilename,
  shieldSanitizeText,
} from '../security/shield.js';

export async function fetchMessagesGrouped(reportIds) {
  const map = new Map();
  if (!Array.isArray(reportIds) || reportIds.length === 0) return map;

  const { data, error } = await supabase
    .from('report_messages')
    .select('*')
    .in('report_id', reportIds)
    .order('created_at', { ascending: true });

  if (error || !data) return map;
  for (const m of data) {
    if (!map.has(m.report_id)) map.set(m.report_id, []);
    map.get(m.report_id).push(m);
  }
  return map;
}

export function subscribeReportMessages(onChange) {
  return supabase
    .channel('report-messages-live')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'report_messages' },
      () => {
        if (typeof onChange === 'function') onChange();
      }
    )
    .subscribe();
}

export function mountTicketChat({
  container,
  report,
  initialMessages = [],
  currentUser,
  isAdmin = false,
  onOpenLightbox,
  onMessageSent,
}) {
  if (!container || !report) return;

  let queuedFiles = [];

  const renderMessages = (msgs) => {
    const legacyReply =
      report.admin_reply && msgs.length === 0
        ? [
            {
              sender_email: 'المطور',
              is_admin: true,
              message: report.admin_reply,
              image_urls: [],
              created_at: report.updated_at || report.created_at,
            },
          ]
        : [];
    const list = [...legacyReply, ...msgs];

    if (list.length === 0) {
      return '<div class="text-sm font-bold text-slate-300">لا توجد رسائل متابعة بعد.</div>';
    }

    return list
      .map((m) => {
        const imgs = Array.isArray(m.image_urls) ? m.image_urls : [];
        const imgsHtml = imgs.length
          ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1.5">
              ${imgs
                .map(
                  (u) =>
                    `<img src="${escapeHtml(u)}" data-chat-lightbox="${escapeHtml(u)}" class="rounded-lg border border-[var(--border-subtle)] aspect-video object-cover cursor-pointer hover:opacity-90" />`
                )
                .join('')}
            </div>`
          : '';

        return `
          <div class="rounded-xl p-3 space-y-1 border ${
            m.is_admin
              ? 'bg-[var(--bg-card)] border-[var(--border-accent)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
          }">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-black ${m.is_admin ? 'text-[var(--accent-primary)]' : 'text-[var(--accent-secondary)]'}">
                ${m.is_admin ? '👑 المطور (wessam alghamdy63)' : escapeHtml(m.sender_email || 'المستخدم')}
              </span>
              <span class="text-slate-400 font-semibold">${new Date(m.created_at).toLocaleString('ar-SA')}</span>
            </div>
            ${m.message ? `<p class="text-sm text-white whitespace-pre-wrap">${escapeHtml(m.message)}</p>` : ''}
            ${imgsHtml}
          </div>
        `;
      })
      .join('');
  };

  const isClosed = report.status === 'مغلق';

  container.innerHTML = `
    <div class="rounded-xl bg-[var(--bg-main)] border border-[var(--border-subtle)] p-4 space-y-3">
      <div class="text-sm font-black text-white">💬 محادثة التذكرة</div>
      <div data-chat-list class="space-y-2 max-h-80 overflow-y-auto pr-1">
        ${renderMessages(initialMessages)}
      </div>
      ${
        isClosed
          ? '<div class="text-xs font-extrabold text-slate-400">تم إغلاق هذه التذكرة.</div>'
          : `<form data-chat-form class="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div class="flex gap-2">
                <input
                  type="text"
                  data-chat-input
                  placeholder="اكتب رسالتك أو الصق صورة (Ctrl+V)..."
                  class="ui-input py-2 text-sm flex-1 min-w-0"
                />
                <label class="btn-ghost py-2 px-3 text-xs cursor-pointer shrink-0" title="إرفاق صور">
                  📎
                  <input type="file" accept="image/*" multiple data-chat-file class="hidden" />
                </label>
                <button type="submit" data-chat-submit class="btn-gold py-2 px-4 text-xs sm:text-sm shrink-0">
                  إرسال
                </button>
              </div>
              <div data-chat-previews class="hidden flex flex-wrap gap-2"></div>
            </form>`
      }
    </div>
  `;

  const chatList = container.querySelector('[data-chat-list]');
  chatList?.addEventListener('click', (e) => {
    const img = e.target.closest('img[data-chat-lightbox]');
    if (img && typeof onOpenLightbox === 'function') {
      onOpenLightbox(img.getAttribute('data-chat-lightbox'));
    }
  });

  if (isClosed) return;

  const form = container.querySelector('[data-chat-form]');
  const input = container.querySelector('[data-chat-input]');
  const fileInput = container.querySelector('[data-chat-file]');
  const previews = container.querySelector('[data-chat-previews]');
  const submitBtn = container.querySelector('[data-chat-submit]');

  const renderPreviews = () => {
    if (!previews) return;
    if (queuedFiles.length === 0) {
      previews.classList.add('hidden');
      previews.innerHTML = '';
      return;
    }
    previews.classList.remove('hidden');
    previews.innerHTML = queuedFiles
      .map(
        (f, i) => `
          <div class="relative w-16 h-12 rounded-lg overflow-hidden border border-[var(--border-subtle)]">
            <img src="${URL.createObjectURL(f)}" class="w-full h-full object-cover" />
            <button type="button" data-rm-chat-file="${i}" class="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white text-[10px] font-black">✕</button>
          </div>
        `
      )
      .join('');

    previews.querySelectorAll('button[data-rm-chat-file]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.getAttribute('data-rm-chat-file'));
        queuedFiles.splice(idx, 1);
        renderPreviews();
      });
    });
  };

  fileInput?.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    queuedFiles.push(...files.slice(0, 4 - queuedFiles.length));
    fileInput.value = '';
    renderPreviews();
  });

  input?.addEventListener('paste', (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f && queuedFiles.length < 4) {
          queuedFiles.push(f);
          renderPreviews();
        }
      }
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawMsg = input?.value?.trim() || '';
    if (!rawMsg && queuedFiles.length === 0) return;
    if (!currentUser) return;

    submitBtn.disabled = true;
    submitBtn.textContent = '...';

    try {
      const uploadedUrls = [];
      for (let i = 0; i < queuedFiles.length; i++) {
        const file = queuedFiles[i];
        const safeName = shieldSanitizeFilename(file.name || 'chat.png');
        const ext = safeName.includes('.') ? safeName.split('.').pop() : 'png';
        const path = `${currentUser.id}/chat-${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('report-images')
          .upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('report-images').getPublicUrl(path);
        uploadedUrls.push(pub.publicUrl);
      }

      const cleanMsg = shieldSanitizeText(rawMsg);
      const { error: insErr } = await supabase.from('report_messages').insert({
        report_id: report.id,
        sender_id: currentUser.id,
        sender_email: currentUser.email,
        is_admin: isAdmin,
        message: cleanMsg,
        image_urls: uploadedUrls,
      });
      if (insErr) throw insErr;

      input.value = '';
      queuedFiles = [];
      renderPreviews();
      if (typeof onMessageSent === 'function') await onMessageSent();
    } catch (err) {
      alert(`تعذر إرسال الرسالة: ${err.message}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'إرسال';
    }
  });
}
