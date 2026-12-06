import { supabase } from '../core/supabase.js';
import { getSiteLang, t } from '../lib/i18n.js';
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

  const isEn = getSiteLang() === 'en';
  let queuedFiles = [];

  const renderMessages = (msgs) => {
    const legacyReply =
      report.admin_reply && msgs.length === 0
        ? [
            {
              sender_email: isEn ? 'Developer' : 'المطور',
              is_admin: true,
              message: report.admin_reply,
              image_urls: [],
              created_at: report.updated_at || report.created_at,
            },
          ]
        : [];
    const list = [...legacyReply, ...msgs];
    if (list.length === 0) {
      return `<div class="text-xs font-bold text-zinc-400 text-center py-3">${escapeHtml(
        isEn ? 'No messages yet — send the first reply below.' : 'لا توجد رسائل بعد — أرسل أول رد أدناه.'
      )}</div>`;
    }
    return list
      .map((m) => {
        const isDev = Boolean(m.is_admin);
        const imgs = Array.isArray(m.image_urls) ? m.image_urls : [];
        const imgsHtml = imgs.length
          ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
              ${imgs
                .map(
                  (u) =>
                    `<img src="${escapeHtml(u)}" data-chat-img="${escapeHtml(u)}" class="rounded-lg border border-white/10 aspect-video object-cover cursor-pointer" />`
                )
                .join('')}
            </div>`
          : '';
        return `
          <div class="rounded-lg p-3 space-y-1.5 border ${
            isDev
              ? 'bg-[var(--bg-card)] border-[var(--border-accent)]'
              : 'bg-[var(--bg-elevated)] border-white/[0.08]'
          }">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-black ${isDev ? 'text-[var(--accent-primary)]' : 'text-zinc-200'}">
                ${isDev ? `👑 ${escapeHtml(isEn ? 'Developer' : 'المطور')}` : `👤 ${escapeHtml(m.sender_email || (isEn ? 'User' : 'المستخدم'))}`}
              </span>
              <span class="text-zinc-500">${new Date(m.created_at).toLocaleString(isEn ? 'en-US' : 'ar-SA')}</span>
            </div>
            ${m.message ? `<p class="text-sm text-zinc-100 whitespace-pre-wrap">${escapeHtml(m.message)}</p>` : ''}
            ${imgsHtml}
          </div>
        `;
      })
      .join('');
  };

  container.innerHTML = `
    <div class="rounded-xl bg-[#09090b] border border-white/[0.08] p-3.5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-black text-[var(--accent-secondary)]">💬 ${escapeHtml(
          isEn ? 'Ticket Conversation' : 'محادثة التذكرة المباشرة'
        )}</span>
        <span class="text-[11px] font-bold text-zinc-500">${escapeHtml(t('tickets_paste_hint'))}</span>
      </div>

      <div data-chat-messages class="space-y-2 max-h-[340px] overflow-y-auto pe-1">
        ${renderMessages(initialMessages)}
      </div>

      ${
        report.status === 'مغلق' && !isAdmin
          ? `<div class="text-xs font-extrabold text-zinc-300 text-center py-2">${escapeHtml(t('tickets_closed_notice'))}</div>`
          : `<form data-chat-form class="space-y-2 pt-2 border-t border-white/[0.08]">
               <div data-chat-previews class="hidden grid grid-cols-3 sm:grid-cols-6 gap-2"></div>
               <div class="flex flex-wrap gap-2 items-end">
                 <textarea
                   data-chat-input
                   rows="2"
                   placeholder="${escapeHtml(isEn ? 'Write a reply or paste screenshots (Ctrl+V)...' : 'اكتب ردك هنا أو الصق صورة بالضغط على Ctrl+V...')}"
                   class="ui-input text-xs sm:text-sm flex-1 min-w-[200px] resize-y"
                 ></textarea>
                 <div class="flex items-center gap-2">
                   <label class="btn-ghost py-2 px-3 text-xs cursor-pointer" title="${escapeHtml(isEn ? 'Attach images' : 'إرفاق صور')}">
                     📷
                     <input data-chat-files type="file" accept="image/*" multiple class="hidden" />
                   </label>
                   <button data-chat-submit type="submit" class="btn-primary py-2 px-4 text-xs sm:text-sm">
                     ${escapeHtml(isEn ? 'Send' : 'إرسال')}
                   </button>
                 </div>
               </div>
             </form>`
      }
    </div>
  `;

  const msgsBox = container.querySelector('[data-chat-messages]');
  msgsBox.scrollTop = msgsBox.scrollHeight;

  msgsBox.querySelectorAll('img[data-chat-img]').forEach((img) => {
    img.addEventListener('click', () => {
      if (typeof onOpenLightbox === 'function') onOpenLightbox(img.getAttribute('data-chat-img'));
    });
  });

  const form = container.querySelector('[data-chat-form]');
  if (!form) return;

  const input = form.querySelector('[data-chat-input]');
  const fileInput = form.querySelector('[data-chat-files]');
  const previewsBox = form.querySelector('[data-chat-previews]');
  const submitBtn = form.querySelector('[data-chat-submit]');

  const renderPreviews = () => {
    if (queuedFiles.length === 0) {
      previewsBox.classList.add('hidden');
      previewsBox.innerHTML = '';
      return;
    }
    previewsBox.classList.remove('hidden');
    previewsBox.innerHTML = queuedFiles
      .map((f, idx) => {
        const url = URL.createObjectURL(f);
        return `
          <div class="relative rounded-lg overflow-hidden border border-white/10 aspect-video bg-[#111114]">
            <img src="${url}" class="w-full h-full object-cover" />
            <button type="button" data-rm-file="${idx}" class="absolute top-1 left-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-black cursor-pointer">✕</button>
          </div>
        `;
      })
      .join('');
    previewsBox.querySelectorAll('button[data-rm-file]').forEach((b) => {
      b.addEventListener('click', () => {
        queuedFiles.splice(Number(b.getAttribute('data-rm-file')), 1);
        renderPreviews();
      });
    });
  };

  const pushFiles = (files) => {
    for (const f of files) {
      if (queuedFiles.length < 4 && f.type.startsWith('image/')) queuedFiles.push(f);
    }
    renderPreviews();
  };

  fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    pushFiles(files);
    fileInput.value = '';
  });

  input.addEventListener('paste', (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgs = items.filter((it) => it.type.startsWith('image/')).map((it) => it.getAsFile()).filter(Boolean);
    if (imgs.length > 0) {
      e.preventDefault();
      pushFiles(imgs);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawMsg = input.value.trim();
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
      alert(`${isEn ? 'Failed to send message:' : 'تعذر إرسال الرسالة:'} ${err.message}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isEn ? 'Send' : 'إرسال';
    }
  });
}
