// Arabic product copy, built only from facts the catalogue already holds.
// Free-text specs stay English on the English pages; the Arabic page shows a
// short, correct Arabic spec table assembled from the same product, so nothing
// is machine-translated into broken Arabic and nothing is invented.
// Model names and brand names stay in Latin, the way Egyptian shops write them.

const COLORS: [string, string][] = [
  ['black', 'أسود'], ['white', 'أبيض'], ['blue', 'أزرق'], ['red', 'أحمر'], ['green', 'أخضر'],
  ['pink', 'وردي'], ['grey', 'رمادي'], ['gray', 'رمادي'], ['silver', 'فضي'], ['beige', 'بيج'],
  ['brown', 'بني'], ['purple', 'بنفسجي'], ['yellow', 'أصفر'], ['orange', 'برتقالي'], ['gold', 'ذهبي'],
]

const has = (text: string, words: string[]) => words.some((w) => new RegExp('\\b' + w + '\\b', 'i').test(text))

export type SpecRow = { label: string; value: string }

export function arabicSpecs(p: { brand: string; specs: string[] }, categoryAr: string): SpecRow[] {
  const text = p.specs.join(' · ')
  const rows: SpecRow[] = [{ label: 'القسم', value: categoryAr }, { label: 'الماركة', value: p.brand }]

  if (has(text, ['wireless', 'bluetooth', 'lightspeed', 'hyperspeed', '2\\.4g'])) rows.push({ label: 'الاتصال', value: 'لاسلكي' })
  else if (has(text, ['wired', 'usb'])) rows.push({ label: 'الاتصال', value: 'سلكي' })

  if (has(text, ['mechanical', 'outemu', 'hot ?swap'])) rows.push({ label: 'النوع', value: 'ميكانيكي' })
  else if (has(text, ['membrane'])) rows.push({ label: 'النوع', value: 'ممبرين' })
  else if (has(text, ['optical'])) rows.push({ label: 'النوع', value: 'أوبتيكال' })

  const color = COLORS.find(([en]) => has(text, [en]))
  if (color) rows.push({ label: 'اللون', value: color[1] })

  if (has(text, ['rgb', 'rainbow'])) rows.push({ label: 'الإضاءة', value: 'إضاءة RGB' })
  else if (has(text, ['backlit', 'backlight'])) rows.push({ label: 'الإضاءة', value: 'إضاءة خلفية' })
  else if (has(text, ['led'])) rows.push({ label: 'الإضاءة', value: 'إضاءة LED' })
  if (has(text, ['mesh'])) rows.push({ label: 'الخامة', value: 'شبك' })
  else if (has(text, ['leather'])) rows.push({ label: 'الخامة', value: 'جلد' })
  else if (has(text, ['steel'])) rows.push({ label: 'الخامة', value: 'استانلس' })
  else if (has(text, ['wood', 'bamboo'])) rows.push({ label: 'الخامة', value: 'خشب' })
  else if (has(text, ['glass'])) rows.push({ label: 'الخامة', value: 'زجاج' })
  else if (has(text, ['brass'])) rows.push({ label: 'الخامة', value: 'نحاس' })

  const size = p.specs.join(' ').match(/\b(\d{2,3})\s?(?:inch|")\b/i)
  if (size) rows.push({ label: 'المقاس', value: size[1] + ' بوصة' })
  else {
    const cm = p.specs.join(' ').match(/\b(\d{2,3})\s?cm\b/i)
    if (cm) rows.push({ label: 'المقاس', value: cm[1] + ' سم' })
  }

  if (has(text, ['battery'])) rows.push({ label: 'التشغيل', value: 'بطارية' })
  if (has(text, ['motion sensor', 'sensor'])) rows.push({ label: 'الحساس', value: 'حساس حركة' })

  return rows
}

// One Arabic sentence about the product, made from its category, brand and the
// same detected facts. Nothing that is not already in the catalogue.
// One product of the category, not the plural the menu uses.
const ONE: Record<string, string> = {
  keyboards: 'كيبورد', mice: 'ماوس', chairs: 'كرسي', headsets: 'هيدسيت', microphones: 'ميكروفون',
  webcams: 'كاميرا', mousepads: 'ماوس باد', 'monitor-arms': 'ذراع شاشة', controllers: 'دراع',
  speakers: 'سبيكر', desk: 'مكتب', 'cable-management': 'منظم كابلات', 'power-strips': 'مشترك كهربا',
  'laptop-stands': 'حامل لابتوب', 'monitor-stands': 'قاعدة شاشة', footrests: 'مسند أرجل',
  'desk-mats': 'فرش مكتب', 'headphone-stands': 'حامل هيدسيت', streaming: 'إضاءة بث', storage: 'صندوق تخزين',
  'smart-lighting': 'إضاءة ذكية', 'shelves-and-drawers': 'وحدة أرفف', charging: 'شاحن',
  'greenery-and-plants': 'زرعة', 'hubs-and-docks': 'موزع توصيل', monitors: 'شاشة', 'desk-clocks': 'ساعة مكتب',
  'phone-and-tablet-stands': 'حامل موبايل وتابلت', 'laptop-cooling': 'مبرد لابتوب',
  'cables-and-adapters': 'كابل أو وصلة', 'drives-and-ssds': 'هارد أو SSD', 'bags-and-carry': 'شنطة',
  figures: 'فيجر', lighting: 'لمبة', decor: 'قطعة ديكور', 'decorative-lighting': 'إضاءة ديكور',
}

export function blurbAr(p: { brand: string; specs: string[]; inStock: boolean; category: string }, categoryAr: string) {
  const rows = arabicSpecs(p, categoryAr).filter((r) => r.label !== 'القسم' && r.label !== 'الماركة')
  const facts = rows.map((r) => r.value).join('، ')
  const head = (ONE[p.category] ?? categoryAr) + ' من ' + p.brand
  const tail = p.inStock ? 'متوفر في المخزن.' : 'خلص من المخزن حاليًا.'
  return (facts ? head + '، ' + facts + '. ' : head + '. ') + tail
}
