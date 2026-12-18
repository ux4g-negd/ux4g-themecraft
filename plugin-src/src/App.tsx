import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { DEFAULTS, DEFAULT_RAMPS } from './lib/templates';
import { UI_FONTS, DISPLAY_FONTS, SCALE_FAMILIES, buildFontCatalogue, fileFontEntry, type ScaleFamily, type FontEntry } from './lib/fonts';
import { generateRamp, isValidHex, normalizeHex, type Ramp } from './lib/ramp';
import { inFigma, postToPlugin, onPluginMessage } from './lib/bridge';
import ColorsTab from './components/ColorsTab';
import TypographyTab from './components/TypographyTab';
import { recommendedFonts, effectiveWeight, weightEditsOf, type LanguageEdit } from './components/LanguageTypography';
import { Icon } from './components/Icon';
import { Button } from './components/Button';
import { SemanticPreviewContent, ComponentPreviewContent, TypeScalePreviewContent } from './components/Previews';
import { ApplySummary, type FontChange, type WeightDetail } from './components/ApplySummary';
import { Tour, type TourStep } from './components/Tour';
import { ColorInfo } from './components/ColorInfo';

const TOUR_SEEN_KEY = 'ux4g_tc_welcome_seen';
// First run = no record in localStorage (guarded — storage can be unavailable in
// some sandboxed contexts). Reopened anytime via the topbar help button.
function readTourSeen(): boolean {
  try { return localStorage.getItem(TOUR_SEEN_KEY) === '1'; } catch { return false; }
}
// Inside Figma the plugin page has no usable localStorage, so the sandbox keeps the
// flag in figma.clientStorage and reports it with the file state on open.
function markTourSeen() {
  if (inFigma()) postToPlugin({ type: 'tour-seen' });
  try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch { /* storage blocked — show again next time */ }
}

// Guided walkthrough — each step spotlights a real element (by its data-tour
// attribute) and switches to the tab that element lives on.
const TOUR_STEPS: TourStep[] = [
  { target: null, tab: 'colors', title: 'Theme Craft 2.0',
    body: "Customise UX4G design system's colours and type styles so they match your own brand or style guide, then apply them straight into the file's Figma variables." },
  { target: 'tabs', tab: 'colors', title: 'Two tabs to work in',
    body: <>Everything lives under <strong>Colours</strong> and <strong>Typography</strong>. Switch between them here at any time.</> },
  { target: 'templates', tab: 'colors', title: 'Start from a template',
    body: 'Jump-start from an official DBIM or UX4G colour palette, or build your own below.' },
  { target: 'primary', tab: 'colors', title: 'Your Primary colour',
    body: <>Pick a brand colour and the full 11-stop ramp (50–950) builds automatically. The <strong>AA</strong> badge marks the first stop that's safe for text on white.</> },
  { target: 'accent', tab: 'colors', title: 'Accent colours',
    body: <>Out of the box, the system's components are themed from your <strong>Primary</strong> alone. But your brand may also have Secondary &amp; Tertiary colours. Add them here so they're available to pick when building with the design system.</> },
  { target: 'suggest', tab: 'colors', title: 'Suggest accents',
    body: <>No accents in mind? <strong>Suggest</strong> generates a coordinated Secondary&nbsp;+&nbsp;Tertiary from your Primary, all on a single colour-wheel harmony.</> },
  { target: 'typography', tab: 'typography', title: 'Default & Display fonts',
    body: <>Your system uses two fonts: a <strong>Default</strong> font for all working text (Heading, Title, Body, Label), and a <strong>Display</strong> font reserved for large headings. Set each one here.</> },
  { target: 'typo-edit-panel', tab: 'typography', title: 'Change fonts & weights',
    body: <>Pick the font to map to from here. Theme Craft fills in each weight (Regular, Medium, SemiBold, Bold) from the styles that font ships.</> },
  { target: 'apply', tab: 'typography', title: 'Review & apply',
    body: 'When you’re ready, this shows a before → after summary of every colour and font change. Nothing is written to your file until you confirm.' },
  { target: 'help', tab: 'typography', title: 'Replay anytime',
    body: 'Reopen this tour whenever you like from here.' },
];

type TabKey = 'colors' | 'typography';
type Toast = { kind: 'success' | 'error'; text: string };
export type SidePreviewType = 'semantic' | 'component' | 'typescale' | null;

function useSafeRamp(hex: string): Ramp | null {
  return useMemo(() => {
    if (!isValidHex(hex)) return null;
    try { return generateRamp(normalizeHex(hex)); } catch { return null; }
  }, [hex]);
}

export default function App() {
  const [tab, setTab] = useState<TabKey>('colors');
  const [colorInfoOpen, setColorInfoOpen] = useState(false);

  // Guided tour — auto-shown on first run, reopenable from the topbar help button.
  const [tourOpen, setTourOpen] = useState(() => !inFigma() && !readTourSeen());
  const [tourStep, setTourStep] = useState(0);
  const startTour = useCallback(() => { setTourStep(0); setTourOpen(true); }, []);
  const closeTour = useCallback(() => { markTourSeen(); setTourOpen(false); }, []);
  const nextStep = useCallback(() => setTourStep(s => Math.min(s + 1, TOUR_STEPS.length - 1)), []);
  const backStep = useCallback(() => setTourStep(s => Math.max(s - 1, 0)), []);
  // Each step lives on a specific tab — switch to it before the spotlight measures.
  useEffect(() => {
    if (tourOpen) setTab(TOUR_STEPS[tourStep].tab);
  }, [tourOpen, tourStep]);
  // The "Change fonts & weights" step needs the Default-font editor revealed so the
  // spotlight has something to land on.
  const tourRevealFont = tourOpen && TOUR_STEPS[tourStep]?.target === 'typo-edit-panel';
  // The "Your Primary colour" step breathes a glow on the swatch's edit icon to
  // hint that you click it to pick a colour.
  const tourPulsePrimaryEdit = tourOpen && TOUR_STEPS[tourStep]?.target === 'primary';

  // Colors state
  const [primaryHex, setPrimaryHex]     = useState(DEFAULTS.primary);
  const [secondaryHex, setSecondaryHex] = useState(DEFAULTS.secondary);
  const [tertiaryHex, setTertiaryHex]   = useState<string>(DEFAULTS.tertiary);
  const [loadedColors, setLoadedColors] = useState({ primary: DEFAULTS.primary, secondary: DEFAULTS.secondary, tertiary: DEFAULTS.tertiary });
  // The file's ACTUAL 11-stop ramps, read on open. Used verbatim for any palette
  // the user hasn't changed, so the plugin never regenerates/alters the official
  // UX4G defaults (or any unchanged custom value). null in the browser demo.
  const [loadedRamps, setLoadedRamps] = useState<{ primary: Ramp | null; secondary: Ramp | null; tertiary: Ramp | null }>(
    { primary: null, secondary: null, tertiary: null });

  // When a DBIM palette is chosen, its exact 11-stop ramp (containing the 5
  // official swatches) overrides the generated Primary ramp. Cleared on any
  // manual Primary edit / reset / non-DBIM template (see ColorsTab).
  const [primaryRampOverride, setPrimaryRampOverride] = useState<Ramp | null>(null);

  const genPrimaryRamp   = useSafeRamp(primaryHex);
  const genSecondaryRamp = useSafeRamp(secondaryHex);
  const genTertiaryRamp  = useSafeRamp(tertiaryHex);
  // Pick a palette's ramp: an UNCHANGED palette uses the file's real ramp; a colour
  // sitting at the UX4G default uses the official ramp verbatim; otherwise generate.
  const isDef = (hex: string, def: string) => isValidHex(hex) && normalizeHex(hex) === normalizeHex(def);
  const officialOrGen = (hex: string, def: string, official: Ramp, gen: Ramp | null) =>
    isDef(hex, def) ? official : gen;
  const primaryRamp   = primaryRampOverride
    ?? (primaryHex !== loadedColors.primary
        ? officialOrGen(primaryHex, DEFAULTS.primary, DEFAULT_RAMPS.primary as Ramp, genPrimaryRamp)
        : (loadedRamps.primary ?? officialOrGen(primaryHex, DEFAULTS.primary, DEFAULT_RAMPS.primary as Ramp, genPrimaryRamp)));
  const secondaryRamp = secondaryHex !== loadedColors.secondary
    ? officialOrGen(secondaryHex, DEFAULTS.secondary, DEFAULT_RAMPS.secondary as Ramp, genSecondaryRamp)
    : (loadedRamps.secondary ?? officialOrGen(secondaryHex, DEFAULTS.secondary, DEFAULT_RAMPS.secondary as Ramp, genSecondaryRamp));
  const tertiaryRamp  = tertiaryHex !== loadedColors.tertiary
    ? officialOrGen(tertiaryHex, DEFAULTS.tertiary, DEFAULT_RAMPS.tertiary as Ramp, genTertiaryRamp)
    : (loadedRamps.tertiary ?? officialOrGen(tertiaryHex, DEFAULTS.tertiary, DEFAULT_RAMPS.tertiary as Ramp, genTertiaryRamp));

  // Typography state
  const [uiFontIdx, setUiFontIdx] = useState(0);
  const [displayFontIdx, setDisplayFontIdx] = useState(0);
  const [loadedFonts, setLoadedFonts] = useState({ ui: 0, display: 0 });
  const [activeFamily, setActiveFamily] = useState<ScaleFamily>('Heading');

  // Fonts available in the Figma file (null in the browser demo → use static catalogue).
  const [figmaFonts, setFigmaFonts] = useState<{ family: string; styles: string[] }[] | null>(null);
  const [loadedFamilies, setLoadedFamilies] = useState<{ ui: string | null; display: string | null }>({ ui: null, display: null });

  const [stateReceived, setStateReceived] = useState(false);
  // Multilingual: the Language collection's modes, and which one is being themed.
  // Which token structure this file uses: 'multilingual' (Language collection),
  // 'legacy' (Base font variables only), or 'none' (neither — usually a consuming file).
  const [structure, setStructure] = useState<'multilingual' | 'legacy' | 'none'>('none');
  const [languages, setLanguages] = useState<any[]>([]);
  const [legacyState, setLegacyState] = useState<any>(null);
  // Per-language edits, keyed by mode id. Only changed languages are written on Apply.
  const [langEdits, setLangEdits] = useState<Record<string, LanguageEdit>>({});
  // Apply progress: the sandbox writes can take a few seconds (font loading), so block + show a spinner.
  const [applying, setApplying] = useState(false);
  // A file with no UX4G variables (usually one that uses the design system as a library):
  // say so up front and keep Apply off, instead of letting the user edit and fail at the end.
  const [blocked, setBlocked] = useState<{ message: string | null; hasBase: boolean }>({ message: null, hasBase: true });
  // Unified "Review & apply" dialog (covers colours + typography).
  const [applyOpen, setApplyOpen] = useState(false);
  // Latest typography payload, reported up from TypographyTab (which owns weight
  // overrides). Held here so we can apply typography even from the Colours tab.
  const typoPayloadRef = useRef<unknown>(null);
  // Older-structure files: weights the user remapped that differ from the file (one review row each).
  const [legacyWeightChanges, setLegacyWeightChanges] = useState<{ ui: WeightDetail[]; display: WeightDetail[] }>({ ui: [], display: [] });
  // Which applies are still in-flight (each gets its own apply-done from the sandbox).
  // errors/notes collect each part's outcome, so one summary is shown once every part is back.
  const pendingApply = useRef<{ colors?: any; ramps?: any; typography?: any; errors?: string[]; notes?: string[]; done?: string[] }>({});
  // The file now holds the ramps just written, so show those instead of the ones read on open.
  const keepAppliedRamps = (r: { primary?: Ramp; secondary?: Ramp; tertiary?: Ramp } | undefined) => {
    if (r) setLoadedRamps(cur => ({
      primary: r.primary ?? cur.primary,
      secondary: r.secondary ?? cur.secondary,
      tertiary: r.tertiary ?? cur.tertiary,
    }));
  };

  const catalogue = useMemo(() => {
    if (!figmaFonts) return { ui: UI_FONTS, display: DISPLAY_FONTS };
    const c = buildFontCatalogue(figmaFonts);
    if (structure !== 'legacy' || !legacyState) return c;
    // Older files: make sure the file's own fonts are in the pickers even when they aren't
    // installed here (or lack a Regular style). Otherwise the picker falls back to Noto Sans and
    // the next apply overwrites the file's font. Added at the end so other indexes don't move.
    const fam = (f: FontEntry) => f.figmaFamily ?? f.name;
    const installed = (family: string) => {
      const hit = figmaFonts.filter(f => f.family === family)[0];
      return hit ? hit.styles : null;
    };
    const w = legacyState.weights || {};
    const ui: string | null = legacyState.uiFamily;
    // A file without a Display variable draws Display text in its default font.
    const disp: string | null = legacyState.displayFamily || legacyState.uiFamily;
    const extraUi = ui && !c.ui.some(f => fam(f) === ui)
      ? [fileFontEntry(ui, { Regular: w.Regular, Medium: w.Medium, SemiBold: w.SemiBold, Bold: w.Bold }, installed(ui))] : [];
    const extraDisplay = disp && !c.display.some(f => fam(f) === disp)
      ? [fileFontEntry(disp, { SemiBold: w.DisplaySemiBold, Bold: w.DisplayBold }, installed(disp))] : [];
    return { ui: c.ui.concat(extraUi), display: c.display.concat(extraDisplay) };
  }, [figmaFonts, structure, legacyState]);
  const uiFonts: FontEntry[] = catalogue.ui;
  const displayFonts: FontEntry[] = catalogue.display;

  // Template modal trigger from topbar
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  // Side preview state
  const [sidePreview, setSidePreview] = useState<SidePreviewType>(null);

  // Toast
  const [toast, setToast] = useState<Toast | null>(null);
  const showToast = useCallback((t: Toast) => setToast(t), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.kind === 'error' ? 7000 : 2800);
    return () => clearTimeout(id);
  }, [toast]);

  // Once every part of an apply has answered, show one message that says what really happened.
  const finishApplyIfDone = useCallback(() => {
    const pend = pendingApply.current;
    if (pend.colors || pend.typography) return;
    const done = pend.done || [], errors = pend.errors || [], notes = pend.notes || [];
    pendingApply.current = {};
    setApplying(false);
    if (!done.length && !errors.length) return;
    if (errors.length) {
      const ok = done.length ? done.join(' and ') + ' applied. ' : '';
      showToast({ kind: 'error', text: ok + errors.join('. ') });
    } else if (notes.length) {
      showToast({ kind: 'error', text: done.join(' and ') + ' applied, but ' + notes.join('; ') + '.' });
    } else {
      showToast({ kind: 'success', text: 'Changes applied to file' });
    }
  }, [showToast]);

  // When running inside Figma: read the file's current values + fonts on open.
  useEffect(() => {
    if (!inFigma()) return;
    const off = onPluginMessage((m) => {
      if (m.type === 'state') {
        if (!m.tourSeen) setTourOpen(true);
        const c = m.colors || {};
        if (c.primary)   setPrimaryHex(c.primary);
        if (c.secondary) setSecondaryHex(c.secondary);
        if (c.tertiary)  setTertiaryHex(c.tertiary);
        setLoadedColors({
          primary:   c.primary   || DEFAULTS.primary,
          secondary: c.secondary || DEFAULTS.secondary,
          tertiary:  c.tertiary  || DEFAULTS.tertiary,
        });
        const r = m.ramps || {};
        setLoadedRamps({ primary: r.primary || null, secondary: r.secondary || null, tertiary: r.tertiary || null });
        setLoadedFamilies({ ui: (m.fonts && m.fonts.uiFamily) || null, display: (m.fonts && m.fonts.displayFamily) || null });
        if (m.structure) setStructure(m.structure);
        setBlocked({ message: m.blockedMessage || null, hasBase: m.hasBase !== false });
        if (Array.isArray(m.languages)) setLanguages(m.languages);
        if (m.legacy !== undefined) setLegacyState(m.legacy);
        setLangEdits({});
        setStateReceived(true);
      } else if (m.type === 'fonts') {
        setFigmaFonts(Array.isArray(m.families) ? m.families : []);
      } else if (m.type === 'apply-done') {
        const pend = pendingApply.current;
        // A late reply to an apply that was already wrapped up (e.g. after the time-out) still
        // updates the saved values below, but must not show a second message.
        const wasPending = m.kind === 'typography' ? !!pend.typography : !!pend.colors;
        if (wasPending) (pend.done = pend.done || []).push(m.kind === 'typography' ? 'Typography' : 'Colours');
        if (m.kind === 'colors' && m.labels && (m.labels.failed > 0 || m.labels.error)) {
          (pend.notes = pend.notes || []).push(m.labels.failed > 0
            ? m.labels.failed + ' swatch label' + (m.labels.failed === 1 ? '' : 's') + ' on the Color Styles page could not be updated'
              + (m.labels.error ? ' (' + m.labels.error + ')' : '')
            : 'the Color Styles page labels could not be updated (' + m.labels.error + ')');
        }
        if (m.kind === 'typography') {
          if (pend.typography && pend.typography.langEdits) { setLangEdits({}); postToPlugin({ type: 'refresh' }); }
          // Re-read the file so its new weights become the baseline and the change clears.
          else if (pend.typography) { setLoadedFonts(pend.typography); postToPlugin({ type: 'refresh' }); }
          delete pend.typography;
        }
        else { if (pend.colors) { setLoadedColors(pend.colors); keepAppliedRamps(pend.ramps); } delete pend.colors; delete pend.ramps; }
        if (wasPending) finishApplyIfDone();
      } else if (m.type === 'apply-error') {
        // Only the part that failed is dropped; the other part may still be running, and when
        // it succeeds its changes must clear from the count like any successful apply.
        const pend = pendingApply.current;
        const label = m.kind === 'typography' ? 'Typography' : 'Colours';
        if (m.kind === 'typography') delete pend.typography; else { delete pend.colors; delete pend.ramps; }
        (pend.errors = pend.errors || []).push(label + ' not applied: ' + (m.message || 'unknown error'));
        finishApplyIfDone();
      }
    });
    postToPlugin({ type: 'ready' });
    postToPlugin({ type: 'list-fonts' });
    return off;
  }, [showToast, finishApplyIfDone]);

  // Safety net: never leave the overlay stuck if the sandbox doesn't reply. A big file can
  // honestly need a minute, so wait longer than that. What was sent stays in pendingApply,
  // so a late reply still updates the screen.
  useEffect(() => {
    if (!applying) return;
    const id = setTimeout(() => {
      pendingApply.current = {};
      setApplying(false);
      showToast({ kind: 'error', text: 'Figma is taking too long. Check the file, then try again' });
    }, 120000);
    return () => clearTimeout(id);
  }, [applying, showToast]);

  const famOf = (f: FontEntry) => f.figmaFamily ?? f.name;
  // Review label: the picker's name, plus the family written when the two differ in a way that
  // matters (the separate Noto Sans Display font), so two different fonts never read as one.
  const fontLabel = (f: FontEntry | undefined) => !f ? '\u2014'
    : (f.figmaFamily && f.figmaFamily !== f.name && !f.name.startsWith(f.figmaFamily + ' (') && f.name !== 'Noto Sans Display'
        ? f.name + ' (' + f.figmaFamily + ')' : f.name);
  // Canonical UX4G defaults (independent of the alphabetically-sorted catalogue order).
  const canonUiIdx = Math.max(0, uiFonts.findIndex(f => famOf(f) === 'Noto Sans'));
  const canonDisplayIdx = Math.max(0, displayFonts.findIndex(f => f.name === 'Noto Sans Display'));

  // Once the catalogue AND the file's state are both known, select the file's fonts in the pickers.
  const [fontsHydrated, setFontsHydrated] = useState(false);
  useEffect(() => {
    if (fontsHydrated || !figmaFonts || !stateReceived) return;
    let ui = loadedFamilies.ui ? uiFonts.findIndex(f => famOf(f) === loadedFamilies.ui) : -1;
    if (ui < 0) ui = canonUiIdx;
    // No display family: an older file draws Display text in its default font, so start there.
    // (A multilingual file doesn't use this picker for applying.)
    const dispFamily = loadedFamilies.display || (structure === 'legacy' ? loadedFamilies.ui : null);
    let disp = dispFamily ? displayFonts.findIndex(f => famOf(f) === dispFamily) : canonDisplayIdx;
    if (disp < 0) disp = canonDisplayIdx;
    setUiFontIdx(ui); setDisplayFontIdx(disp);
    setLoadedFonts({ ui, display: disp });
    setFontsHydrated(true);
  }, [figmaFonts, stateReceived, loadedFamilies, uiFonts, displayFonts, fontsHydrated, canonUiIdx, canonDisplayIdx, structure]);

  const onLangEdit = useCallback((modeId: string, patch: LanguageEdit) => {
    setLangEdits(prev => ({ ...prev, [modeId]: { ...(prev[modeId] || {}), ...patch } }));
  }, []);
  // Reset picks the UX4G recommended fonts (Noto Sans), whatever the file holds now.
  // A font the file already has needs no edit, so only the differing ones are kept.
  const onResetLanguage = useCallback((modeId: string) => {
    setLangEdits(prev => {
      const next = { ...prev };
      delete next[modeId];
      const l = languages.find(x => x.id === modeId);
      if (!l) return next;
      const rec = recommendedFonts(l);
      const edit: { primary?: string; display?: string } = {};
      if (rec.primary !== l.primary) edit.primary = rec.primary;
      if (l.hasDisplayVariable && rec.display !== l.display) edit.display = rec.display;
      if (edit.primary || edit.display) next[modeId] = edit;
      return next;
    });
  }, [languages]);
  // Per-language typography changes, expanded into review rows. An edit that picks
  // the family already bound is not a change, so it is dropped here and never counted,
  // listed or written.
  // A font and the weights picked for it share one row, so the review lists each
  // font once, with its weight changes underneath.
  const langFontChanges = (languages as any[]).reduce((rows: FontChange[], l: any) => {
    const e = langEdits[l.id];
    if (!e) return rows;
    const pW = weightEditsOf(l, e, 'primary');
    const dW = weightEditsOf(l, e, 'display');
    const pFont = !!e.primary && e.primary !== l.primary;
    const dFont = !!e.display && e.display !== l.display;
    if (pFont || pW.length) {
      rows.push({ name: `${l.name} · Default font`, changed: true,
                  before: l.primary || '—', after: e.primary ?? l.primary ?? '—', details: pW });
    }
    if (dFont || dW.length) {
      const display = l.display ?? l.primary ?? '—';
      rows.push({ name: `${l.name} · Display font`, changed: true,
                  before: display, after: e.display ?? display, details: dW });
    }
    return rows;
  }, []);
  const changedLangIds = new Set(
    (languages as any[])
      .filter((l: any) => {
        const e = langEdits[l.id];
        return !!e && ((!!e.primary && e.primary !== l.primary)
                    || (!!e.display && e.display !== l.display)
                    || weightEditsOf(l, e, 'primary').length > 0
                    || weightEditsOf(l, e, 'display').length > 0);
      })
      .map((l: any) => l.id)
  );
  const anyLangChanged = changedLangIds.size > 0;

  const colorsChanged = {
    primary:   primaryHex   !== loadedColors.primary,
    secondary: secondaryHex !== loadedColors.secondary,
    tertiary:  tertiaryHex  !== loadedColors.tertiary
  };
  const anyColorsChangedRaw = colorsChanged.primary || colorsChanged.secondary || colorsChanged.tertiary;

  const typoChanged = {
    ui:      uiFontIdx !== loadedFonts.ui,
    display: displayFontIdx !== loadedFonts.display,
    weights: legacyWeightChanges.ui.length + legacyWeightChanges.display.length > 0
  };
  // Nothing can be written where the file has no UX4G variables (Base for colours,
  // Base or Language fonts for typography), so edits there are never counted or sent.
  const colorsBlockedMsg = inFigma() && !blocked.hasBase ? blocked.message : null;
  const typoBlockedMsg = inFigma() && stateReceived && structure === 'none' ? blocked.message : null;
  const anyTypoChanged = !typoBlockedMsg && (structure === 'multilingual'
    ? anyLangChanged
    : (typoChanged.ui || typoChanged.display || typoChanged.weights));
  const anyColorsChanged = anyColorsChangedRaw && !colorsBlockedMsg;
  const anyChanged = anyColorsChanged || anyTypoChanged;
  const colorChangeCount = anyColorsChanged ? [colorsChanged.primary, colorsChanged.secondary,
                            colorsChanged.tertiary].filter(Boolean).length : 0;
  const changeCount = colorChangeCount + (!anyTypoChanged ? 0 : structure === 'multilingual'
    ? langFontChanges.length
    : [typoChanged.ui || legacyWeightChanges.ui.length > 0,
       typoChanged.display || legacyWeightChanges.display.length > 0].filter(Boolean).length);

  const uiFont = uiFonts[uiFontIdx] ?? uiFonts[0];
  const displayFont = displayFonts[displayFontIdx] ?? displayFonts[0];

  // Before/after data for the unified review dialog.
  const colorChanges = [
    { name: 'Primary',   changed: colorsChanged.primary,   before: loadedColors.primary,   after: primaryHex },
    { name: 'Secondary', changed: colorsChanged.secondary, before: loadedColors.secondary, after: secondaryHex },
    { name: 'Tertiary',  changed: colorsChanged.tertiary,  before: loadedColors.tertiary,  after: tertiaryHex },
  ];
  const legacyFontChanges = [
    { name: 'Default font', changed: typoChanged.ui || legacyWeightChanges.ui.length > 0,
      before: famOf(uiFonts[loadedFonts.ui] ?? uiFonts[0]), after: famOf(uiFont), details: legacyWeightChanges.ui },
    { name: 'Display font', changed: typoChanged.display || legacyWeightChanges.display.length > 0,
      before: fontLabel(displayFonts[loadedFonts.display] ?? displayFonts[0]), after: fontLabel(displayFont),
      details: legacyWeightChanges.display },
  ];
  const fontChanges = structure === 'multilingual'
    ? (langFontChanges.length
        ? langFontChanges
        : [{ name: 'Typography', changed: false, before: '', after: '' }])
    : legacyFontChanges;

  // Apply EVERYTHING that changed (colours + typography) in one action. Each apply
  // gets its own apply-done; the overlay clears once all of them return.
  const applyAll = useCallback(() => {
    const pend: { colors?: any; ramps?: any; typography?: any } = {};
    if (anyColorsChanged) {
      const palettes: Record<string, Ramp> = {};
      if (colorsChanged.primary   && primaryRamp)   palettes.Primary   = primaryRamp;
      if (colorsChanged.secondary && secondaryRamp) palettes.Secondary = secondaryRamp;
      if (colorsChanged.tertiary  && tertiaryRamp)  palettes.Tertiary  = tertiaryRamp;
      const picked = { Primary: primaryHex, Secondary: secondaryHex, Tertiary: tertiaryHex };
      postToPlugin({ type: 'apply-colors', payload: { palettes, picked } });
      pend.colors = { primary: primaryHex, secondary: secondaryHex, tertiary: tertiaryHex };
      pend.ramps = { primary: palettes.Primary, secondary: palettes.Secondary, tertiary: palettes.Tertiary };
    }
    if (anyTypoChanged) {
      if (structure === 'multilingual') {
        // One entry per CHANGED language, with the same weights its card shows: the ones
        // picked by hand, else the file's own for an unchanged family, else the new family's.
        const idx = figmaFonts || [];
        const entries = languages
          .filter(l => changedLangIds.has(l.id))
          .map(l => {
            const e = langEdits[l.id];
            const primary = e.primary ?? l.primary;
            const display = e.display ?? l.display ?? primary;
            const w = (kind: 'primary' | 'display', t: string) => effectiveWeight(l, e, kind, t, idx);
            return {
              modeId: l.id,
              primary: { family: primary, weights: {
                Regular:  w('primary', 'Regular'),
                Medium:   w('primary', 'Medium'),
                SemiBold: w('primary', 'SemiBold'),
                Bold:     w('primary', 'Bold'),
              } },
              display: { family: display, weights: {
                SemiBold: w('display', 'SemiBold'),
                Bold:     w('display', 'Bold'),
              } },
            };
          });
        postToPlugin({ type: 'apply-typography', payload: { entries } });
        pend.typography = { langEdits };
      } else if (typoPayloadRef.current) {
        postToPlugin({ type: 'apply-typography', payload: { legacy: typoPayloadRef.current } });
        pend.typography = { ui: uiFontIdx, display: displayFontIdx };
      }
    }
    setApplyOpen(false);
    if (inFigma()) { pendingApply.current = pend; setApplying(true); }
    else {
      if (pend.colors) { setLoadedColors(pend.colors); keepAppliedRamps(pend.ramps); }
      if (pend.typography) setLoadedFonts(pend.typography);
      showToast({ kind: 'success', text: 'Changes applied' });
    }
  }, [anyColorsChanged, anyTypoChanged, colorsChanged.primary, colorsChanged.secondary, colorsChanged.tertiary,
      primaryRamp, secondaryRamp, tertiaryRamp, primaryHex, secondaryHex, tertiaryHex, uiFontIdx, displayFontIdx,
      structure, languages, langEdits, figmaFonts, showToast]);

  // Side preview metadata
  const previewMeta: Record<Exclude<SidePreviewType, null>, { title: string; subtitle: string }> = {
    semantic:  { title: 'Semantic Colour Preview', subtitle: 'Read-only · Derived from Primary, updates live' },
    component: { title: 'Component Preview', subtitle: 'UX4G components · Live simulation' },
    typescale: { title: 'Type Scale Preview', subtitle: 'Display · Heading · Title · Body · Label' }
  };

  return (
    <div className="page">
      <div className="plugin" role="application" aria-label="UX4G Theme Craft Plugin">
        <div className="topbar">
          <span className="brand-logo-wrap">
            <svg className="brand-logo-img" width="55" height="15" viewBox="0 0 55 15" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="UX4G">
              <g clipPath="url(#ux4g_logo_clip)">
                <path d="M8.44085 0.43634H12.1774V9.38182C12.1774 10.4454 11.9265 11.3659 11.4247 12.1431C10.9274 12.9159 10.233 13.5136 9.34143 13.9364C8.44983 14.3545 7.41489 14.5636 6.23659 14.5636C5.04928 14.5636 4.00986 14.3545 3.11828 13.9364C2.2267 13.5136 1.53226 12.9159 1.03495 12.1431C0.542116 11.3659 0.2957 10.4454 0.2957 9.38182V0.43634H4.03226V9.05452C4.03226 9.48634 4.12634 9.87268 4.31451 10.2136C4.50269 10.55 4.76255 10.8136 5.09409 11.0045C5.43011 11.1954 5.81093 11.2909 6.23659 11.2909C6.66665 11.2909 7.04751 11.1954 7.37905 11.0045C7.71059 10.8136 7.97045 10.55 8.15863 10.2136C8.34675 9.87268 8.44085 9.48634 8.44085 9.05452V0.43634ZM17.9587 0.43634L20.2168 4.49998H20.3243L22.6092 0.43634H26.7759L22.663 7.41814L26.9372 14.4H22.663L20.3243 10.2545H20.2168L17.878 14.4H13.6307L17.8512 7.41814L13.7651 0.43634H17.9587Z" fill="#6A4EFF"/>
                <path d="M28.2796 12.2182V9.27273L33.8172 0.436393H36.4516V4.36367H34.9462L31.9624 9.16365V9.27273H40.1344V12.2182H28.2796ZM34.9731 14.4V11.3182L35.0538 10.0364V0.436393H38.5484V14.4H34.9731ZM50.6133 5.04548C50.555 4.80458 50.4632 4.59321 50.3377 4.41139C50.2123 4.22503 50.0554 4.06821 49.8673 3.94094C49.6836 3.80912 49.4685 3.7114 49.2221 3.64775C48.9802 3.57958 48.7136 3.54548 48.4224 3.54548C47.7951 3.54548 47.2597 3.69776 46.8162 4.0023C46.3771 4.30685 46.0411 4.74548 45.8081 5.31821C45.5796 5.89094 45.4654 6.58185 45.4654 7.39095C45.4654 8.20911 45.5751 8.90913 45.7947 9.49095C46.0142 10.0728 46.3413 10.5182 46.7759 10.8273C47.2105 11.1364 47.7504 11.2909 48.3955 11.2909C48.9645 11.2909 49.4372 11.2068 49.8135 11.0386C50.1944 10.8705 50.4788 10.6318 50.667 10.3227C50.8552 10.0137 50.9493 9.65001 50.9493 9.23187L51.5944 9.30003H48.4493V6.60003H54.5514V8.53641C54.5514 9.80913 54.2848 10.8978 53.7517 11.8023C53.223 12.7023 52.4927 13.3932 51.5608 13.875C50.6334 14.3523 49.5693 14.5909 48.3686 14.5909C47.029 14.5909 45.8529 14.3023 44.8404 13.725C43.8278 13.1478 43.0371 12.325 42.4681 11.2569C41.9036 10.1887 41.6213 8.91819 41.6213 7.44549C41.6213 6.29091 41.7938 5.26821 42.1388 4.3773C42.4883 3.4864 42.9721 2.73412 43.5904 2.12048C44.2086 1.5023 44.9233 1.03639 45.7342 0.722753C46.5451 0.404574 47.4143 0.245483 48.3418 0.245483C49.1572 0.245483 49.9143 0.363665 50.6133 0.600029C51.3167 0.831845 51.9372 1.16366 52.4748 1.59548C53.0169 2.02276 53.4537 2.52958 53.7853 3.11594C54.1168 3.7023 54.3184 4.34548 54.3902 5.04548H50.6133Z" fill="#A66ACC"/>
              </g>
              <defs>
                <clipPath id="ux4g_logo_clip"><rect width="55" height="15" fill="white"/></clipPath>
              </defs>
            </svg>
            <span className="brand-logo-divider" />
            <span className="brand-product">Theme Craft <span className="brand-version">2.0</span></span>
          </span>
          <button
            type="button"
            className="topbar-help topbar-info"
            onClick={() => setColorInfoOpen(true)}
            title="How colours are made"
            aria-label="How colours are made"
          >
            <Icon name="info" size={18} weight={500} />
          </button>
          <button
            type="button"
            className="topbar-help"
            data-tour="help"
            onClick={startTour}
            title="Take the tour"
            aria-label="Take the tour"
          >
            <Icon name="help" size={18} weight={500} />
          </button>
        </div>
        <div className="tabbar">
          <div className="tabs" role="tablist" data-tour="tabs" data-active={tab}>
            <button
              role="tab"
              aria-selected={tab === 'colors'}
              className={`tab ${tab === 'colors' ? 'active' : ''}`}
              onClick={() => setTab('colors')}
            >Colours</button>
            <button
              role="tab"
              aria-selected={tab === 'typography'}
              className={`tab ${tab === 'typography' ? 'active' : ''}`}
              onClick={() => setTab('typography')}
              data-tour="tab-typography"
            >Typography</button>
          </div>
        </div>

        {/* Both tabs stay mounted, so choices on one tab survive a visit to the other.
            They slide in on a switch; during the tour they only fade, because the tour
            measures its targets right after switching. */}
        <div className={`tab-page ${tourOpen ? '' : 'tab-page--left'}`} style={{ display: tab === 'colors' ? 'contents' : 'none' }}>
          <ColorsTab
            primaryHex={primaryHex} setPrimaryHex={setPrimaryHex}
            pulsePrimaryEdit={tourPulsePrimaryEdit}
            setPrimaryRamp={setPrimaryRampOverride}
            secondaryHex={secondaryHex} setSecondaryHex={setSecondaryHex}
            tertiaryHex={tertiaryHex} setTertiaryHex={setTertiaryHex}
            primaryRamp={primaryRamp}
            secondaryRamp={secondaryRamp}
            tertiaryRamp={tertiaryRamp}
            loaded={loadedColors}
            anyChanged={anyChanged}
            changeCount={changeCount}
            colorsChanged={colorsChanged}
            onToast={showToast}
            onOpenApply={() => setApplyOpen(true)}
            blockedMessage={colorsBlockedMsg}
            templateModalOpen={templateModalOpen}
            onTemplateModalClose={() => setTemplateModalOpen(false)}
            onOpenSidePreview={setSidePreview}
          />
        </div>
        <div className={`tab-page ${tourOpen ? '' : 'tab-page--right'}`} style={{ display: tab === 'typography' ? 'contents' : 'none' }}>
          <TypographyTab
            uiFontIdx={uiFontIdx} setUiFontIdx={setUiFontIdx}
            displayFontIdx={displayFontIdx} setDisplayFontIdx={setDisplayFontIdx}
            loaded={loadedFonts}
            typoChanged={typoChanged}
            anyChanged={anyChanged}
            changeCount={changeCount}
            onToast={showToast}
            onOpenApply={() => setApplyOpen(true)}
            blockedMessage={typoBlockedMsg}
            onPayloadChange={(p) => { typoPayloadRef.current = p; }}
            onWeightChanges={setLegacyWeightChanges}
            tourRevealDefaultFont={tourRevealFont}
            fonts={uiFonts}
            displayFonts={displayFonts}
            defaultUi={canonUiIdx}
            defaultDisplay={canonDisplayIdx}
            activeFamily={activeFamily}
            setActiveFamily={setActiveFamily}
            onOpenSidePreview={setSidePreview}
            structure={structure}
            languages={languages}
            legacyState={legacyState}
            langEdits={langEdits}
            onLangEdit={onLangEdit}
            onResetLanguage={onResetLanguage}
            figmaFamilies={(figmaFonts || []).map(f => f.family).sort()}
            figmaFonts={figmaFonts || []}
          />
        </div>

        {toast && (
          <div className="toast-host">
            <div className={`toast ${toast.kind}`}>
              <Icon name={toast.kind === 'success' ? 'check_circle' : 'error'} size={16} weight={600} filled />
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        {applyOpen && (
          <ApplySummary
            colors={colorChanges}
            anyColor={anyColorsChanged}
            typo={fontChanges}
            anyTypo={anyTypoChanged}
            onCancel={() => setApplyOpen(false)}
            onConfirm={applyAll}
          />
        )}

        {tourOpen && (
          <Tour
            steps={TOUR_STEPS}
            index={tourStep}
            onNext={nextStep}
            onBack={backStep}
            onClose={closeTour}
          />
        )}

        {colorInfoOpen && primaryRamp && (
          <ColorInfo ramp={primaryRamp} picked={primaryHex} onClose={() => setColorInfoOpen(false)} />
        )}

        {applying && (
          <div className="apply-overlay" role="status" aria-live="polite">
            <span className="apply-spinner" />
            <span className="apply-overlay-text">Applying changes…</span>
            <span className="apply-overlay-sub">Large files can take a minute. Don't close the plugin</span>
          </div>
        )}
      </div>

      {/* Side Preview Panel */}
      {sidePreview && (
        <div className="side-preview" role="complementary" aria-label={previewMeta[sidePreview].title}>
          <div className="side-preview-head">
            <div className="side-preview-titles">
              <span className="section-title">{previewMeta[sidePreview].title}</span>
              <span className="t-caption">{previewMeta[sidePreview].subtitle}</span>
            </div>
            <button
              type="button"
              className="modal-x"
              onClick={() => setSidePreview(null)}
              aria-label="Close preview"
              title="Close preview"
            >
              <Icon name="close" size={20} weight={500} />
            </button>
          </div>
          <div className="side-preview-body">
            {sidePreview === 'semantic' && (
              <SemanticPreviewContent ramp={primaryRamp} tertiaryRamp={tertiaryRamp} />
            )}
            {sidePreview === 'component' && (
              <ComponentPreviewContent ramp={primaryRamp} />
            )}
            {sidePreview === 'typescale' && (
              <TypeScalePreviewContent
                uiFont={uiFont}
                displayFont={displayFont}
                activeFamily={activeFamily}
                setActiveFamily={setActiveFamily}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
