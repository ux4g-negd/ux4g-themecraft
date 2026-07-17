import { schemeAccents, type TemplateScheme } from './ramp';

// DBIM palettes are the 5 official swatches (dark→light) from the DBIM source.
// On apply they expand into an 11-stop ramp that contains all 5 exactly
// (see ramp.ts → rampFromDbimSteps), so the applied Primary ramp is DBIM-compliant.
export type DbimTemplate = { name: string; steps: string[] };
export type CuratedTemplate = { name: string; primaryHex: string; secondaryHex: string; tertiaryHex: string };

// Build a curated template whose Secondary + Tertiary are DERIVED from the
// Primary via our OKLCH harmony math — so the palette truly exhibits the
// harmony its category claims (see ramp.ts → schemeAccents).
function gen(name: string, primaryHex: string, scheme: TemplateScheme): CuratedTemplate {
  const a = schemeAccents(primaryHex, scheme);
  return { name, primaryHex, secondaryHex: a.secondary, tertiaryHex: a.tertiary };
}

export const DBIM: DbimTemplate[] = [
  { name: 'Burgundy',      steps: ['#6C1340', '#A32966', '#DB70A6', '#EBADCC', '#FAEBF2'] },
  { name: 'Purple',        steps: ['#29136C', '#4729A3', '#8B70DB', '#BDADEB', '#EEEBFA'] },
  { name: 'Blue',          steps: ['#162F6A', '#214AAB', '#5279D7', '#A3BBF3', '#D2DFFF'] },
  { name: 'Green',         steps: ['#0F5757', '#2D8686', '#75BDBD', '#A6D9D9', '#D9F2F2'] },
  { name: 'Chrome Yellow', steps: ['#5D3E00', '#916100', '#DDA73A', '#F4D390', '#FFEECC'] },
  { name: 'Cinnamon Red',  steps: ['#771D1D', '#A72626', '#D75151', '#FAAAAA', '#FCDADA'] }
];

// Colour-theory categories, each with 6 palette variations.
// Harmony categories (Analogous, Complementary, Triadic, Monochromatic) derive their
// Secondary + Tertiary from the Primary via our OKLCH harmony math (ramp.ts → schemeAccents),
// so each palette genuinely exhibits its named harmony. Warm / Cold / Neutral are curated
// temperature families (no harmony claim) and keep their hand-picked values.
export type CategoryName = 'Warm' | 'Cold' | 'Monochromatic' | 'Analogous' | 'Complementary' | 'Neutral' | 'Triadic';

export type CuratedCategory = { name: CategoryName; palettes: CuratedTemplate[] };

// Warm palettes — distinctly red/orange/yellow-dominant
// Cold palettes — distinctly blue/teal/cyan-dominant
// Gradient removed per user request — 7 categories
export const CURATED_CATEGORIES: CuratedCategory[] = [
  { name: 'Warm', palettes: [
    { name: 'Sunset',        primaryHex: '#E63946', secondaryHex: '#F77F00', tertiaryHex: '#FCBF49' },
    { name: 'Coral Reef',    primaryHex: '#FF3D5A', secondaryHex: '#FF8C42', tertiaryHex: '#FFE066' },
    { name: 'Autumn Spice',  primaryHex: '#9D2A1B', secondaryHex: '#D7501A', tertiaryHex: '#F2A93B' },
    { name: 'Desert',        primaryHex: '#BC4749', secondaryHex: '#E07A5F', tertiaryHex: '#F2CC8F' },
    { name: 'Brick House',   primaryHex: '#6B0F1A', secondaryHex: '#B91C1C', tertiaryHex: '#F87171' },
    { name: 'Tropical',      primaryHex: '#FF4365', secondaryHex: '#FFA552', tertiaryHex: '#FFD56B' }
  ]},
  { name: 'Cold', palettes: [
    { name: 'Ocean',         primaryHex: '#003F88', secondaryHex: '#00A6FB', tertiaryHex: '#A0E8FF' },
    { name: 'Arctic',        primaryHex: '#1D3557', secondaryHex: '#457B9D', tertiaryHex: '#A8DADC' },
    { name: 'Mint Ice',      primaryHex: '#005F73', secondaryHex: '#0A9396', tertiaryHex: '#94D2BD' },
    { name: 'Twilight Blue', primaryHex: '#22223B', secondaryHex: '#4A4E69', tertiaryHex: '#9A8C98' },
    { name: 'Glacier',       primaryHex: '#0B2545', secondaryHex: '#13315C', tertiaryHex: '#8DA9C4' },
    { name: 'Steel',         primaryHex: '#2B2D42', secondaryHex: '#8D99AE', tertiaryHex: '#EDF2F4' }
  ]},
  { name: 'Monochromatic', palettes: [
    gen('Royal Purple', '#240046', 'Monochromatic'),
    gen('Lavender',     '#9D4EDD', 'Monochromatic'),
    gen('Plum',         '#3C096C', 'Monochromatic'),
    gen('Indigo',       '#10002B', 'Monochromatic'),
    gen('Slate Blue',   '#1B263B', 'Monochromatic'),
    gen('Forest',       '#1A3A1A', 'Monochromatic')
  ]},
  { name: 'Analogous', palettes: [
    gen('Sunset Warm', '#FF6B6B', 'Analogous'),
    gen('Forest',      '#006400', 'Analogous'),
    gen('Ocean Wave',  '#003049', 'Analogous'),
    gen('Berry',       '#4A0E4E', 'Analogous'),
    gen('Earthy',      '#80471C', 'Analogous'),
    gen('Sky',         '#023E8A', 'Analogous')
  ]},
  { name: 'Complementary', palettes: [
    gen('Sunset Sky',    '#FF6B35', 'Complementary'),
    gen('Rose Mint',     '#EF476F', 'Complementary'),
    gen('Citrus Sea',    '#FCBF49', 'Complementary'),
    gen('Coral Teal',    '#FF6B6B', 'Complementary'),
    gen('Forest Berry',  '#2D5016', 'Complementary'),
    gen('Lavender Gold', '#6A0DAD', 'Complementary')
  ]},
  { name: 'Neutral', palettes: [
    { name: 'Slate Sage',    primaryHex: '#3D405B', secondaryHex: '#81B29A', tertiaryHex: '#F4F1DE' },
    { name: 'Stone',         primaryHex: '#757575', secondaryHex: '#BDBDBD', tertiaryHex: '#E5E5E5' },
    { name: 'Sand',          primaryHex: '#756752', secondaryHex: '#D9D2C4', tertiaryHex: '#F5F1E8' },
    { name: 'Pewter',        primaryHex: '#424242', secondaryHex: '#9E9E9E', tertiaryHex: '#E0E0E0' },
    { name: 'Warm Bone',     primaryHex: '#F07167', secondaryHex: '#FED9B7', tertiaryHex: '#FDFCDC' },
    { name: 'Charcoal',      primaryHex: '#1F1F1F', secondaryHex: '#4A4A4A', tertiaryHex: '#B8B8B8' }
  ]},
  { name: 'Triadic', palettes: [
    gen('Primary', '#EF476F', 'Triadic'),
    gen('Rich',    '#553D67', 'Triadic'),
    gen('Vintage', '#832F25', 'Triadic'),
    gen('Vivid',   '#FF477E', 'Triadic'),
    gen('Pop',     '#B5179E', 'Triadic'),
    gen('Bright',  '#E63946', 'Triadic')
  ]}
];

// Flat list (backwards-compat for any other consumer)
export const CURATED: CuratedTemplate[] = CURATED_CATEGORIES.flatMap(c => c.palettes);

// UX4G Base defaults
// Canonical UX4G design-system defaults (what "Reset to UX4G default" restores).
export const DEFAULTS = {
  primary:   '#6A4EFF',
  // Secondary's canonical "main" is its 500 stop. The official gradual ramp
  // (generateRamp('#FFA827'), AA-anchored at 600) lands 500 on #C47D00 — the
  // legacy #FFA827 now lives higher up as a lighter tint. Must equal
  // DEFAULT_RAMPS.secondary['500'] so the file's read-back value sits "at default"
  // (Reset stays inactive on open, and Reset produces a matching seed + ramp).
  secondary: '#C47D00',
  tertiary:  '#A66ACC'
};

// Official UX4G default ramps, read verbatim from the design-system file
// ("UX4G Design System 3.0"). Used as-is for the default colours so the plugin
// never regenerates/alters them (and "Reset to UX4G default" restores them exactly).
export const DEFAULT_RAMPS: Record<'primary' | 'secondary' | 'tertiary', Record<string, string>> = {
  primary:   { '50': '#F2EFFF', '100': '#DCD4FF', '200': '#C0B3FF', '300': '#A391FF', '400': '#8670FF', '500': '#6A4EFF', '600': '#4A2BC2', '700': '#3D239F', '800': '#301C7D', '900': '#24145C', '950': '#1A0E3D' },
  secondary: { '50': '#FFF5EA', '100': '#FFEBD6', '200': '#FFD9AF', '300': '#FFBE6F', '400': '#E89C30', '500': '#C47D00', '600': '#A46800', '700': '#764A00', '800': '#4B2D00', '900': '#281600', '950': '#110700' },
  tertiary:  { '50': '#F6EFFB', '100': '#E9DAF3', '200': '#D9BFEA', '300': '#C8A3E0', '400': '#B686D6', '500': '#A66ACC', '600': '#8E55B3', '700': '#75419A', '800': '#5D2F80', '900': '#462166', '950': '#32174A' },
};
