export type WeightKey = 'Regular' | 'Medium' | 'SemiBold' | 'Bold';
export type FontEntry = {
  name: string;            // label shown in the picker
  cssFamily: string;       // for the web preview specimen
  weights: Record<WeightKey, boolean>;
  // The exact Figma style string for each weight token (e.g. Inter → "Semi Bold").
  // Absent for the static browser-demo catalogue (token name is used as the style there).
  styles?: Partial<Record<WeightKey, string>>;
  // The family name to actually write to Figma variables; defaults to `name`.
  // Differs for the synthesised "Noto Sans Display" entry (writes family "Noto Sans"), the
  // relabelled separate Noto Sans Display family, and file fonts that aren't installed.
  figmaFamily?: string;
  // The file's font isn't installed on this computer: labelled so, with a warning under the picker.
  missing?: boolean;
};

const ALL = { Regular: true, Medium: true, SemiBold: true, Bold: true };
const NO_SEMI = { Regular: true, Medium: true, SemiBold: false, Bold: true };
const NO_MEDIUM = { Regular: true, Medium: false, SemiBold: true, Bold: true };
const REG_BOLD = { Regular: true, Medium: false, SemiBold: false, Bold: true };

export const UI_FONTS: FontEntry[] = [
  { name: 'Noto Sans',          cssFamily: '"Noto Sans", sans-serif',           weights: ALL },
  { name: 'Inter',              cssFamily: 'Inter, sans-serif',                  weights: ALL },
  { name: 'Roboto',             cssFamily: 'Roboto, sans-serif',                 weights: NO_SEMI },
  { name: 'Open Sans',          cssFamily: '"Open Sans", sans-serif',           weights: ALL },
  { name: 'Source Sans 3',      cssFamily: '"Source Sans 3", sans-serif',       weights: ALL },
  { name: 'IBM Plex Sans',      cssFamily: '"IBM Plex Sans", sans-serif',       weights: ALL },
  { name: 'DM Sans',            cssFamily: '"DM Sans", sans-serif',             weights: NO_SEMI },
  { name: 'Poppins',            cssFamily: 'Poppins, sans-serif',                weights: ALL },
  { name: 'Nunito Sans',        cssFamily: '"Nunito Sans", sans-serif',         weights: NO_MEDIUM },
  { name: 'Plus Jakarta Sans',  cssFamily: '"Plus Jakarta Sans", sans-serif',   weights: ALL },
  { name: 'Work Sans',          cssFamily: '"Work Sans", sans-serif',           weights: ALL },
  { name: 'Manrope',            cssFamily: 'Manrope, sans-serif',                weights: ALL },
  { name: 'Public Sans',        cssFamily: '"Public Sans", sans-serif',         weights: ALL },
  { name: 'Figtree',            cssFamily: 'Figtree, sans-serif',                weights: ALL }
];

// Display fonts — display-optimised variants + the regular UI fonts (so user can pick any)
// Noto Sans Display is the UX4G default
export const DISPLAY_FONTS: FontEntry[] = [
  { name: 'Noto Sans Display',  cssFamily: '"Noto Sans Display", "Noto Sans", sans-serif', weights: ALL },
  { name: 'Playfair Display',   cssFamily: '"Playfair Display", serif',                     weights: NO_SEMI },
  { name: 'DM Serif Display',   cssFamily: '"DM Serif Display", serif',                     weights: REG_BOLD },
  ...UI_FONTS
];

// The UX4G weight ladder, lightest to heaviest.
export const WEIGHT_LADDER: WeightKey[] = ['Regular', 'Medium', 'SemiBold', 'Bold'];

// When a font lacks a tier, the nearest weight it has stands in: one step down first, then one
// step up, then further out the same way (two down, two up). With four tiers this never goes
// two steps down while one or two steps up is free; it only does so at the ends of the ladder
// (Bold with no SemiBold falls to Medium). So Regular body text is never promoted to Bold when
// Medium exists, and SemiBold headings take Medium before Bold.
export function nearestWeight(token: WeightKey, has: (w: WeightKey) => boolean): WeightKey | null {
  const i = WEIGHT_LADDER.indexOf(token);
  if (i < 0) return null;
  if (has(token)) return token;
  for (let d = 1; d < WEIGHT_LADDER.length; d++) {
    const down = WEIGHT_LADDER[i - d], up = WEIGHT_LADDER[i + d];
    if (down && has(down)) return down;
    if (up && has(up)) return up;
  }
  return null;
}

// Helper: resolve a UX4G weight token to a CSS style string for a given font.
// Returns { style, fallback } where fallback is true if the font doesn't have the requested weight.
export function resolveWeight(font: FontEntry, token: WeightKey): { style: string; fallback: boolean } {
  if (font.weights[token]) return { style: token, fallback: false };
  const near = nearestWeight(token, w => !!font.weights[w]);
  return { style: near || 'Regular', fallback: true };
}

// Returns the list of available weights on a font (in conventional order)
export function availableWeights(font: FontEntry): WeightKey[] {
  return (['Regular','Medium','SemiBold','Bold'] as WeightKey[]).filter(w => font.weights[w]);
}

/* ----------------------------------------------------------------------------
 * Matching our weight tokens to the fonts actually installed in Figma.
 *
 * In the real plugin the sandbox sends `figma.listAvailableFontsAsync()` back to
 * the UI as `{ family, styles[] }[]` (see plugin/code.ts → 'list-fonts'). These
 * helpers turn each family's raw style names into our Regular/Medium/SemiBold/Bold
 * token map, so the UI only ever offers weights that genuinely exist for the font.
 * The demo can't reach the Figma API, so it falls back to the static catalogues
 * above — but the matching logic itself is shared and unit-testable.
 * --------------------------------------------------------------------------- */

// Normalise a Figma style string ("Semi Bold", "DemiBold", "Book"…) to one of our
// base weight tokens, or null for styles we don't map (Italic, Thin, Black, …).
export function figmaStyleToWeight(style: string): WeightKey | null {
  const lower = style.toLowerCase();
  if (/italic|oblique/.test(lower)) return null;                      // upright styles only
  if (/condensed|expanded|display|narrow|wide/.test(lower)) return null; // plain weights only — no width/optical variants
  const s = lower.replace(/[\s_-]/g, '');
  if (s === 'semibold' || s === 'demibold') return 'SemiBold';
  if (s === 'medium') return 'Medium';
  if (s === 'bold') return 'Bold';
  if (s === 'regular' || s === 'normal' || s === 'book') return 'Regular';
  return null;
}

// Collapse a family's available Figma styles into our weight-availability map.
export function weightsFromFigmaStyles(styles: string[]): Record<WeightKey, boolean> {
  const out: Record<WeightKey, boolean> = { Regular: false, Medium: false, SemiBold: false, Bold: false };
  for (const style of styles) {
    const w = figmaStyleToWeight(style);
    if (w) out[w] = true;
  }
  return out;
}

// Pick the exact Figma style string for each weight token (first non-italic match).
export function styleMapFromFigmaStyles(styles: string[]): Partial<Record<WeightKey, string>> {
  const out: Partial<Record<WeightKey, string>> = {};
  for (const s of styles) { const t = figmaStyleToWeight(s); if (t && !out[t]) out[t] = s; }
  return out;
}

// Build a FontEntry from a Figma family + its styles. `cssFamily` lets the demo/web
// preview still render something; the plugin writes the real family + exact style strings.
export function fontEntryFromFigma(family: string, styles: string[]): FontEntry {
  return {
    name: family,
    cssFamily: `"${family}", sans-serif`,
    weights: weightsFromFigmaStyles(styles),
    styles: styleMapFromFigmaStyles(styles),
  };
}

// The exact Figma style string for a (resolved) weight token on a font; falls back to
// the token name for the static browser catalogue.
export function exactStyle(font: FontEntry, token: WeightKey): string {
  return (font.styles && font.styles[token]) || token;
}

// Turn the sandbox's `list-fonts` reply into the UI + display picker catalogues.
export function buildFontCatalogue(
  families: { family: string; styles: string[] }[]
): { ui: FontEntry[]; display: FontEntry[] } {
  const entries = families
    .map(f => fontEntryFromFigma(f.family, f.styles))
    .filter(e => e.weights.Regular)                 // needs a usable body weight
    .sort((a, b) => a.name.localeCompare(b.name));

  // Synthesised UX4G display default: family "Noto Sans" using its Display optical styles.
  const notoDisplay: FontEntry = {
    name: 'Noto Sans Display',
    cssFamily: '"Noto Sans Display", "Noto Sans", sans-serif',
    weights: { Regular: true, Medium: true, SemiBold: true, Bold: true },
    styles: { Regular: 'Display Regular', Medium: 'Display Medium', SemiBold: 'Display SemiBold', Bold: 'Display Bold' },
    figmaFamily: 'Noto Sans',
  };
  const hasNoto = entries.some(e => e.name === 'Noto Sans');
  // Some machines also have the separate "Noto Sans Display" family installed. Listed as is it
  // would be a second "Noto Sans Display" that writes a different family, so label it apart.
  const display = hasNoto
    ? [notoDisplay, ...entries.map(e => e.name === notoDisplay.name
        ? { ...e, name: 'Noto Sans Display (separate font)', figmaFamily: e.name }
        : e)]
    : entries;
  return { ui: entries, display };
}

// A font the file uses that the picker can't offer as is: not installed on this computer, or
// installed without a "Regular" style. Without an entry of its own the picker would fall back
// to Noto Sans, and the next apply would overwrite the file's font. Its weights are the exact
// styles the file holds, so applying without touching it writes back what is already there.
export function fileFontEntry(
  family: string,
  fileStyles: Partial<Record<WeightKey, string | null | undefined>>,
  installedStyles: string[] | null
): FontEntry {
  const styles: Partial<Record<WeightKey, string>> = {};
  const weights: Record<WeightKey, boolean> = { Regular: false, Medium: false, SemiBold: false, Bold: false };
  const fromFigma = installedStyles ? styleMapFromFigmaStyles(installedStyles) : {};
  for (const k of ['Regular', 'Medium', 'SemiBold', 'Bold'] as WeightKey[]) {
    const v = fileStyles[k] || fromFigma[k];
    if (v) { styles[k] = v; weights[k] = true; }
  }
  return {
    name: family + (installedStyles ? '' : ' (not installed)'),
    cssFamily: `"${family}", sans-serif`,
    weights, styles, figmaFamily: family,
    missing: !installedStyles,
  };
}

export type WeightToken = 'Regular' | 'Medium' | 'SemiBold' | 'Bold' | 'DisplaySemiBold' | 'DisplayBold';

export const WEIGHT_TOKENS: WeightToken[] = [
  'Regular', 'Medium', 'SemiBold', 'Bold', 'DisplaySemiBold', 'DisplayBold'
];

export function autoMapWeight(token: WeightToken): string {
  // Mock auto-map result — in a real plugin this queries figma.listAvailableFontsAsync()
  switch (token) {
    case 'Regular':         return 'Regular';
    case 'Medium':          return 'Medium';
    case 'SemiBold':        return 'SemiBold';
    case 'Bold':            return 'Bold';
    case 'DisplaySemiBold': return 'SemiBold (fallback)';
    case 'DisplayBold':     return 'Bold (fallback)';
  }
}

export const SCALE_FAMILIES = ['Display', 'Heading', 'Title', 'Body', 'Label'] as const;
export type ScaleFamily = typeof SCALE_FAMILIES[number];

export type ScaleRow = { name: string; size: number; lh: number; weight: string; cssWeight: number; sample: string };

// Mirrors the UX4G Design System 3.0 text styles verbatim (size / line-height /
// default weight). Display uses Noto Sans Display; the rest use Noto Sans. The
// "Default" weight is shown — each style also has a Strong (Bold) variant.
export const SCALE_ROWS: Record<ScaleFamily, ScaleRow[]> = {
  Display: [
    { name: 'Display/L',   size: 60, lh: 80, weight: 'SemiBold', cssWeight: 600, sample: 'Headline' },
    { name: 'Display/M',   size: 52, lh: 72, weight: 'SemiBold', cssWeight: 600, sample: 'Big heading' },
    { name: 'Display/S',   size: 40, lh: 52, weight: 'SemiBold', cssWeight: 600, sample: 'Hero heading' },
    { name: 'Display/XS',  size: 36, lh: 44, weight: 'SemiBold', cssWeight: 600, sample: 'Display heading' }
  ],
  Heading: [
    { name: 'Heading/XXL', size: 40, lh: 44, weight: 'SemiBold', cssWeight: 600, sample: 'Page hero' },
    { name: 'Heading/XL',  size: 32, lh: 36, weight: 'SemiBold', cssWeight: 600, sample: 'Page title' },
    { name: 'Heading/L',   size: 28, lh: 32, weight: 'SemiBold', cssWeight: 600, sample: 'Section heading' },
    { name: 'Heading/M',   size: 24, lh: 28, weight: 'SemiBold', cssWeight: 600, sample: 'Subsection heading' },
    { name: 'Heading/S',   size: 20, lh: 24, weight: 'SemiBold', cssWeight: 600, sample: 'Card heading' },
    { name: 'Heading/XS',  size: 16, lh: 20, weight: 'SemiBold', cssWeight: 600, sample: 'Group heading' },
    { name: 'Heading/XXS', size: 14, lh: 16, weight: 'SemiBold', cssWeight: 600, sample: 'Minor heading' }
  ],
  Title: [
    { name: 'Title/L',     size: 24, lh: 28, weight: 'SemiBold', cssWeight: 600, sample: 'Component title' },
    { name: 'Title/M',     size: 20, lh: 24, weight: 'SemiBold', cssWeight: 600, sample: 'Panel title' },
    { name: 'Title/S',     size: 16, lh: 20, weight: 'SemiBold', cssWeight: 600, sample: 'Subsection title' }
  ],
  Body: [
    { name: 'Body/L',      size: 18, lh: 24, weight: 'Regular',  cssWeight: 400, sample: 'Long-form paragraph body text.' },
    { name: 'Body/M',      size: 16, lh: 24, weight: 'Regular',  cssWeight: 400, sample: 'Default paragraph copy.' },
    { name: 'Body/S',      size: 14, lh: 20, weight: 'Regular',  cssWeight: 400, sample: 'Secondary supporting text.' },
    { name: 'Body/XS',     size: 12, lh: 16, weight: 'Regular',  cssWeight: 400, sample: 'Caption and helper text.' }
  ],
  Label: [
    { name: 'Label/XL',    size: 16, lh: 20, weight: 'Medium',   cssWeight: 500, sample: 'Large button text' },
    { name: 'Label/L',     size: 14, lh: 18, weight: 'Medium',   cssWeight: 500, sample: 'Form label / button' },
    { name: 'Label/M',     size: 12, lh: 16, weight: 'Medium',   cssWeight: 500, sample: 'Badge / chip text' },
    { name: 'Label/S',     size: 11, lh: 14, weight: 'Medium',   cssWeight: 500, sample: 'CAPTION · METADATA' }
  ]
};
