import { oklch, formatHex, parse, clampChroma } from 'culori';
import { contrastRatio } from './wcag';
import { hexToOklch } from './oklch';

export const STOPS = ['50','100','200','300','400','500','600','700','800','900','950'] as const;
export type Stop = typeof STOPS[number];

const STOP_LIGHTNESS: Record<Stop, number> = {
  '50':  0.975,
  '100': 0.945,
  '200': 0.890,
  '300': 0.810,
  '400': 0.690,
  '500': 0.560,
  '600': 0.460,
  '700': 0.370,
  '800': 0.280,
  '900': 0.200,
  '950': 0.140
};

export type Ramp = Record<Stop, string>;

export function isValidHex(s: string): boolean {
  return /^#?[0-9a-fA-F]{6}$/.test(s.trim());
}

export function normalizeHex(s: string): string {
  const t = s.trim();
  return t.startsWith('#') ? t.toUpperCase() : ('#' + t).toUpperCase();
}

// Reads a colour out of pasted text: "#512EB7", "512eb7", " #512EB7\n", the short "#5E7" form,
// or "#512EB7CC" with alpha. Returns null when the text isn't a hex colour, so the caller can
// let the paste through unchanged.
export function parseHexPaste(text: string): { hex: string; alpha: number | null } | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text.replace(/\s+/g, ''));
  if (!m) return null;
  let h = m[1].toUpperCase();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const alpha = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : null;
  return { hex: '#' + h.slice(0, 6), alpha };
}

// The "600" stop is the primary button fill, so it must reach 4.7:1 with the button's
// text, Colors/Neutral/50 (darker than pure white): WCAG AA (4.5:1) with a margin.
// Both checks measure the final hex, so the result always meets it.
const BUTTON_TEXT = '#FAFAFA';
const AA_MIN = 4.7;
const AA_TARGET = 4.7;

const MAX_CHROMA_SHARE = 0.80;  // most of the available chroma any stop uses
const RAMP_TOP = 0.95;          // lightness of stop 50, so every ramp starts with a light tint
const RAMP_SPREAD = 0.40;       // lightness reach below the seed
const DARKEST_L = 0.22;         // stop 950 reaches at least this dark: deep, but not black
const MIN_DARK_RANGE = 0.30;    // lightness kept below a darkened 600 for 700–950

const linearToSrgb = (c: number): number => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

// OKLCH → sRGB 0..1. Deliberately unclamped: maxChroma finds the gamut boundary by
// watching for channels that leave 0..1.
function oklchToRgb(L: number, C: number, H: number): [number, number, number] {
  const h = H * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    linearToSrgb( 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
  ];
}

const inSrgb = (rgb: number[]): boolean => rgb.every(v => v >= -1e-6 && v <= 1 + 1e-6);

// Largest chroma at this lightness + hue that still fits inside sRGB. Returns lo,
// the last value confirmed inside the gamut.
function maxChroma(L: number, H: number): number {
  if (L <= 0 || L >= 1) return 0;
  let lo = 0, hi = 0.42;
  if (inSrgb(oklchToRgb(L, hi, H))) return hi;
  for (let i = 0; i < 34; i++) {
    const mid = (lo + hi) / 2;
    if (inSrgb(oklchToRgb(L, mid, H))) lo = mid; else hi = mid;
  }
  return lo;
}

const rgbToHex = (rgb: number[]): string =>
  '#' + rgb.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

export function generateRamp(hexInput: string): Ramp {
  const seed = formatHex(parse(hexInput));
  if (!seed) throw new Error(`Invalid hex: ${hexInput}`);
  const { L: seedL, C: seedC, H: hue } = hexToOklch(seed);

  // Chroma is a share of what exists at each lightness, so every stop is in gamut
  // by construction. Every stop keeps the picked colour's own share, so muted picks
  // stay muted and greys stay grey, capped so vivid picks don't reach the edge.
  // Measured inside 0.05–0.95: at pure white or black there is no room for colour at all.
  const seedRoom = maxChroma(Math.min(0.95, Math.max(0.05, seedL)), hue);
  const share = Math.min(MAX_CHROMA_SHARE, seedC / Math.max(seedRoom, 1e-6));
  const colorAt = (l: number): string => rgbToHex(oklchToRgb(l, maxChroma(l, hue) * share, hue));

  // Even lightness ladder from the light tint down to below the seed, always ending
  // near black so light colours still get deep shades.
  const maxL = RAMP_TOP;
  let minL = Math.max(0.05, Math.min(seedL - RAMP_SPREAD, DARKEST_L));
  const stopCount = STOPS.length - 1;
  const index600 = STOPS.indexOf('600');
  const ladder600 = maxL - (maxL - minL) * index600 / stopCount;

  const ramp = {} as Ramp;
  if (contrastRatio(colorAt(ladder600), BUTTON_TEXT) >= AA_MIN) {
    STOPS.forEach((stop, i) => { ramp[stop] = colorAt(maxL - (maxL - minL) * i / stopCount); });
    return ramp;
  }

  // 600 fails AA: darken it only as far as needed (contrast rises as L falls), then
  // re-space the stops evenly on each side of it.
  let lo = 0.05, hi = ladder600;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(colorAt(mid), BUTTON_TEXT) >= AA_TARGET) lo = mid; else hi = mid;
  }
  const l600 = lo;
  minL = Math.max(0.05, Math.min(minL, l600 - MIN_DARK_RANGE));
  STOPS.forEach((stop, i) => {
    ramp[stop] = colorAt(i <= index600
      ? maxL - (maxL - l600) * i / index600
      : l600 - (l600 - minL) * (i - index600) / (stopCount - index600));
  });
  return ramp;
}

// Shortest-arc hue interpolation (degrees).
function lerpHue(a: number, b: number, t: number): number {
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return (((a + d * t) % 360) + 360) % 360;
}

/**
 * Build an 11-stop ramp that contains the official DBIM swatches EXACTLY, so the
 * result is DBIM-compliant. `steps` are the 5 official hexes (dark→light). Each
 * swatch is pinned at the stop whose target lightness is nearest to it (distinct,
 * order-preserving); the remaining stops are interpolated in OKLCH (chroma + hue)
 * at our standard stop lightnesses, extrapolating the ends from the nearest pin.
 */
export function rampFromDbimSteps(steps: string[]): Ramp {
  const stopList = STOPS;
  const lch = steps.map((s) => {
    const o = oklch(parse(s));
    return { l: o?.l ?? 0, c: o?.c ?? 0, h: o?.h ?? 0, hex: normalizeHex(s) };
  }).sort((a, b) => a.l - b.l); // darkest → lightest

  const n = lch.length;
  // Assign each swatch to a stop index (0 = '50' lightest … 10 = '950' darkest),
  // strictly decreasing as swatches get lighter, leaving room for the rest.
  const pinnedHex = new Map<number, string>();
  const pinnedLCH = new Map<number, { c: number; h: number }>();
  let prev = stopList.length;
  for (let i = 0; i < n; i++) {
    let best = 0, bestD = Infinity;
    for (let k = 0; k < stopList.length; k++) {
      const d = Math.abs(STOP_LIGHTNESS[stopList[k]] - lch[i].l);
      if (d < bestD) { bestD = d; best = k; }
    }
    let idx = Math.min(best, prev - 1);   // strictly below the previous pin
    const minIdx = n - 1 - i;             // keep room for the remaining swatches
    if (idx < minIdx) idx = minIdx;
    pinnedHex.set(idx, lch[i].hex);
    pinnedLCH.set(idx, { c: lch[i].c, h: lch[i].h });
    prev = idx;
  }
  const pinIdx = [...pinnedLCH.keys()].sort((a, b) => a - b);

  const ramp = {} as Ramp;
  for (let k = 0; k < stopList.length; k++) {
    const stop = stopList[k];
    const exact = pinnedHex.get(k);
    if (exact) { ramp[stop] = exact; continue; }
    let lo = -1, hi = -1;
    for (const p of pinIdx) { if (p < k) lo = p; else if (hi < 0) hi = p; }
    let c: number, h: number;
    if (lo >= 0 && hi >= 0) {
      const t = (k - lo) / (hi - lo);
      const a = pinnedLCH.get(lo)!, b = pinnedLCH.get(hi)!;
      c = a.c + (b.c - a.c) * t;
      h = lerpHue(a.h, b.h, t);
    } else {
      const src = pinnedLCH.get(lo >= 0 ? lo : hi)!;
      c = src.c; h = src.h;
    }
    const adjusted = clampChroma({ mode: 'oklch', l: STOP_LIGHTNESS[stop], c, h }, 'oklch');
    ramp[stop] = (formatHex(adjusted) ?? '#000000').toUpperCase();
  }
  return ramp;
}

/* ============================================================================
 * Accent-colour harmony engine
 * ----------------------------------------------------------------------------
 * Secondary & Tertiary are ACCENT colours: distinct from Primary but
 * harmonically related to it. Rather than hard-coded hue offsets, candidates
 * are generated from the classic colour-wheel harmony templates (Itten /
 * Adobe Color "harmony rules"), realised in OKLCH so the hue circle is
 * perceptually uniform, then scored with a three-component harmony model
 * (chroma · lightness · hue) inspired by Ou & Luo's two-colour harmony work.
 *   - Itten, "The Art of Colour" — complementary / split / triadic / tetradic
 *   - Ou & Luo (2006), "A colour harmony model for two-colour combinations"
 * ==========================================================================*/

export type HarmonyType =
  | 'Analogous'
  | 'Complementary'
  | 'Split Complementary'
  | 'Triadic'
  | 'Tetradic';

type HarmonyTemplate = {
  type: HarmonyType;
  offsets: number[];   // hue rotations (deg) from Primary that define this harmony
  weight: number;      // intrinsic harmony strength of the template (0–1)
  blurb: string;
};

// Hue rotations measured on the OKLCH hue circle (perceptual), not HSL.
const HARMONY_TEMPLATES: HarmonyTemplate[] = [
  { type: 'Analogous',           offsets: [30, -30],  weight: 0.74, blurb: 'Sits beside Primary on the wheel: subtle, cohesive accent.' },
  { type: 'Complementary',       offsets: [180],      weight: 0.92, blurb: 'Directly opposite Primary: maximum contrast, bold pairing.' },
  { type: 'Split Complementary', offsets: [150, 210], weight: 0.88, blurb: "Either side of Primary's complement: strong but easy to balance." },
  { type: 'Triadic',             offsets: [120, 240], weight: 0.85, blurb: 'Evenly spaced from Primary: vibrant and balanced.' },
  { type: 'Tetradic',            offsets: [90, 270],  weight: 0.78, blurb: 'Square spacing from Primary: rich, expressive accent.' }
];

// Lightness / chroma variants generated at each harmonic hue, giving the
// scorer a pool to choose from. Accent lightness is kept in the usable band.
const LC_VARIANTS: { l: number; cMul: number }[] = [
  { l: 0.58, cMul: 1.00 },
  { l: 0.50, cMul: 1.06 },
  { l: 0.64, cMul: 0.88 }
];

type AltOpts = { l: number; c: number; h: number };
function makeHex(opts: AltOpts): string {
  const clamped = clampChroma({ mode: 'oklch', l: opts.l, c: opts.c, h: ((opts.h % 360) + 360) % 360 }, 'oklch');
  return (formatHex(clamped) ?? '#000000').toUpperCase();
}

// Smallest angular distance between two hues, 0–180.
function hueDelta(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

type ScoredCandidate = {
  hex: string;
  harmony: HarmonyType;
  templateWeight: number;
  l: number;
  c: number;
  h: number;
  dL: number;       // lightness distance from Primary
  dC: number;       // chroma distance from Primary
  contrast: number; // WCAG ratio on white
  score: number;    // base harmony score 0–100
};

// Build the full candidate pool across every harmony template, scored by the
// three-component harmony model (relative to Primary).
function buildPool(primaryHex: string): ScoredCandidate[] {
  const base = oklch(parse(primaryHex));
  if (!base) return [];
  const ph = base.h ?? 0;
  const pl = base.l ?? 0.56;
  const pc = base.c ?? 0.15;
  const accentC = Math.max(0.06, Math.min(0.24, pc));

  const seen = new Set<string>();
  const pool: ScoredCandidate[] = [];

  for (const tpl of HARMONY_TEMPLATES) {
    for (const off of tpl.offsets) {
      for (const v of LC_VARIANTS) {
        const hex = makeHex({ l: v.l, c: accentC * v.cMul, h: ph + off });
        if (seen.has(hex)) continue;
        seen.add(hex);

        // Score against the *realised* (gamut-clamped) colour for accuracy.
        const real = oklch(parse(hex))!;
        const rl = real.l ?? v.l;
        const rc = real.c ?? accentC;
        const rh = real.h ?? ph;

        const dL = Math.abs(rl - pl);
        const dC = Math.abs(rc - pc);

        // Hue effect — intrinsic strength of the harmony template.
        const hHue = tpl.weight;
        // Lightness effect — peaks at a moderate difference (~0.17 in OKLCH);
        // too little reads as muddy, too much breaks the relationship.
        const hLight = clamp01(1 - Math.abs(dL - 0.17) / 0.17);
        // Chroma effect — accent feels "in family" when its chroma is close
        // to Primary's; large mismatches feel disconnected.
        const hChroma = clamp01(1 - dC / 0.15);
        // Accessibility — reward usable contrast on white (1 → 4.5 normalised).
        const contrast = Math.round(contrastRatio(hex, '#FFFFFF') * 10) / 10;
        const hContrast = clamp01((contrast - 1) / (4.5 - 1));

        const score = Math.round(
          100 * (0.45 * hHue + 0.25 * hLight + 0.20 * hChroma + 0.10 * hContrast)
        );

        pool.push({ hex, harmony: tpl.type, templateWeight: tpl.weight, l: rl, c: rc, h: rh, dL, dC, contrast, score });
      }
    }
  }
  return pool;
}

// System-suggested Secondary: best-scoring complement / split-complement —
// the classic strong accent opposite Primary.
export function generateSecondaryFromPrimary(primaryHex: string): string {
  const pool = buildPool(primaryHex)
    .filter(c => c.harmony === 'Complementary' || c.harmony === 'Split Complementary')
    .sort((a, b) => b.score - a.score);
  return pool[0]?.hex ?? primaryHex;
}

// Tertiary: best-scoring triadic / tetradic — a third accent that forms a
// harmonic figure with Primary (and, by construction, the Secondary).
export function generateTertiaryFromPrimary(primaryHex: string): string {
  const pool = buildPool(primaryHex)
    .filter(c => c.harmony === 'Triadic' || c.harmony === 'Tetradic')
    .sort((a, b) => b.score - a.score);
  return pool[0]?.hex ?? primaryHex;
}

/* ====== Coordinated accent pairs (Secondary + Tertiary together) ===========
 * Secondary and Tertiary are generated as a *set* from one harmony scheme, so
 * Primary → Secondary → Tertiary form a genuine figure on the wheel (a triad,
 * tetrad, split-complement, etc.) and the two accents are guaranteed distinct
 * from each other — not just from Primary.
 *
 * "Mood" is the user-facing label; each maps 1:1 to a harmony scheme plus a
 * chroma/lightness character.
 * ==========================================================================*/

export type Mood = 'Calm' | 'Balanced' | 'Bold' | 'Vibrant' | 'Expressive';
export const MOODS_ORDER: Mood[] = ['Calm', 'Balanced', 'Bold', 'Vibrant', 'Expressive'];

type MoodSpec = {
  scheme: HarmonyType;
  secOffset: number;   // Secondary hue rotation from Primary (deg)
  tertOffset: number;  // Tertiary hue rotation from Primary (deg)
  chromaMul: number;   // accent chroma relative to Primary's
  lTarget: number;     // accent lightness target (OKLCH)
  reason: string;
};

const MOOD_SPEC: Record<Mood, MoodSpec> = {
  Calm:       { scheme: 'Analogous',           secOffset: 30,  tertOffset: -30, chromaMul: 0.62, lTarget: 0.58, reason: 'Analogous accents either side of Primary: soft, cohesive, understated.' },
  Balanced:   { scheme: 'Split Complementary', secOffset: 150, tertOffset: 210, chromaMul: 0.95, lTarget: 0.55, reason: "Split-complementary accents flanking Primary's opposite: confident but easy to balance." },
  Bold:       { scheme: 'Complementary',       secOffset: 180, tertOffset: 150, chromaMul: 1.20, lTarget: 0.52, reason: 'Complementary accents opposite Primary: high contrast, strong, decisive.' },
  Vibrant:    { scheme: 'Triadic',             secOffset: 120, tertOffset: 240, chromaMul: 1.25, lTarget: 0.60, reason: 'Triadic accents evenly spaced from Primary: fresh, energetic, lively.' },
  Expressive: { scheme: 'Tetradic',            secOffset: 90,  tertOffset: 270, chromaMul: 1.15, lTarget: 0.56, reason: 'Tetradic accents at square spacing from Primary: rich, varied, artistic.' }
};

export const MOOD_REASONS: Record<Mood, string> =
  Object.fromEntries(MOODS_ORDER.map(m => [m, MOOD_SPEC[m].reason])) as Record<Mood, string>;

export type AccentPair = {
  mood: Mood;
  scheme: HarmonyType;
  secondary: string;
  tertiary: string;
  secondaryContrast: number;
  tertiaryContrast: number;
  secondaryAA: boolean;
  tertiaryAA: boolean;
  reason: string;
};

// Build a single accent at a hue offset; when aaOnly is set, darken until it
// clears WCAG AA (4.5:1) on white, down to a sensible lightness floor.
function buildAccent(ph: number, baseChroma: number, lTarget: number, offset: number, aaOnly: boolean): { hex: string; contrast: number } {
  let l = lTarget;
  let hex = makeHex({ l, c: baseChroma, h: ph + offset });
  let cr = contrastRatio(hex, '#FFFFFF');
  if (aaOnly) {
    while (cr < 4.5 && l > 0.30) {
      l -= 0.025;
      hex = makeHex({ l, c: baseChroma, h: ph + offset });
      cr = contrastRatio(hex, '#FFFFFF');
    }
  }
  return { hex, contrast: Math.round(cr * 10) / 10 };
}

/**
 * Suggest one coordinated Secondary + Tertiary pair per mood (5 total),
 * each derived from a single harmony scheme so the trio is genuinely balanced.
 */
export function suggestAccentPairs(primaryHex: string, opts: { aaOnly?: boolean } = {}): AccentPair[] {
  const base = oklch(parse(primaryHex));
  if (!base) return [];
  const ph = base.h ?? 0;
  const pc = base.c ?? 0.15;
  const aaOnly = !!opts.aaOnly;

  return MOODS_ORDER.map(mood => {
    const spec = MOOD_SPEC[mood];
    const baseChroma = Math.max(0.05, Math.min(0.22, pc * spec.chromaMul));
    const sec = buildAccent(ph, baseChroma, spec.lTarget, spec.secOffset, aaOnly);
    const ter = buildAccent(ph, baseChroma, spec.lTarget, spec.tertOffset, aaOnly);
    return {
      mood,
      scheme: spec.scheme,
      secondary: sec.hex,
      tertiary: ter.hex,
      secondaryContrast: sec.contrast,
      tertiaryContrast: ter.contrast,
      secondaryAA: sec.contrast >= 4.5,
      tertiaryAA: ter.contrast >= 4.5,
      reason: spec.reason
    };
  });
}

/* ====== Scheme accents for curated templates =============================
 * Derives a Secondary + Tertiary pair from a Primary using the SAME harmony
 * math as the Suggest feature, so a template labelled "Triadic" genuinely
 * shows a triadic trio. Monochromatic isn't a Suggest mood, so it has its own
 * same-hue tint logic.
 * ========================================================================*/

export type TemplateScheme = 'Analogous' | 'Complementary' | 'Triadic' | 'Monochromatic';

const SCHEME_TO_MOOD: Record<Exclude<TemplateScheme, 'Monochromatic'>, Mood> = {
  Analogous: 'Calm',        // +30° / −30°
  Complementary: 'Bold',    // +180° / +150°
  Triadic: 'Vibrant'        // +120° / +240°
};

// Monochromatic: two progressively lighter, slightly desaturated tints at the Primary's hue.
function monoAccents(primaryHex: string): { secondary: string; tertiary: string } {
  const base = oklch(parse(primaryHex));
  if (!base) return { secondary: primaryHex, tertiary: primaryHex };
  const h = base.h ?? 0;
  const c = base.c ?? 0.1;
  return {
    secondary: makeHex({ l: 0.62, c: Math.min(0.20, c * 0.90), h }),
    tertiary:  makeHex({ l: 0.80, c: Math.min(0.15, c * 0.70), h })
  };
}

export function schemeAccents(primaryHex: string, scheme: TemplateScheme): { secondary: string; tertiary: string } {
  if (scheme === 'Monochromatic') return monoAccents(primaryHex);
  const mood = SCHEME_TO_MOOD[scheme];
  const pair = suggestAccentPairs(primaryHex).find(p => p.mood === mood);
  return pair
    ? { secondary: pair.secondary, tertiary: pair.tertiary }
    : { secondary: primaryHex, tertiary: primaryHex };
}
