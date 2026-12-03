function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 234, g: 179, b: 8 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function mixHex(hex, targetHex, weight) {
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  const mix = (x, y) => Math.round(x + (y - x) * weight);
  const toHex = (v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0');
  return `#${toHex(mix(a.r, b.r))}${toHex(mix(a.g, b.g))}${toHex(mix(a.b, b.b))}`;
}

export function getContrastText(hex) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? '#09090b' : '#ffffff';
}

function makeTheme({
  id,
  name_ar,
  name_en,
  bgMain,
  bgCard,
  accentPrimary,
  accentSecondary,
  accentContrast,
}) {
  const { r, g, b } = hexToRgb(accentPrimary);
  return {
    id,
    name_ar,
    name_en,
    bgMain,
    bgCard,
    bgElevated: mixHex(bgCard, '#ffffff', 0.04),
    borderSubtle: mixHex(bgCard, '#ffffff', 0.11),
    borderAccent: `rgba(${r}, ${g}, ${b}, 0.42)`,
    accentPrimary,
    accentPrimaryHover: mixHex(accentPrimary, '#ffffff', 0.14),
    accentContrast: accentContrast || getContrastText(accentPrimary),
    accentSecondary,
    glowShadow: `rgba(${r}, ${g}, ${b}, 0.10)`,
  };
}

export const DARK_THEMES = [
  makeTheme({
    id: 'vercel-obsidian',
    name_ar: 'السبج النقي',
    name_en: 'Pure Obsidian',
    bgMain: '#09090b',
    bgCard: '#111114',
    accentPrimary: '#fafafa',
    accentContrast: '#09090b',
    accentSecondary: '#a1a1aa',
  }),
  makeTheme({
    id: 'linear-indigo',
    name_ar: 'نيلي لينيار',
    name_en: 'Linear Slate',
    bgMain: '#0b0d12',
    bgCard: '#12151e',
    accentPrimary: '#5e6ad2',
    accentContrast: '#ffffff',
    accentSecondary: '#818cf8',
  }),
  makeTheme({
    id: 'steam-steel',
    name_ar: 'فولاذ ستيم',
    name_en: 'Steam Steel',
    bgMain: '#0e141b',
    bgCard: '#151e29',
    accentPrimary: '#3b82f6',
    accentContrast: '#ffffff',
    accentSecondary: '#93c5fd',
  }),
  makeTheme({
    id: 'imperial-gold',
    name_ar: 'الذهب الملكي الهادئ',
    name_en: 'Imperial Gold',
    bgMain: '#0a0a0c',
    bgCard: '#121215',
    accentPrimary: '#eab308',
    accentContrast: '#09090b',
    accentSecondary: '#fde047',
  }),
  makeTheme({
    id: 'phantom-katana',
    name_ar: 'نصل الكاتانا',
    name_en: 'Phantom Katana',
    bgMain: '#0a090a',
    bgCard: '#131113',
    accentPrimary: '#dc2626',
    accentContrast: '#ffffff',
    accentSecondary: '#d4d4d8',
  }),
  makeTheme({
    id: 'emerald-luxury',
    name_ar: 'الزمرد الفاخر',
    name_en: 'Emerald Luxury',
    bgMain: '#090c0b',
    bgCard: '#101614',
    accentPrimary: '#059669',
    accentContrast: '#ffffff',
    accentSecondary: '#6ee7b7',
  }),
  makeTheme({
    id: 'github-dimmed',
    name_ar: 'الرمادي الفحمي',
    name_en: 'GitHub Dimmed',
    bgMain: '#0d1117',
    bgCard: '#161b22',
    accentPrimary: '#2f81f7',
    accentContrast: '#ffffff',
    accentSecondary: '#3fb950',
  }),
  makeTheme({
    id: 'nordic-frost',
    name_ar: 'الصقيع الإسكندنافي',
    name_en: 'Nordic Frost',
    bgMain: '#11141a',
    bgCard: '#181d26',
    accentPrimary: '#60a5fa',
    accentContrast: '#09090b',
    accentSecondary: '#5eead4',
  }),
  makeTheme({
    id: 'bronze-relic',
    name_ar: 'البرونز الأثري',
    name_en: 'Bronze Relic',
    bgMain: '#0b0a09',
    bgCard: '#141210',
    accentPrimary: '#d97706',
    accentContrast: '#09090b',
    accentSecondary: '#fcd34d',
  }),
  makeTheme({
    id: 'graphite-mono',
    name_ar: 'الجرافيت الأحادي',
    name_en: 'Graphite Mono',
    bgMain: '#0c0c0e',
    bgCard: '#141417',
    accentPrimary: '#d4d4d8',
    accentContrast: '#09090b',
    accentSecondary: '#a1a1aa',
  }),
  makeTheme({
    id: 'cobalt-abyss',
    name_ar: 'الكوبالت العميق',
    name_en: 'Cobalt Abyss',
    bgMain: '#080b12',
    bgCard: '#0f1522',
    accentPrimary: '#2563eb',
    accentContrast: '#ffffff',
    accentSecondary: '#60a5fa',
  }),
  makeTheme({
    id: 'velvet-burgundy',
    name_ar: 'العنابي المخملي',
    name_en: 'Velvet Burgundy',
    bgMain: '#0c090a',
    bgCard: '#161012',
    accentPrimary: '#be123c',
    accentContrast: '#ffffff',
    accentSecondary: '#fda4af',
  }),
  makeTheme({
    id: 'jade-monolith',
    name_ar: 'اليشم الداكن',
    name_en: 'Jade Monolith',
    bgMain: '#080c0b',
    bgCard: '#0f1715',
    accentPrimary: '#0d9488',
    accentContrast: '#ffffff',
    accentSecondary: '#5eead4',
  }),
  makeTheme({
    id: 'amber-noir',
    name_ar: 'الكهرمان الأسود',
    name_en: 'Amber Noir',
    bgMain: '#0b0a08',
    bgCard: '#15130f',
    accentPrimary: '#f59e0b',
    accentContrast: '#09090b',
    accentSecondary: '#fbbf24',
  }),
  makeTheme({
    id: 'arctic-slate',
    name_ar: 'الأردواز القطبي',
    name_en: 'Arctic Slate',
    bgMain: '#0c1015',
    bgCard: '#141b24',
    accentPrimary: '#0284c7',
    accentContrast: '#ffffff',
    accentSecondary: '#38bdf8',
  }),
  makeTheme({
    id: 'amethyst-dusk',
    name_ar: 'غسق الجمشت',
    name_en: 'Amethyst Dusk',
    bgMain: '#0b090e',
    bgCard: '#14101a',
    accentPrimary: '#7c3aed',
    accentContrast: '#ffffff',
    accentSecondary: '#c4b5fd',
  }),
  makeTheme({
    id: 'olive-tactical',
    name_ar: 'الزيتوني التكتيكي',
    name_en: 'Tactical Olive',
    bgMain: '#0a0b09',
    bgCard: '#131511',
    accentPrimary: '#65a30d',
    accentContrast: '#09090b',
    accentSecondary: '#bef264',
  }),
  makeTheme({
    id: 'copper-forge',
    name_ar: 'النحاس المصقول',
    name_en: 'Copper Forge',
    bgMain: '#0c0908',
    bgCard: '#16110e',
    accentPrimary: '#c2410c',
    accentContrast: '#ffffff',
    accentSecondary: '#fdba74',
  }),
  makeTheme({
    id: 'midnight-ocean',
    name_ar: 'محيط منتصف الليل',
    name_en: 'Midnight Ocean',
    bgMain: '#070d12',
    bgCard: '#0d1821',
    accentPrimary: '#0891b2',
    accentContrast: '#ffffff',
    accentSecondary: '#67e8f9',
  }),
  makeTheme({
    id: 'ashina-ink',
    name_ar: 'حبر أشينا',
    name_en: 'Ashina Ink',
    bgMain: '#0a0a0b',
    bgCard: '#131315',
    accentPrimary: '#b91c1c',
    accentContrast: '#ffffff',
    accentSecondary: '#eab308',
  }),
  makeTheme({
    id: 'titanium-smoke',
    name_ar: 'دخان التيتانيوم',
    name_en: 'Titanium Smoke',
    bgMain: '#101012',
    bgCard: '#19191c',
    accentPrimary: '#94a3b8',
    accentContrast: '#09090b',
    accentSecondary: '#e2e8f0',
  }),
  makeTheme({
    id: 'forest-pine',
    name_ar: 'صنوبر الغابة',
    name_en: 'Forest Pine',
    bgMain: '#080b09',
    bgCard: '#101612',
    accentPrimary: '#15803d',
    accentContrast: '#ffffff',
    accentSecondary: '#86efac',
  }),
  makeTheme({
    id: 'royal-sapphire',
    name_ar: 'الياقوت الأزرق',
    name_en: 'Royal Sapphire',
    bgMain: '#080a10',
    bgCard: '#101420',
    accentPrimary: '#1d4ed8',
    accentContrast: '#ffffff',
    accentSecondary: '#93c5fd',
  }),
  makeTheme({
    id: 'sandstone-dark',
    name_ar: 'الحجر الرملي الداكن',
    name_en: 'Dark Sandstone',
    bgMain: '#0c0b09',
    bgCard: '#161410',
    accentPrimary: '#b45309',
    accentContrast: '#ffffff',
    accentSecondary: '#fde68a',
  }),
  makeTheme({
    id: 'eclipse-silver',
    name_ar: 'فضة الكسوف',
    name_en: 'Eclipse Silver',
    bgMain: '#070708',
    bgCard: '#101012',
    accentPrimary: '#e4e4e7',
    accentContrast: '#09090b',
    accentSecondary: '#71717a',
  }),
];

export const DEFAULT_THEME_ID = 'imperial-gold';

export function buildCustomTheme(customColors) {
  const safeHex = (val, fallback) =>
    /^#[0-9a-fA-F]{6}$/.test(String(val || '').trim()) ? String(val).trim() : fallback;

  return makeTheme({
    id: 'custom',
    name_ar: 'تخصيص يدوي حر',
    name_en: 'Custom Theme',
    bgMain: safeHex(customColors?.bgMain, '#09090b'),
    bgCard: safeHex(customColors?.bgCard, '#111114'),
    accentPrimary: safeHex(customColors?.accentPrimary, '#eab308'),
    accentSecondary: safeHex(customColors?.accentSecondary, '#94a3b8'),
  });
}

export function getThemeById(themeId, customColors = null) {
  if (themeId === 'custom' && customColors && typeof customColors === 'object') {
    return buildCustomTheme(customColors);
  }
  return DARK_THEMES.find((t) => t.id === themeId) || DARK_THEMES.find((t) => t.id === DEFAULT_THEME_ID) || DARK_THEMES[0];
}
