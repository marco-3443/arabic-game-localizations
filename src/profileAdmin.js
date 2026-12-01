import './style.css';
import { supabase, isAdminUser } from './supabaseClient.js';
import { escapeHtml, initNavbarAuth } from './authNav.js';
import { initFooter } from './footer.js';
import {
  ICON_CATEGORIES,
  getAutoFaviconUrl,
  getSimpleIconUrl,
  normalizeSimpleIconSlug,
  renderBioIconHtml,
  searchBioIcons,
} from './bioIcons.js';

const BASE = import.meta.env.BASE_URL;

const profileAdminRoot = document.getElementById('profileAdminRoot');
const adminToast = document.getElementById('adminToast');

// Tabs
const tabBtnLinks = document.getElementById('tabBtnLinks');
const tabBtnIdentity = document.getElementById('tabBtnIdentity');
const tabPanelLinks = document.getElementById('tabPanelLinks');
const tabPanelIdentity = document.getElementById('tabPanelIdentity');

// Identity Form
const identityForm = document.getElementById('identityForm');
const inputDisplayName = document.getElementById('inputDisplayName');
const inputHandle = document.getElementById('inputHandle');
const inputBioText = document.getElementById('inputBioText');
const inputAvatarFile = document.getElementById('inputAvatarFile');
const inputAvatarUrl = document.getElementById('inputAvatarUrl');
const btnClearAvatar = document.getElementById('btnClearAvatar');
const inputBannerFile = document.getElementById('inputBannerFile');
const inputBannerUrl = document.getElementById('inputBannerUrl');
const btnClearBanner = document.getElementById('btnClearBanner');
const inputAccentPicker = document.getElementById('inputAccentPicker');
const inputAccentColor = document.getElementById('inputAccentColor');
const inputBgTheme = document.getElementById('inputBgTheme');
const btnSaveIdentity = document.getElementById('btnSaveIdentity');

// Identity Preview
const previewBannerWrap = document.getElementById('previewBannerWrap');
const previewBannerImg = document.getElementById('previewBannerImg');
const previewAvatarRing = document.getElementById('previewAvatarRing');
const previewAvatarInner = document.getElementById('previewAvatarInner');
const previewDisplayName = document.getElementById('previewDisplayName');
const previewHandle = document.getElementById('previewHandle');
const previewBioText = document.getElementById('previewBioText');

// Link Form & Icon Picker
const linkForm = document.getElementById('linkForm');
const linkFormHeading = document.getElementById('linkFormHeading');
const btnCancelEditLink = document.getElementById('btnCancelEditLink');
const editLinkId = document.getElementById('editLinkId');
const linkTitle = document.getElementById('linkTitle');
const linkCategory = document.getElementById('linkCategory');
const linkDescription = document.getElementById('linkDescription');
const linkUrl = document.getElementById('linkUrl');
const linkBadgeText = document.getElementById('linkBadgeText');
const linkIsVisible = document.getElementById('linkIsVisible');
const btnSaveLink = document.getElementById('btnSaveLink');
const btnSaveLinkLabel = document.getElementById('btnSaveLinkLabel');

const selectedIconPreviewBox = document.getElementById('selectedIconPreviewBox');
const selectedIconLabel = document.getElementById('selectedIconLabel');
const iconModeSimplePanel = document.getElementById('iconModeSimplePanel');
const iconModeFaviconPanel = document.getElementById('iconModeFaviconPanel');
const iconModeUploadPanel = document.getElementById('iconModeUploadPanel');

const iconSearchInput = document.getElementById('iconSearchInput');
const iconColorPicker = document.getElementById('iconColorPicker');
const iconColorHex = document.getElementById('iconColorHex');
const iconCategoryPills = document.getElementById('iconCategoryPills');
const iconDynamicMatchWrap = document.getElementById('iconDynamicMatchWrap');
const iconPickerGrid = document.getElementById('iconPickerGrid');
const btnFetchAutoFavicon = document.getElementById('btnFetchAutoFavicon');
const inputCustomIconFile = document.getElementById('inputCustomIconFile');

// Links List
const linksTotalCount = document.getElementById('linksTotalCount');
const adminLinksList = document.getElementById('adminLinksList');

let linksState = [];
let activeIconCategory = 'الكل';
let selectedIconType = 'simple_icon';
let selectedIconValue = 'github';
let selectedIconColor = '#ffffff';

function showToast(message, type = 'success') {
  adminToast.textContent = message;
  adminToast.classList.remove(
    'hidden',
    'bg-emerald-500/15',
    'border-emerald-400/50',
    'text-emerald-200',
    'bg-red-500/15',
    'border-red-400/50',
    'text-red-200'
  );
  if (type === 'error') {
    adminToast.classList.add('bg-red-500/15', 'border-red-400/50', 'text-red-200');
  } else {
    adminToast.classList.add('bg-emerald-500/15', 'border-emerald-400/50', 'text-emerald-200');
  }
  setTimeout(() => {
    adminToast.classList.add('hidden');
  }, 4000);
}

function switchMainTab(tab) {
  if (tab === 'identity') {
    tabBtnIdentity.classList.add('active');
    tabBtnLinks.classList.remove('active');
    tabPanelIdentity.classList.remove('hidden');
    tabPanelLinks.classList.add('hidden');
  } else {
    tabBtnLinks.classList.add('active');
    tabBtnIdentity.classList.remove('active');
    tabPanelLinks.classList.remove('hidden');
    tabPanelIdentity.classList.add('hidden');
  }
}

tabBtnLinks.addEventListener('click', () => switchMainTab('links'));
tabBtnIdentity.addEventListener('click', () => switchMainTab('identity'));

// ---------------- Identity & Storage Upload ----------------

function updateIdentityPreview() {
  const name = inputDisplayName.value.trim() || 'wessam alghamdy63';
  const handle = inputHandle.value.trim() || '@wessam_alghamdy63';
  const bio = inputBioText.value.trim();
  const accent = inputAccentColor.value.trim() || '#fbbf24';
  const avatarUrl = inputAvatarUrl.value.trim();
  const bannerUrl = inputBannerUrl.value.trim();

  previewDisplayName.textContent = name;
  previewHandle.textContent = handle;
  previewHandle.style.color = accent;
  previewBioText.textContent = bio;
  previewAvatarRing.style.border = `3px solid ${accent}`;

  if (avatarUrl) {
    previewAvatarInner.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(name)}" class="w-full h-full object-cover" />`;
  } else {
    const initial = escapeHtml((name[0] || 'W').toUpperCase());
    previewAvatarInner.innerHTML = `<span class="text-2xl font-black text-white">${initial}</span>`;
  }

  if (bannerUrl) {
    previewBannerImg.src = bannerUrl;
    previewBannerImg.classList.remove('hidden');
  } else {
    previewBannerImg.classList.add('hidden');
    previewBannerWrap.style.background = `linear-gradient(135deg, ${accent}33 0%, #0f1626 60%, #060911 100%)`;
  }
}

async function uploadToBioAssets(file, folder) {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('الصيغة غير مدعومة. المسموح: PNG, JPG, WEBP, SVG');
  }
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from('bio-assets').upload(path, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type,
  });
  if (error) throw error;

  const { data } = supabase.storage.from('bio-assets').getPublicUrl(path);
  return data.publicUrl;
}

inputAvatarFile.addEventListener('change', async () => {
  const file = inputAvatarFile.files?.[0];
  if (!file) return;
  try {
    showToast('جاري رفع صورة البروفايل...');
    const publicUrl = await uploadToBioAssets(file, 'avatars');
    inputAvatarUrl.value = publicUrl;
    updateIdentityPreview();
    showToast('تم رفع صورة البروفايل بنجاح ✓');
  } catch (err) {
    showToast(err.message || 'فشل رفع صورة البروفايل', 'error');
  }
});

inputBannerFile.addEventListener('change', async () => {
  const file = inputBannerFile.files?.[0];
  if (!file) return;
  try {
    showToast('جاري رفع صورة الغلاف...');
    const publicUrl = await uploadToBioAssets(file, 'banners');
    inputBannerUrl.value = publicUrl;
    updateIdentityPreview();
    showToast('تم رفع صورة الغلاف بنجاح ✓');
  } catch (err) {
    showToast(err.message || 'فشل رفع صورة الغلاف', 'error');
  }
});

btnClearAvatar.addEventListener('click', () => {
  inputAvatarUrl.value = '';
  inputAvatarFile.value = '';
  updateIdentityPreview();
});

btnClearBanner.addEventListener('click', () => {
  inputBannerUrl.value = '';
  inputBannerFile.value = '';
  updateIdentityPreview();
});

[inputDisplayName, inputHandle, inputBioText, inputAvatarUrl, inputBannerUrl].forEach((el) => {
  el.addEventListener('input', updateIdentityPreview);
});

inputAccentPicker.addEventListener('input', () => {
  inputAccentColor.value = inputAccentPicker.value;
  updateIdentityPreview();
});

inputAccentColor.addEventListener('input', () => {
  if (/^#[0-9a-fA-F]{6}$/.test(inputAccentColor.value.trim())) {
    inputAccentPicker.value = inputAccentColor.value.trim();
  }
  updateIdentityPreview();
});

document.querySelectorAll('[data-accent-swatch]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const color = btn.getAttribute('data-accent-swatch');
    inputAccentColor.value = color;
    inputAccentPicker.value = color;
    updateIdentityPreview();
  });
});

identityForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  btnSaveIdentity.disabled = true;
  try {
    const payload = {
      id: 1,
      display_name: inputDisplayName.value.trim() || 'wessam alghamdy63',
      handle: inputHandle.value.trim() || '@wessam_alghamdy63',
      bio_text: inputBioText.value.trim(),
      avatar_url: inputAvatarUrl.value.trim() || null,
      banner_url: inputBannerUrl.value.trim() || null,
      accent_color: inputAccentColor.value.trim() || '#fbbf24',
      bg_theme: inputBgTheme.value || 'obsidian',
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('bio_profile').upsert(payload, { onConflict: 'id' });
    if (error) throw error;
    showToast('تم حفظ إعدادات الهوية والمظهر بنجاح ✓');
  } catch (err) {
    showToast(err.message || 'تعذر حفظ إعدادات الهوية', 'error');
  } finally {
    btnSaveIdentity.disabled = false;
  }
});

// ---------------- Icon Picker ----------------

function updateSelectedIconPreview() {
  selectedIconPreviewBox.innerHTML = renderBioIconHtml(
    selectedIconType,
    selectedIconValue,
    selectedIconColor,
    'معاينة',
    'w-6 h-6'
  );
  if (selectedIconType === 'simple_icon') {
    selectedIconLabel.textContent = `Simple Icons: ${selectedIconValue}`;
  } else if (selectedIconType === 'auto_favicon') {
    selectedIconLabel.textContent = 'أيقونة الموقع التلقائية';
  } else {
    selectedIconLabel.textContent = 'صورة مخصصة';
  }
}

function setIconMode(mode) {
  selectedIconType = mode;
  document.querySelectorAll('[data-icon-mode]').forEach((btn) => {
    const active = btn.getAttribute('data-icon-mode') === mode;
    btn.classList.toggle('active', active);
  });

  iconModeSimplePanel.classList.toggle('hidden', mode !== 'simple_icon');
  iconModeFaviconPanel.classList.toggle('hidden', mode !== 'auto_favicon');
  iconModeUploadPanel.classList.toggle('hidden', mode !== 'custom_upload');
  updateSelectedIconPreview();
}

document.querySelectorAll('[data-icon-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setIconMode(btn.getAttribute('data-icon-mode') || 'simple_icon');
  });
});

function renderIconCategories() {
  iconCategoryPills.innerHTML = ICON_CATEGORIES.map((cat) => {
    const active = cat === activeIconCategory;
    return `<button type="button" data-icon-cat="${escapeHtml(cat)}" class="px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
      active
        ? 'bg-[#fbbf24] text-[#060911]'
        : 'bg-[#0f1626] text-slate-300 border border-[#1e293b] hover:border-slate-500'
    }">${escapeHtml(cat)}</button>`;
  }).join('');

  iconCategoryPills.querySelectorAll('[data-icon-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeIconCategory = btn.getAttribute('data-icon-cat') || 'الكل';
      renderIconCategories();
      renderIconGrid();
    });
  });
}

function renderIconGrid() {
  const q = iconSearchInput.value.trim();
  const matches = searchBioIcons(q, activeIconCategory);

  // Dynamic Simple Icons lookup for any of the 3,100+ icons
  const slugCandidate = normalizeSimpleIconSlug(q);
  if (slugCandidate.length >= 2) {
    const url = getSimpleIconUrl(slugCandidate, selectedIconColor);
    iconDynamicMatchWrap.classList.remove('hidden');
    iconDynamicMatchWrap.innerHTML = `
      <button type="button" data-pick-slug="${escapeHtml(slugCandidate)}" data-pick-color="${escapeHtml(
        selectedIconColor
      )}" class="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#0f1626] border border-[#38bdf8]/50 hover:border-[#38bdf8] text-right transition cursor-pointer">
        <div class="flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-lg bg-[#060911] grid place-items-center shrink-0">
            <img src="${escapeHtml(url)}" alt="${escapeHtml(slugCandidate)}" class="w-5 h-5 object-contain" onerror="this.style.opacity='0.25'" />
          </span>
          <div>
            <div class="text-xs font-black text-white">جلب مباشر من مكتبة Simple Icons: <span class="text-[#38bdf8]" dir="ltr">${escapeHtml(slugCandidate)}</span></div>
            <div class="text-[11px] text-slate-400">اضغط لاختيار أي أيقونة من أصل 3,100+ أيقونة حتى لو لم تكن في القائمة</div>
          </div>
        </div>
        <span class="text-xs font-extrabold text-[#38bdf8]">اختيار</span>
      </button>
    `;
    iconDynamicMatchWrap.querySelector('[data-pick-slug]')?.addEventListener('click', (e) => {
      const target = e.currentTarget;
      selectedIconType = 'simple_icon';
      selectedIconValue = target.getAttribute('data-pick-slug') || 'link';
      updateSelectedIconPreview();
      renderIconGrid();
    });
  } else {
    iconDynamicMatchWrap.classList.add('hidden');
    iconDynamicMatchWrap.innerHTML = '';
  }

  if (matches.length === 0) {
    iconPickerGrid.innerHTML =
      '<div class="col-span-full py-6 text-center text-xs font-bold text-slate-400">لا توجد نتائج مطابقة في القائمة السريعة — يمكنك استخدام زر الجلب المباشر أعلاه.</div>';
    return;
  }

  iconPickerGrid.innerHTML = matches
    .map((item) => {
      const isSelected = selectedIconType === 'simple_icon' && selectedIconValue === item.slug;
      const previewUrl = getSimpleIconUrl(item.slug, item.color || '#ffffff');
      return `<button
        type="button"
        data-pick-slug="${escapeHtml(item.slug)}"
        data-pick-color="${escapeHtml(item.color || '#ffffff')}"
        title="${escapeHtml(item.name)}"
        class="flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border transition cursor-pointer ${
          isSelected
            ? 'bg-[#131c31] border-[#fbbf24] ring-1 ring-[#fbbf24]'
            : 'bg-[#0f1626] border-[#1e293b] hover:border-[#38bdf8]'
        }"
      >
        <img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(item.name)}" loading="lazy" class="w-6 h-6 object-contain" />
        <span class="text-[10px] font-bold text-slate-200 truncate w-full text-center">${escapeHtml(item.name)}</span>
      </button>`;
    })
    .join('');

  iconPickerGrid.querySelectorAll('[data-pick-slug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedIconType = 'simple_icon';
      selectedIconValue = btn.getAttribute('data-pick-slug') || 'github';
      const brandColor = btn.getAttribute('data-pick-color') || '#ffffff';
      selectedIconColor = brandColor;
      iconColorHex.value = brandColor;
      if (/^#[0-9a-fA-F]{6}$/.test(brandColor)) {
        iconColorPicker.value = brandColor;
      }
      updateSelectedIconPreview();
      renderIconGrid();
    });
  });
}

iconSearchInput.addEventListener('input', renderIconGrid);

iconColorPicker.addEventListener('input', () => {
  selectedIconColor = iconColorPicker.value;
  iconColorHex.value = iconColorPicker.value;
  updateSelectedIconPreview();
});

iconColorHex.addEventListener('input', () => {
  const val = iconColorHex.value.trim();
  selectedIconColor = val || '#ffffff';
  if (/^#[0-9a-fA-F]{6}$/.test(val)) {
    iconColorPicker.value = val;
  }
  updateSelectedIconPreview();
});

btnFetchAutoFavicon.addEventListener('click', () => {
  const urlVal = linkUrl.value.trim();
  const faviconUrl = getAutoFaviconUrl(urlVal);
  if (!faviconUrl) {
    showToast('يرجى إدخال رابط موقع صحيح في خانة الرابط أولاً', 'error');
    return;
  }
  selectedIconType = 'auto_favicon';
  selectedIconValue = faviconUrl;
  updateSelectedIconPreview();
  showToast('تم جلب أيقونة الموقع تلقائياً ✓');
});

inputCustomIconFile.addEventListener('change', async () => {
  const file = inputCustomIconFile.files?.[0];
  if (!file) return;
  try {
    showToast('جاري رفع الأيقونة المخصصة...');
    const publicUrl = await uploadToBioAssets(file, 'icons');
    selectedIconType = 'custom_upload';
    selectedIconValue = publicUrl;
    updateSelectedIconPreview();
    showToast('تم رفع الأيقونة المخصصة بنجاح ✓');
  } catch (err) {
    showToast(err.message || 'فشل رفع الأيقونة المخصصة', 'error');
  }
});

// ---------------- Links CRUD & Reorder ----------------

function resetLinkForm() {
  editLinkId.value = '';
  linkFormHeading.textContent = '➕ إضافة زر جديد';
  btnSaveLinkLabel.textContent = 'إضافة الزر الآن';
  btnCancelEditLink.classList.add('hidden');
  linkTitle.value = '';
  linkDescription.value = '';
  linkUrl.value = '';
  linkCategory.value = 'عام';
  linkBadgeText.value = '';
  linkIsVisible.checked = true;
  selectedIconType = 'simple_icon';
  selectedIconValue = 'github';
  selectedIconColor = '#ffffff';
  iconColorPicker.value = '#ffffff';
  iconColorHex.value = '#ffffff';
  setIconMode('simple_icon');
  renderIconGrid();
}

btnCancelEditLink.addEventListener('click', resetLinkForm);

function populateLinkFormForEdit(link) {
  editLinkId.value = link.id;
  linkFormHeading.textContent = '✏️ تعديل الزر';
  btnSaveLinkLabel.textContent = 'حفظ التعديلات';
  btnCancelEditLink.classList.remove('hidden');

  linkTitle.value = link.title || '';
  linkDescription.value = link.description || '';
  linkUrl.value = link.url || '';
  linkCategory.value = link.category || 'عام';
  linkBadgeText.value = link.badge_text || '';
  linkIsVisible.checked = Boolean(link.is_visible);

  selectedIconType = link.icon_type || 'simple_icon';
  selectedIconValue = link.icon_value || 'github';
  selectedIconColor = link.icon_color || '#ffffff';
  iconColorHex.value = selectedIconColor;
  if (/^#[0-9a-fA-F]{6}$/.test(selectedIconColor)) {
    iconColorPicker.value = selectedIconColor;
  }

  setIconMode(selectedIconType);
  renderIconGrid();
  linkForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

linkForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  btnSaveLink.disabled = true;
  try {
    const id = editLinkId.value.trim();
    const title = linkTitle.value.trim();
    const url = linkUrl.value.trim();
    if (!title || !url) {
      throw new Error('يرجى إدخال نص الزر والرابط');
    }

    const payload = {
      title,
      description: linkDescription.value.trim() || null,
      url,
      category: linkCategory.value.trim() || 'عام',
      badge_text: linkBadgeText.value.trim() || null,
      icon_type: selectedIconType,
      icon_value: selectedIconValue,
      icon_color: selectedIconColor || '#ffffff',
      is_visible: linkIsVisible.checked,
    };

    if (id) {
      const { error } = await supabase.from('bio_links').update(payload).eq('id', id);
      if (error) throw error;
      showToast('تم تحديث الزر بنجاح ✓');
    } else {
      const maxSort = linksState.reduce((max, item) => Math.max(max, item.sort_order || 0), 0);
      payload.sort_order = linksState.length === 0 ? 0 : maxSort + 1;
      const { error } = await supabase.from('bio_links').insert(payload);
      if (error) throw error;
      showToast('تمت إضافة الزر بنجاح ✓');
    }

    resetLinkForm();
    await loadLinksList();
  } catch (err) {
    showToast(err.message || 'تعذر حفظ الزر', 'error');
  } finally {
    btnSaveLink.disabled = false;
  }
});

async function swapLinkOrder(indexA, indexB) {
  const itemA = linksState[indexA];
  const itemB = linksState[indexB];
  if (!itemA || !itemB) return;

  const orderA = indexA;
  const orderB = indexB;

  try {
    const [{ error: err1 }, { error: err2 }] = await Promise.all([
      supabase.from('bio_links').update({ sort_order: orderB }).eq('id', itemA.id),
      supabase.from('bio_links').update({ sort_order: orderA }).eq('id', itemB.id),
    ]);
    if (err1) throw err1;
    if (err2) throw err2;
    await loadLinksList();
  } catch (err) {
    showToast(err.message || 'تعذر تغيير الترتيب', 'error');
  }
}

function renderLinksList() {
  linksTotalCount.textContent = String(linksState.length);

  if (linksState.length === 0) {
    adminLinksList.innerHTML =
      '<div class="surface-card rounded-2xl p-8 text-center text-slate-300 font-bold">لا توجد أزرار بعد — أضف أول زر من النموذج الجانبي.</div>';
    return;
  }

  adminLinksList.innerHTML = linksState
    .map((link, idx) => {
      const iconHtml = renderBioIconHtml(
        link.icon_type,
        link.icon_value,
        link.icon_color || '#ffffff',
        link.title,
        'w-7 h-7'
      );
      return `
        <article class="surface-card rounded-2xl p-4 space-y-3 ${link.is_visible ? '' : 'opacity-60 border-dashed'}">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3 min-w-0">
              <div class="w-12 h-12 rounded-xl bg-[#060911] border border-[#1e293b] grid place-items-center shrink-0">
                ${iconHtml}
              </div>
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-base font-black text-white break-words">${escapeHtml(link.title)}</h3>
                  <span class="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[#060911] text-slate-300 border border-[#1e293b]">${escapeHtml(
                    link.category || 'عام'
                  )}</span>
                  ${
                    link.badge_text
                      ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-black bg-[#fbbf24] text-[#060911]">${escapeHtml(
                          link.badge_text
                        )}</span>`
                      : ''
                  }
                  ${
                    !link.is_visible
                      ? '<span class="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-700 text-slate-200">مخفي</span>'
                      : ''
                  }
                </div>
                ${
                  link.description
                    ? `<p class="text-xs sm:text-sm text-slate-300 mt-0.5 break-words">${escapeHtml(link.description)}</p>`
                    : ''
                }
                <a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" dir="ltr" class="inline-block mt-1 text-xs text-[#38bdf8] hover:underline truncate max-w-full">
                  ${escapeHtml(link.url)}
                </a>
              </div>
            </div>

            <div class="px-2.5 py-1 rounded-xl bg-[#060911] border border-[#1e293b] text-xs font-black text-emerald-300 shrink-0 whitespace-nowrap">
              📊 ${Number(link.click_count || 0)} نقرة
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e293b]">
            <div class="flex items-center gap-1.5">
              <button type="button" data-move-up="${idx}" ${
        idx === 0 ? 'disabled' : ''
      } class="btn-ghost text-xs py-1.5 px-2.5 disabled:opacity-30" title="تحريك للأعلى">⬆️</button>
              <button type="button" data-move-down="${idx}" ${
        idx === linksState.length - 1 ? 'disabled' : ''
      } class="btn-ghost text-xs py-1.5 px-2.5 disabled:opacity-30" title="تحريك للأسفل">⬇️</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-toggle-vis="${escapeHtml(link.id)}" class="btn-ghost text-xs py-1.5 px-3">
                ${link.is_visible ? '👁️ إخفاء' : '👁️ إظهار'}
              </button>
              <button type="button" data-edit-link="${escapeHtml(link.id)}" class="btn-ghost text-xs py-1.5 px-3 text-[#fbbf24]">
                ✏️ تعديل
              </button>
              <button type="button" data-delete-link="${escapeHtml(link.id)}" class="btn-ghost text-xs py-1.5 px-3 text-rose-300 hover:border-rose-400">
                🗑️ حذف
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  adminLinksList.querySelectorAll('[data-move-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-move-up'));
      void swapLinkOrder(idx, idx - 1);
    });
  });

  adminLinksList.querySelectorAll('[data-move-down]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-move-down'));
      void swapLinkOrder(idx, idx + 1);
    });
  });

  adminLinksList.querySelectorAll('[data-toggle-vis]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-toggle-vis');
      const item = linksState.find((l) => l.id === id);
      if (!item) return;
      const { error } = await supabase
        .from('bio_links')
        .update({ is_visible: !item.is_visible })
        .eq('id', id);
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      await loadLinksList();
    });
  });

  adminLinksList.querySelectorAll('[data-edit-link]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-link');
      const item = linksState.find((l) => l.id === id);
      if (item) populateLinkFormForEdit(item);
    });
  });

  adminLinksList.querySelectorAll('[data-delete-link]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-link');
      if (!confirm('هل أنت متأكد من حذف هذا الزر نهائياً؟')) return;
      const { error } = await supabase.from('bio_links').delete().eq('id', id);
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      showToast('تم حذف الزر ✓');
      await loadLinksList();
    });
  });
}

async function loadIdentity() {
  const { data } = await supabase.from('bio_profile').select('*').eq('id', 1).maybeSingle();
  if (data) {
    inputDisplayName.value = data.display_name || 'wessam alghamdy63';
    inputHandle.value = data.handle || '@wessam_alghamdy63';
    inputBioText.value = data.bio_text || '';
    inputAvatarUrl.value = data.avatar_url || '';
    inputBannerUrl.value = data.banner_url || '';
    inputAccentColor.value = data.accent_color || '#fbbf24';
    if (/^#[0-9a-fA-F]{6}$/.test(inputAccentColor.value)) {
      inputAccentPicker.value = inputAccentColor.value;
    }
    inputBgTheme.value = data.bg_theme || 'obsidian';
  }
  updateIdentityPreview();
}

async function loadLinksList() {
  const { data, error } = await supabase
    .from('bio_links')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    adminLinksList.innerHTML =
      '<div class="surface-card rounded-2xl p-6 text-center text-red-300 font-bold">تعذر تحميل الأزرار.</div>';
    return;
  }

  linksState = data || [];
  renderLinksList();
}

async function initProfileAdmin() {
  const user = await initNavbarAuth();
  initFooter();

  if (!isAdminUser(user)) {
    window.location.replace(`${BASE}auth.html`);
    return;
  }

  profileAdminRoot.classList.remove('hidden');
  renderIconCategories();
  renderIconGrid();
  updateSelectedIconPreview();

  await Promise.all([loadIdentity(), loadLinksList()]);
}

void initProfileAdmin();
