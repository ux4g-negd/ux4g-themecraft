import { oklch, formatHex, parse, clampChroma } from 'culori';
import { contrastRatio } from './wcag';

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

// The "600" stop is the primary button fill (white text on it), so it must clear
// WCAG AA (4.5:1) on white. Small margin above 4.5 so it still passes after the
// stop's chroma easing + 6-digit hex quantization.
const AA_ON_WHITE = 4.6;

export function generateRamp(hexInput: string): Ramp {
  const base = oklch(parse(hexInput));
  if (!base) throw new Error(`Invalid hex: ${hexInput}`);

  const baseChroma = base.c ?? 0.1;
  const baseHue = base.h ?? 0;
  const brandL = base.l ?? 0.5;

  // The brand's hue+chroma rendered at a given lightness (gamut-clamped) → hex.
  const colorAt = (l: number): string =>
    (formatHex(clampChroma({ mode: 'oklch', l, c: baseChroma, h: baseHue }, 'oklch')) ?? '#000000');

  // Lightest lightness whose colour still passes AA white-text (contrast rises as L
  // falls, so binary-search the boundary). This is the *minimal* darkening for AA.
  let lo = 0.05, hi = 0.95;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(colorAt(mid), '#FFFFFF') >= AA_ON_WHITE) lo = mid; else hi = mid;
  }
  const lAA = lo;
  // 600 = the brand darkened ONLY as far as needed: if it already passes AA, keep
  // it as-is; otherwise darken to the AA boundary. Clamped to a sane button range.
  const l600 = Math.max(0.30, Math.min(0.62, Math.min(brandL, lAA)));

  // Remap the fixed easing curve so 600 lands at l600, with 50 and 950 anchored —
  // keeps the scale smooth + monotonic while staying anchored to the brand colour.
  const L50 = STOP_LIGHTNESS['50'], L600 = STOP_LIGHTNESS['600'], L950 = STOP_LIGHTNESS['950'];
  const lightnessFor = (stop: Stop): number => {
    const o = STOP_LIGHTNESS[stop];
    return o >= L600
      ? l600 + ((o - L600) / (L50 - L600)) * (L50 - l600)        // 600 → 50  (lighter)
      : L950 + ((o - L950) / (L600 - L950)) * (l600 - L950);     // 950 → 600 (darker)
  };

  const ramp = {} as Ramp;
  for (const stop of STOPS) {
    const l = lightnessFor(stop);
    // Ease chroma down only at the extremes so mid/dark stops stay vivid shades of
    // the brand (not muddy/brown), then gamut-clamp.
    const chromaScale = 1 - Math.abs(l - 0.56) * 0.55;
    const adjusted = clampChroma({ mode: 'oklch', l, c: baseChroma * chromaScale, h: baseHue }, 'oklch');
    ramp[stop] = (formatHex(adjusted) ?? '#000000').toUpperCase();
  }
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
