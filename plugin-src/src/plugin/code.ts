// UX4G Theme Craft — Figma plugin sandbox code.
// Runs in Figma's QuickJS sandbox. Talks to the iframe UI via figma.ui.postMessage.
//
// Targets variables BY NAME so it works in any duplicated copy of the design system,
// and supports BOTH generations of the UX4G token structure:
//
//   MULTILINGUAL (3.0 + Language collection, one mode per language)
//     Language / Font/Family/{Primary,Display}
//     Language / Font/Weight/{Regular,Medium,SemiBold,Bold,Display Default,Display Strong}
//     Base keeps Font Size/* only. Base / Font Family|Weights/* may exist as compat ALIASES
//     into Language — never written to directly, or the alias link is destroyed.
//
//   LEGACY (pre-multilingual)
//     Base / Font Family/{Primary,Display}
//     Base / Font Weights/{Regular,Medium,SemiBold,Bold,DisplaySemiBold,DisplayBold}
//
// Colours live in Base / Colors/* in both generations and are unchanged.

import { formatOklch } from '../lib/oklch';

figma.showUI(__html__, { width: 420, height: 686, themeColors: true });

const COLOR_STOPS = ['50','100','200','300','400','500','600','700','800','900','950'];

/* ---------- variable names ---------- */
const L_FAM_PRIMARY = 'Font/Family/Primary';
const L_FAM_DISPLAY = 'Font/Family/Display';
const L_FAM_LEGACY  = 'Font/Family';               // pre-split multilingual files
const L_W = { Regular:'Font/Weight/Regular', Medium:'Font/Weight/Medium',
              SemiBold:'Font/Weight/SemiBold', Bold:'Font/Weight/Bold' };
const L_W_DISP_DEF    = 'Font/Weight/Display Default';
const L_W_DISP_STRONG = 'Font/Weight/Display Strong';

const B_FAM_PRIMARY = 'Font Family/Primary';
const B_FAM_DISPLAY = 'Font Family/Display';
const B_W = { Regular:'Font Weights/Regular', Medium:'Font Weights/Medium',
              SemiBold:'Font Weights/SemiBold', Bold:'Font Weights/Bold' };
const B_W_DISP_SEMI = 'Font Weights/DisplaySemiBold';
const B_W_DISP_BOLD = 'Font Weights/DisplayBold';
// Older files: each Display size's font family is a Type Styles variable that aliases a Base family.
const T_DISPLAY_FAMILY = ['L', 'M', 'S', 'XS'].map(sz => 'Display/' + sz + '/Font Family');

/* ---------- script classification + UX4G recommendations ---------- */
// Latin is the exception list; anything else in the Language collection is treated as Indic.
const LATIN_LANGUAGES = ['English'];

// UX4G uses Noto Sans for every language, for both Default and Display (see the info note in the UI).
const RECOMMENDED = { primary: ['Noto Sans'], display: ['Noto Sans'] };

function scriptOf(languageName: string): 'latin' | 'indic' {
  return LATIN_LANGUAGES.indexOf(languageName) !== -1 ? 'latin' : 'indic';
}

/* ---------- helpers ---------- */
function hexToRgb01(hex: string) {
  const h = hex.replace('#','');
  return { r: parseInt(h.slice(0,2),16)/255, g: parseInt(h.slice(2,4),16)/255, b: parseInt(h.slice(4,6),16)/255 };
}
function chan(n: number) { return Math.max(0, Math.min(255, Math.round(n*255))).toString(16).padStart(2,'0'); }
function rgbToHex(c: {r:number;g:number;b:number}) { return ('#'+chan(c.r)+chan(c.g)+chan(c.b)).toUpperCase(); }

async function getVarsByName(collectionId?: string): Promise<Map<string, Variable>> {
  const all = await figma.variables.getLocalVariablesAsync();
  const m = new Map<string, Variable>();
  for (const v of all) {
    if (collectionId && v.variableCollectionId !== collectionId) continue;
    m.set(v.name, v);
  }
  return m;
}

async function tryLoad(family: string, style: string) {
  try { await figma.loadFontAsync({ family, style }); } catch (e) { /* not present */ }
}

// Writing a variable re-renders every text layer bound to it, which Figma refuses unless that
// layer's CURRENT font is loaded. We cannot know them up front, so run the (idempotent) write and
// load whatever font Figma names in the error, then retry.
async function withFontLoadRetry(op: () => void | Promise<void>, max = 200): Promise<void> {
  for (let i = 0; i < max; i++) {
    try { await op(); return; }
    catch (e) {
      const msg = (e && (e as Error).message) ? (e as Error).message : String(e);
      const m = /family:\s*"([^"]+)",\s*style:\s*"([^"]+)"/.exec(msg);
      if (!m) throw e;
      try { await figma.loadFontAsync({ family: m[1], style: m[2] }); }
      catch (le) {
        throw new Error('The font "' + m[1] + ' ' + m[2] + '" is not available in this file, so text '
          + 'using it cannot be re-rendered. Install that font, or change the language that uses it.');
      }
    }
  }
  throw new Error('Too many fonts needed to apply changes. Run it once more to continue.');
}

/* ---------- structure detection ---------- */

// Picked colours are kept on the Base collection: the ramp's stops don't always
// contain the exact colour the user chose, so it can't be read back from them.
type Seeds = Record<string, { hex: string; stop500: string }>;
function readSeeds(base: VariableCollection | null): Seeds {
  try { return JSON.parse(base?.getPluginData('colorSeeds') || '{}'); } catch (e) { return {}; }
}


type Structure = 'multilingual' | 'legacy' | 'none';

async function detectStructure() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const base = cols.filter(c => c.name === 'Base')[0] || null;
  const lang = cols.filter(c => c.name === 'Language')[0] || null;
  const byName = await getVarsByName();

  const langHasFonts = !!lang && (byName.has(L_FAM_PRIMARY) || byName.has(L_FAM_LEGACY));
  const baseHasFonts = !!base && byName.has(B_FAM_PRIMARY);

  let structure: Structure = 'none';
  if (langHasFonts) structure = 'multilingual';
  else if (baseHasFonts) structure = 'legacy';

  return { cols, base, lang, byName, structure, langHasFonts, baseHasFonts };
}

// A missing collection usually means the file CONSUMES the design system as a linked library
// rather than owning the variables. Figma cannot write library variables from a consuming file.
async function noStructureMessage(): Promise<string> {
  try {
    const libs = await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync();
    const hit = libs.filter(c => c.name === 'Base' || c.name === 'Language' || c.name === 'Type Styles')[0];
    if (hit) {
      return 'This file uses "' + hit.libraryName + '" as a linked library, so its variables are read only here. '
        + 'Open Theme Craft in your own duplicate of the design system file, apply there, then publish it '
        + 'and swap the library in this file.';
    }
  } catch (e) { /* teamLibrary unavailable here */ }
  return 'This file has no UX4G variables to theme. Open Theme Craft in your own duplicate of the UX4G '
    + 'Design System (the file that owns the variables), apply there, then publish it as a library.';
}

/* ---------- font catalogue ---------- */

let FONT_INDEX: Map<string, Set<string>> | null = null;
async function fontIndex(): Promise<Map<string, Set<string>>> {
  if (FONT_INDEX) return FONT_INDEX;
  const all = await figma.listAvailableFontsAsync();
  const m = new Map<string, Set<string>>();
  for (const f of all) {
    let s = m.get(f.fontName.family);
    if (!s) { s = new Set<string>(); m.set(f.fontName.family, s); }
    s.add(f.fontName.style);
  }
  FONT_INDEX = m;
  return m;
}
// First installed candidate, else null plus the list so the UI can say what to download.
async function resolveCandidates(candidates: string[]) {
  const idx = await fontIndex();
  for (const c of candidates) if (idx.has(c)) return { resolved: c, missing: [] as string[] };
  return { resolved: null as string | null, missing: candidates };
}
// Which of the four weights a family actually ships — drives the "this font has fewer weights" warning.
async function weightCoverage(family: string | null) {
  if (!family) return null;
  const idx = await fontIndex();
  const styles = idx.get(family);
  if (!styles) return null;
  const has = (names: string[]) => names.filter(n => styles.has(n))[0] || null;
  return {
    Regular:  has(['Regular', 'Book']),
    Medium:   has(['Medium']),
    SemiBold: has(['SemiBold', 'Semi Bold', 'Demi Bold', 'DemiBold']),
    Bold:     has(['Bold']),
  };
}

/* ---------- read state ---------- */

async function readState() {
  const { base, lang, byName, structure } = await detectStructure();

  // Colours (Base, both generations)
  const bmode = base ? base.defaultModeId : null;
  const colorHex = (name: string): string | null => {
    const v = byName.get(name);
    if (!v || !bmode) return null;
    const val = v.valuesByMode[bmode] as RGBA | undefined;
    return val && typeof (val as RGBA).r === 'number' ? rgbToHex(val as RGBA) : null;
  };
  const colorRamp = (pal: string) => {
    const ramp: Record<string, string> = {};
    for (const s of COLOR_STOPS) {
      const hex = colorHex('Colors/' + pal + '/' + s);
      if (!hex) return null;
      ramp[s] = hex;
    }
    return ramp;
  };
  // The colour the user picked, when the file still holds the ramp it produced.
  // Anything else (never applied, or 500 edited by hand) reads the file's 500.
  const seeds = readSeeds(base);
  const pickedHex = (pal: string): string | null => {
    const file500 = colorHex(`Colors/${pal}/500`);
    const seed = seeds[pal];
    return seed && seed.stop500 === file500 ? seed.hex : file500;
  };

  const out: any = {
    structure,
    hasBase: !!base,
    hasLanguage: !!lang,
    // Why nothing can be themed here, shown up front instead of failing at apply time.
    blockedMessage: structure === 'none' ? await noStructureMessage() : null,
    colors: {
      primary:   pickedHex('Primary'),
      secondary: pickedHex('Secondary'),
      tertiary:  pickedHex('Tertiary'),
    },
    ramps: { primary: colorRamp('Primary'), secondary: colorRamp('Secondary'), tertiary: colorRamp('Tertiary') },
    languages: [],
    legacy: null,
  };

  if (structure === 'multilingual' && lang) {
    const famP = byName.get(L_FAM_PRIMARY) || byName.get(L_FAM_LEGACY) || null;
    const famD = byName.get(L_FAM_DISPLAY) || null;
    const str = (v: Variable | null | undefined, modeId: string) => {
      if (!v) return null;
      const val = v.valuesByMode[modeId];
      return typeof val === 'string' ? val : null;
    };
    for (const m of lang.modes) {
      const primary = str(famP, m.modeId);
      const display = str(famD, m.modeId);
      const recP = await resolveCandidates(RECOMMENDED.primary);
      const recD = await resolveCandidates(RECOMMENDED.display);
      out.languages.push({
        id: m.modeId,
        name: m.name,
        script: scriptOf(m.name),
        isDefault: m.modeId === lang.defaultModeId,
        primary, display,
        hasDisplayVariable: !!famD,
        weights: {
          Regular:  str(byName.get(L_W.Regular),  m.modeId),
          Medium:   str(byName.get(L_W.Medium),   m.modeId),
          SemiBold: str(byName.get(L_W.SemiBold), m.modeId),
          Bold:     str(byName.get(L_W.Bold),     m.modeId),
          DisplaySemiBold: str(byName.get(L_W_DISP_DEF),    m.modeId),
          DisplayBold:     str(byName.get(L_W_DISP_STRONG), m.modeId),
        },
        recommended: { primary: recP.resolved, display: recD.resolved,
                       primaryMissing: recP.missing, displayMissing: recD.missing },
        coverage: { primary: await weightCoverage(primary), display: await weightCoverage(display) },
      });
    }
  } else if (structure === 'legacy' && base) {
    const bm = base.defaultModeId;
    const str = (n: string) => {
      const v = byName.get(n); if (!v) return null;
      const val = v.valuesByMode[bm];
      return typeof val === 'string' ? val : null;
    };
    const uiFamily = str(B_FAM_PRIMARY);
    const displayFamily = str(B_FAM_DISPLAY);
    const recP = await resolveCandidates(RECOMMENDED.primary);
    const recD = await resolveCandidates(['Noto Sans Display', 'Noto Sans']);
    out.legacy = {
      uiFamily, displayFamily,
      weights: {
        Regular: str(B_W.Regular), Medium: str(B_W.Medium),
        SemiBold: str(B_W.SemiBold), Bold: str(B_W.Bold),
        DisplaySemiBold: str(B_W_DISP_SEMI), DisplayBold: str(B_W_DISP_BOLD),
      },
      recommended: { primary: recP.resolved, display: recD.resolved,
                     primaryMissing: recP.missing, displayMissing: recD.missing },
      coverage: { primary: await weightCoverage(uiFamily), display: await weightCoverage(displayFamily) },
    };
  }

  // Back-compat for the earlier hosted build's UI, which reads fonts.uiFamily / fonts.displayFamily.
  // A 2.0 sandbox can be live before a user's cached hosted UI is; without this it would
  // show the defaults instead of the file's real fonts.
  const defLang = (out.languages || []).filter((l: any) => l.isDefault)[0]
    || (out.languages || [])[0] || null;
  out.fonts = {
    uiFamily:      out.legacy ? out.legacy.uiFamily      : (defLang ? defLang.primary : null),
    displayFamily: out.legacy ? out.legacy.displayFamily : (defLang ? defLang.display : null),
  };

  return out;
}

/* ---------- apply colours ---------- */

type Ramp = Record<string, string>;
type LabelReport = { updated: number; failed: number; error: string | null };
async function applyColors(palettes: Record<string, Ramp>, picked: Record<string, string>): Promise<{ count: number; labels: LabelReport }> {
  const { base, byName } = await detectStructure();
  if (!base) throw new Error(await noStructureMessage());
  const mode = base.defaultModeId;
  // Every write makes Figma redraw whatever uses that colour, so skip the ones that are already right.
  // Returns 1 when it wrote, so the count reports real changes, not variables visited.
  const write = (v: Variable, hex: string, a: number): number => {
    const now = v.valuesByMode[mode] as RGBA | undefined;
    if (now && typeof now.r === 'number' && rgbToHex(now) === hex.toUpperCase() && (now.a ?? 1) === a) return 0;
    v.setValueForMode(mode, { ...hexToRgb01(hex), a });
    return 1;
  };
  // Source: the exact colour the user picked, kept as its own primitive next to the
  // ramp (Colors/Primary/Source and so on). It isn't in the file until the first Apply.
  // Created here, outside the retry, because createVariable isn't idempotent.
  for (const pal of Object.keys(palettes)) {
    const name = 'Colors/' + pal + '/Source';
    if (picked[pal] && !byName.has(name)) {
      const v = figma.variables.createVariable(name, base, 'COLOR');
      v.description = 'The colour picked in Theme Craft; the ' + pal + ' ramp is generated from it';
      byName.set(name, v);
    }
  }
  let count = 0;
  await withFontLoadRetry(() => {
    count = 0;
    for (const pal of Object.keys(palettes)) {
      const source = picked[pal] && byName.get('Colors/' + pal + '/Source');
      if (source) count += write(source, picked[pal], 1);
      const ramp = palettes[pal];
      for (const s of COLOR_STOPS) {
        const hex = ramp[s];
        if (!hex) continue;
        const solid = byName.get('Colors/' + pal + '/' + s);
        if (solid) count += write(solid, hex, 1);
        const alpha = byName.get('Colors/' + pal + '/' + s + 'A');
        if (alpha) {
          const prev = alpha.valuesByMode[mode] as RGBA | undefined;
          const a = prev && typeof prev.a === 'number' ? prev.a : 1;
          count += write(alpha, hex, a);
        }
      }
    }
  });
  const seeds = readSeeds(base);
  for (const pal of Object.keys(palettes)) {
    if (picked[pal]) seeds[pal] = { hex: picked[pal], stop500: palettes[pal]['500'] };
  }
  base.setPluginData('colorSeeds', JSON.stringify(seeds));
  // The labels are documentation: a problem there must not report the colours as failed,
  // but it is reported, so a page left showing old values doesn't go unnoticed.
  let labels: LabelReport;
  try { labels = await syncColorPage(base, byName); }
  catch (e) { labels = { updated: 0, failed: 0, error: (e as Error).message || String(e) }; }
  return { count, labels };
}

/* ---------- colour page labels ---------- */

// The design system's "Color Styles" page shows every colour as a card ("_Swatch base") with its
// hex typed in as plain text, so it goes stale when the variables change. Rewrite each label from
// the variable its swatch is linked to, and keep the same colour in OKLCH on a line below it.
// The older and the multilingual file build this page the same way.
//
// Where a card already has an OKLCH line, only its text is written: its look belongs to the file.
// A card without one gets a line in the file's smallest label style.
async function syncColorPage(base: VariableCollection, byName: Map<string, Variable>): Promise<LabelReport> {
  const page = figma.root.children.filter(p => /colou?r styles/i.test(p.name))[0];
  if (!page) return { updated: 0, failed: 0, error: null };   // no such page: nothing to keep in step
  await page.loadAsync();

  const byId = new Map<string, Variable>();
  byName.forEach(v => { if (v.variableCollectionId === base.id && v.resolvedType === 'COLOR') byId.set(v.id, v); });
  const small = (await figma.getLocalTextStylesAsync()).filter(s => s.name === 'Label/S/Default')[0];

  const swatchOf = (card: FrameNode) => card.children.filter(n => n.name === 'Swatch')[0] as FrameNode | undefined;
  const paintOf = (card: FrameNode) => {
    const fills = swatchOf(card)?.fills;
    return Array.isArray(fills) && fills[0]?.type === 'SOLID' ? fills[0] as SolidPaint : undefined;
  };
  const varOf = (card: FrameNode) => byId.get(paintOf(card)?.boundVariables?.color?.id || '');

  const cards = page.findAllWithCriteria({ types: ['FRAME'] }).filter(n => n.name === '_Swatch base').map(card => {
    const texts = card.findAllWithCriteria({ types: ['TEXT'] });
    const text = (name: string) => texts.filter(t => t.name === name)[0] as TextNode | undefined;
    return { card, text, hexText: text('Hex'), oklch: text('OKLCH') || texts.filter(t => /^\s*oklch/i.test(t.characters))[0] };
  });

  let updated = 0, failed = 0;
  let firstError: string | null = null;
  for (let i = 0; i < cards.length; i++) {
    // Pause now and then, so Figma and the plugin window don't freeze on a long page.
    if (i && i % 24 === 0) await new Promise<void>(r => setTimeout(r, 0));
    const { card, text, hexText, oklch } = cards[i];
    if (!hexText) continue;

    let v = varOf(card);
    if (!v) {
      // Tertiary 900A ships with its swatch not linked to its variable. Link it the way the
      // cards beside it are, so the colour and its label both follow the palette.
      const beside = card.parent!.children.filter(n => n.type === 'FRAME' && varOf(n as FrameNode))[0] as FrameNode | undefined;
      const paint = beside && paintOf(beside);
      const target = beside && byName.get(varOf(beside)!.name.replace(/[^/]+$/, text('Number')?.characters || ''));
      if (!paint || !target) continue;
      swatchOf(card)!.fills = [figma.variables.setBoundVariableForPaint(paint, 'color', target)];
      v = target;
    }

    const value = v.valuesByMode[base.defaultModeId] as RGBA;
    if (!value || typeof value.r !== 'number') continue;   // an alias, not a colour of its own
    const alpha = typeof value.a === 'number' ? value.a : 1;
    const hex = rgbToHex(value);
    const hexLabel = hex + (alpha < 1 ? ' ' + Math.round(alpha * 100) + '%' : '');
    const oklchLabel = formatOklch(hex, alpha);

    let added: TextNode | undefined;
    try {
      let changed = false;
      if (hexText.characters !== hexLabel) {
        await withFontLoadRetry(() => { hexText.characters = hexLabel; });
        changed = true;
      }
      let line = oklch;
      if (!line) {
        const copy = added = line = hexText.clone();
        copy.name = 'OKLCH';
        const box = hexText.parent as FrameNode;
        await withFontLoadRetry(async () => {
          box.insertChild(box.children.indexOf(hexText) + 1, copy);
          if (small) await copy.setTextStyleIdAsync(small.id); else copy.fontSize = 11;
        });
      }
      if (line.characters !== oklchLabel) {
        const target = line;
        await withFontLoadRetry(() => { target.characters = oklchLabel; });
        changed = true;
      }
      if (changed) updated++;
    } catch (e) {
      // Usually this label's font isn't available here. The colours themselves are applied, so
      // move on without leaving a half-made line behind, and count it for the report.
      if (added && added.characters !== oklchLabel) added.remove();
      failed++;
      if (!firstError) firstError = (e as Error).message || String(e);
    }
  }
  return { updated, failed, error: firstError };
}

/* ---------- apply typography ---------- */

// Every write makes Figma re-check all the text in the file, which is slow in the full design
// system. So write only the values that really change, and when Figma asks for a missing font,
// retry that one write instead of starting the batch again.
async function writeChanged(v: Variable | null | undefined, modeId: string, value: string): Promise<number> {
  if (!v || v.valuesByMode[modeId] === value) return 0;
  await withFontLoadRetry(() => v.setValueForMode(modeId, value));
  return 1;
}

// Load everything the apply can touch in one go, plus the fonts the file's text styles use,
// so Figma has little left to stop for.
async function preloadFonts(combos: Set<string>) {
  for (const st of await figma.getLocalTextStylesAsync()) combos.add(st.fontName.family + '||' + st.fontName.style);
  await Promise.all(Array.from(combos, key => { const q = key.split('||'); return tryLoad(q[0], q[1]); }));
}

type Weights = { Regular: string; Medium: string; SemiBold: string; Bold: string };
type LangEntry = {
  modeId: string;
  primary: { family: string; weights: Weights };
  display: { family: string; weights: { SemiBold: string; Bold: string } };
};
type TypoPayload = {
  entries?: LangEntry[];                                            // multilingual
  legacy?: { ui: { family: string; weights: Weights };
             display: { family: string; weights: { SemiBold: string; Bold: string } } };
};

async function applyTypography(raw: TypoPayload & { ui?: any; display?: any }) {
  // Back-compat: the earlier hosted build's UI posted the legacy pair unwrapped, as
  // { ui, display }. A 2.0 sandbox can be live before a user's cached hosted UI is,
  // so accept that older shape rather than failing the apply.
  const p: TypoPayload = (!raw.entries && !raw.legacy && raw.ui)
    ? { legacy: { ui: raw.ui, display: raw.display } }
    : raw;

  const { cols, base, lang, byName, structure } = await detectStructure();
  if (structure === 'none') throw new Error(await noStructureMessage());

  // Preload every family/style this apply can touch, plus what is already there.
  const combos = new Set<string>();
  const add = (fam: string, styles: (string | undefined)[]) => {
    for (const s of styles) if (fam && s) combos.add(fam + '||' + s);
  };

  if (structure === 'multilingual' && lang) {
    const entries = (p.entries || []).filter(e => lang.modes.some(m => m.modeId === e.modeId));
    if (!entries.length) throw new Error('No language selected to apply.');

    const famP = byName.get(L_FAM_PRIMARY) || byName.get(L_FAM_LEGACY);
    if (!famP) throw new Error('Language / ' + L_FAM_PRIMARY + ' not found in this file.');
    const famD = byName.get(L_FAM_DISPLAY) || null;

    for (const e of entries) {
      add(e.primary.family, ['Regular','Medium','SemiBold','Bold']);
      add(e.primary.family, Object.keys(e.primary.weights).map(k => (e.primary.weights as any)[k]));
      add(e.display.family, ['Regular','SemiBold','Bold']);
      add(e.display.family, Object.keys(e.display.weights).map(k => (e.display.weights as any)[k]));
      const prevP = famP.valuesByMode[e.modeId];
      if (typeof prevP === 'string') add(prevP, ['Regular','Medium','SemiBold','Bold']);
      const prevD = famD ? famD.valuesByMode[e.modeId] : null;
      if (typeof prevD === 'string') add(prevD, ['Regular','SemiBold','Bold']);
    }
    await preloadFonts(combos);

    // Figma does not reject a weight the font lacks: it quietly draws the nearest style
    // (Anek Odia asked for "Display Bold" draws Anek Odia Bold). So check every family and
    // weight pair this apply changes, before writing anything, and stop with a clear message.
    // A pair the apply leaves as it is isn't checked: refusing for it would block unrelated edits.
    const idx = await fontIndex();
    const strAt = (v: Variable | null | undefined, mode: string) => {
      const x = v ? v.valuesByMode[mode] : undefined;
      return typeof x === 'string' ? x : null;
    };
    const bad: string[] = [];
    for (const e of entries) {
      const langName = (lang.modes.filter(m => m.modeId === e.modeId)[0] || { name: '' }).name;
      // Display sizes use the Display family when the file has one, else the Primary family.
      const curP = strAt(famP, e.modeId);
      const curD = famD ? strAt(famD, e.modeId) : curP;
      const newP = e.primary.family;
      const newD = famD ? e.display.family : newP;
      const lacking = new Map<string, string[]>();
      const check = (family: string, curFamily: string | null, weightVar: Variable | undefined, style: string | undefined) => {
        if (!style) return;
        if (family === curFamily && style === strAt(weightVar, e.modeId)) return;   // unchanged
        const has = idx.get(family);
        if (!has || has.has(style)) return;   // not installed here: can't tell
        const list = lacking.get(family) || [];
        if (list.indexOf(style) < 0) list.push(style);
        lacking.set(family, list);
      };
      check(newP, curP, byName.get(L_W.Regular),  e.primary.weights.Regular);
      check(newP, curP, byName.get(L_W.Medium),   e.primary.weights.Medium);
      check(newP, curP, byName.get(L_W.SemiBold), e.primary.weights.SemiBold);
      check(newP, curP, byName.get(L_W.Bold),     e.primary.weights.Bold);
      check(newD, curD, byName.get(L_W_DISP_DEF),    e.display.weights.SemiBold);
      check(newD, curD, byName.get(L_W_DISP_STRONG), e.display.weights.Bold);
      lacking.forEach((styles, family) => bad.push(langName + ': ' + family + ' has no ' + styles.join(', ')));
    }
    if (bad.length) throw new Error(bad.join('; ') + '. Pick weights that font has.');

    let writes = 0;
    for (const e of entries) {
      const put = async (v: Variable | null | undefined, value: string) => { writes += await writeChanged(v, e.modeId, value); };
      await put(famP, e.primary.family);
      await put(famD, e.display.family);
      await put(byName.get(L_W.Regular),  e.primary.weights.Regular);
      await put(byName.get(L_W.Medium),   e.primary.weights.Medium);
      await put(byName.get(L_W.SemiBold), e.primary.weights.SemiBold);
      await put(byName.get(L_W.Bold),     e.primary.weights.Bold);
      await put(byName.get(L_W_DISP_DEF),    e.display.weights.SemiBold);
      await put(byName.get(L_W_DISP_STRONG), e.display.weights.Bold);
    }
    const names = lang.modes.filter(m => entries.some(e => e.modeId === m.modeId)).map(m => m.name);
    return { structure, languages: names, writes };
  }

  // ---- legacy (Base) ----
  if (!base || !p.legacy) throw new Error('Nothing to apply for this file structure.');
  const bm = base.defaultModeId;
  const primary = byName.get(B_FAM_PRIMARY);
  if (!primary) throw new Error('Base / ' + B_FAM_PRIMARY + ' not found in this file.');

  const lg = p.legacy;
  add(lg.ui.family, ['Regular','Medium','SemiBold','Bold']);
  add(lg.ui.family, Object.keys(lg.ui.weights).map(k => (lg.ui.weights as any)[k]));
  add(lg.display.family, ['Regular','SemiBold','Bold']);
  add(lg.display.family, Object.keys(lg.display.weights).map(k => (lg.display.weights as any)[k]));
  const prev = primary.valuesByMode[bm];
  if (typeof prev === 'string') add(prev, ['Regular','Medium','SemiBold','Bold']);
  await preloadFonts(combos);

  // Figma does not reject a weight the font lacks: it quietly renders the nearest style
  // (Abhaya Libre asked for "Display Bold" draws Abhaya Libre Bold). So check here, and
  // stop with a clear message rather than write a pair that silently shows something else.
  const idx = await fontIndex();
  const lacking = (family: string, styles: string[]) => {
    const has = idx.get(family);
    return has ? styles.filter(st => !has.has(st)) : [];   // not installed here: can't tell
  };
  const bad: string[] = [];
  const uiMissing = lacking(lg.ui.family, Object.keys(lg.ui.weights).map(k => (lg.ui.weights as any)[k]));
  const dispMissing = lacking(lg.display.family, [lg.display.weights.SemiBold, lg.display.weights.Bold]);
  if (uiMissing.length) bad.push(lg.ui.family + ' has no ' + uiMissing.join(', '));
  if (dispMissing.length) bad.push(lg.display.family + ' has no ' + dispMissing.join(', '));
  if (bad.length) throw new Error(bad.join('; ') + '. Pick weights that font has.');

  // The Display family variable is created only when the display font differs (createVariable
  // is not idempotent, so it stays outside the retry block), and is never removed: the Display
  // sizes link to it, and removing it would leave those links pointing at nothing.
  let famDisp = byName.get(B_FAM_DISPLAY) || null;
  const displayDiffers = lg.display.family !== lg.ui.family;
  if (displayDiffers && !famDisp) {
    famDisp = figma.variables.createVariable(B_FAM_DISPLAY, base, 'STRING');
    famDisp.scopes = ['FONT_FAMILY'];
    famDisp.description = 'For Display sizes (set by Theme Craft)';
  }
  const dispVar = famDisp;

  let writes = 0;
  const put = async (v: Variable | null | undefined, value: string) => { writes += await writeChanged(v, bm, value); };
  await put(dispVar, lg.display.family);
  await put(primary, lg.ui.family);
  await put(byName.get(B_W.Regular),  lg.ui.weights.Regular);
  await put(byName.get(B_W.Medium),   lg.ui.weights.Medium);
  await put(byName.get(B_W.SemiBold), lg.ui.weights.SemiBold);
  await put(byName.get(B_W.Bold),     lg.ui.weights.Bold);
  await put(byName.get(B_W_DISP_SEMI), lg.display.weights.SemiBold);
  await put(byName.get(B_W_DISP_BOLD), lg.display.weights.Bold);

  // Link every Display size to the Display family in EVERY mode (Desktop, Tablet, Mobile).
  // Without this a new Display variable reached no text at all, and files the earlier hosted
  // build had linked used it on Desktop only, so Tablet and Mobile drew Display text in the
  // default font while the Display weights (e.g. "Display Bold") were meant for another one.
  const typeCol = cols.filter(c => c.name === 'Type Styles')[0] || null;
  const target = dispVar || primary;
  if (typeCol) {
    const typeVars = await getVarsByName(typeCol.id);
    for (const name of T_DISPLAY_FAMILY) {
      const v = typeVars.get(name);
      if (!v) continue;
      for (const md of typeCol.modes) {
        const cur = v.valuesByMode[md.modeId] as VariableAlias | string | undefined;
        if (cur && typeof cur === 'object' && cur.type === 'VARIABLE_ALIAS' && cur.id === target.id) continue;
        await withFontLoadRetry(() => v.setValueForMode(md.modeId, figma.variables.createVariableAlias(target)));
        writes++;
      }
    }
  }

  return { structure, languages: [], writes };
}

/* ---------- pick colour from selection ---------- */

// Stands in for the screen eyedropper, which Figma's plugin frame doesn't offer: the colour
// comes from the layer the user has selected on the canvas. A fill bound to a variable
// already carries its resolved value, so the paint's colour is the one on screen.
type Picked = { hex: string; alpha: number; layer: string } | { error: string };

function topSolid(paints: ReadonlyArray<Paint> | PluginAPI['mixed'] | undefined): SolidPaint | null {
  if (!paints || paints === figma.mixed) return null;
  const list = paints as ReadonlyArray<Paint>;
  // The last paint in the list is the one drawn on top.
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    if (p.type === 'SOLID' && p.visible !== false) return p;
  }
  return null;
}

function solidOf(node: SceneNode): SolidPaint | null {
  if ('fills' in node) {
    if (node.fills === figma.mixed && node.type === 'TEXT') {
      const seg = node.getStyledTextSegments(['fills'])[0];
      const p = seg && topSolid(seg.fills);
      if (p) return p;
    }
    const p = topSolid(node.fills as ReadonlyArray<Paint> | PluginAPI['mixed']);
    if (p) return p;
  }
  if ('strokes' in node) return topSolid(node.strokes);
  return null;
}

function pickSelectionColor(): Picked {
  const sel = figma.currentPage.selection;
  if (!sel.length) return { error: 'Select a layer on the canvas first, then pick again.' };
  const node = sel[0];
  let found: SceneNode | null = solidOf(node) ? node : null;
  // A group or frame without a fill of its own: use the first layer inside that has one.
  if (!found && 'findOne' in node) found = node.findOne(n => n.visible && !!solidOf(n));
  const paint = found && solidOf(found);
  if (!found || !paint) {
    return { error: 'The selected layer has no solid fill. Gradients and images can\u2019t be picked.' };
  }
  return { hex: rgbToHex(paint.color), alpha: paint.opacity ?? 1, layer: found.name };
}

/* ---------- message routing ---------- */

figma.ui.onmessage = async (msg: { type: string; payload?: any }) => {
  switch (msg.type) {
    case 'ready':
    case 'refresh': {
      const state = await readState();
      const tourSeen = !!(await figma.clientStorage.getAsync('tourSeen'));
      figma.ui.postMessage({ type: 'state', editor: figma.editorType, tourSeen, ...state });
      return;
    }

    case 'tour-seen':
      await figma.clientStorage.setAsync('tourSeen', true);
      return;

    case 'list-fonts': {
      const idx = await fontIndex();
      const families = Array.from(idx, ([family, styles]) => ({ family, styles: Array.from(styles) }));
      figma.ui.postMessage({ type: 'fonts', families });
      return;
    }

    case 'apply-colors': {
      try {
        const r = await applyColors(msg.payload?.palettes ?? {}, msg.payload?.picked ?? {});
        figma.notify(r.count ? 'Colours applied: ' + r.count + ' variables updated' : 'Colours already up to date');
        figma.ui.postMessage({ type: 'apply-done', kind: 'colors', count: r.count, labels: r.labels });
      } catch (e) {
        figma.notify('Could not apply colours: ' + (e as Error).message, { error: true });
        figma.ui.postMessage({ type: 'apply-error', kind: 'colors', message: (e as Error).message });
      }
      return;
    }

    case 'apply-typography': {
      try {
        const r = await applyTypography(msg.payload as TypoPayload);
        const label = r.structure === 'multilingual'
          ? (r.languages.length > 2 ? r.languages.length + ' languages' : r.languages.join(' + '))
          : 'typography';
        figma.notify(r.writes ? 'Applied ' + label : 'Typography already up to date');
        figma.ui.postMessage({ type: 'apply-done', kind: 'typography', ...r });
      } catch (e) {
        figma.notify('Could not apply typography: ' + (e as Error).message, { error: true });
        figma.ui.postMessage({ type: 'apply-error', kind: 'typography', message: (e as Error).message });
      }
      return;
    }

    case 'pick-selection-color': {
      let r: Picked;
      try { r = pickSelectionColor(); }
      catch (e) { r = { error: 'Could not read the selected layer\u2019s colour.' }; }
      figma.ui.postMessage({ type: 'selection-color', ...r });
      return;
    }

    case 'open-url': {
      // Only the UX4G website, so a message can't open arbitrary links.
      const url = String(msg.url || '');
      if (/^https:\/\/(www\.)?ux4g\.gov\.in\//.test(url)) figma.openExternal(url);
      return;
    }

    case 'close':
      figma.closePlugin();
      return;
  }
};
