import { useState, useRef, useEffect, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import {
  type FontEntry, type WeightKey, resolveWeight, availableWeights, exactStyle,
  type ScaleFamily
} from '../lib/fonts';
import { Icon } from './Icon';
import BlockedNotice from './BlockedNotice';
import { Button } from './Button';
import { Tooltip } from './Tooltip';
import { ResetConfirmPopover } from './ColorsTab';
import { TypeScalePreviewContent } from './Previews';
import LanguageTypography, { LegacyStructurePill } from './LanguageTypography';
import type { SidePreviewType } from '../App';
import type { WeightDetail } from './ApplySummary';
import type { LanguageEdit } from './LanguageTypography';

type UiWeightToken = 'Regular' | 'Medium' | 'SemiBold' | 'Bold';
type DisplayWeightToken = 'DisplaySemiBold' | 'DisplayBold';
type AnyWeightToken = UiWeightToken | DisplayWeightToken;

const UI_TOKENS: UiWeightToken[] = ['Regular','Medium','SemiBold','Bold'];
const DISPLAY_TOKENS: DisplayWeightToken[] = ['DisplaySemiBold','DisplayBold'];

function tokenToRequested(token: AnyWeightToken): WeightKey {
  if (token === 'DisplaySemiBold') return 'SemiBold';
  if (token === 'DisplayBold')     return 'Bold';
  return token as WeightKey;
}

// CSS weight for a style, so a pill can render itself in its own weight (a live specimen).
const WEIGHT_CSS: Record<WeightKey, number> = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };

// Friendly label — drop the redundant "Display" prefix inside the Display section.
function tokenLabel(token: AnyWeightToken): string {
  if (token === 'DisplaySemiBold') return 'SemiBold';
  if (token === 'DisplayBold')     return 'Bold';
  return token;
}

type Props = {
  uiFontIdx: number;
  setUiFontIdx: (i: number) => void;
  displayFontIdx: number;
  setDisplayFontIdx: (i: number) => void;
  loaded: { ui: number; display: number };
  typoChanged: { ui: boolean; display: boolean };
  anyChanged: boolean;
  changeCount?: number;   // combined colour + typography change count (for the footer)
  onToast: (t: { kind: 'success' | 'error'; text: string }) => void;
  onOpenApply: () => void;                      // opens the unified App-level dialog
  blockedMessage?: string | null;              // set when this file has nothing Theme Craft can write
  onPayloadChange: (payload: unknown) => void;  // reports the current typography payload up to App
  onWeightChanges?: (changes: { ui: WeightDetail[]; display: WeightDetail[] }) => void; // weights that differ from the file
  tourRevealDefaultFont?: boolean;              // tour: force the Default-font editor open
  fonts: FontEntry[];
  displayFonts: FontEntry[];
  defaultUi: number;        // canonical UX4G UI font index (Noto Sans)
  defaultDisplay: number;   // canonical UX4G display font index (Noto Sans Display)
  activeFamily: ScaleFamily;
  setActiveFamily: (f: ScaleFamily) => void;
  onOpenSidePreview: (t: SidePreviewType) => void;
  // Token structure + multilingual
  structure?: 'multilingual' | 'legacy' | 'none';
  languages?: any[];
  legacyState?: any;
  langEdits?: Record<string, LanguageEdit>;
  onLangEdit?: (modeId: string, patch: LanguageEdit) => void;
  onResetLanguage?: (modeId: string) => void;
  figmaFamilies?: string[];
  figmaFonts?: { family: string; styles: string[] }[];
};

export default function TypographyTab(props: Props) {
  const { uiFontIdx, setUiFontIdx, displayFontIdx, setDisplayFontIdx, loaded, typoChanged, anyChanged, changeCount = 0, onToast, onOpenApply, blockedMessage, onPayloadChange, tourRevealDefaultFont, fonts, displayFonts, defaultUi, defaultDisplay, activeFamily, setActiveFamily, onOpenSidePreview,
    structure = 'none', languages = [], langEdits = {}, onLangEdit, onResetLanguage, figmaFamilies = [], figmaFonts = [] } = props;
  const [showUpdateSteps, setShowUpdateSteps] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  // Manual weight overrides per token (token → chosen style). Cleared when "Reset" clicked.
  const [weightOverrides, setWeightOverrides] = useState<Partial<Record<AnyWeightToken, WeightKey>>>({});
  // Per-section reset confirmation popovers
  const [confirmReset, setConfirmReset] = useState<'ui' | 'display' | null>(null);
  const resetUiRef = useRef<HTMLButtonElement>(null);
  const resetDisplayRef = useRef<HTMLButtonElement>(null);

  const uiFont = fonts[uiFontIdx] ?? fonts[0];
  const displayFont = displayFonts[displayFontIdx] ?? displayFonts[0];

  // A section is "at default" when its font is the UX4G default AND it has no manual weight overrides.
  // "At UX4G default" = the canonical font (not just the file's current value) with no weight overrides.
  const uiIsDefault = uiFontIdx === defaultUi && !UI_TOKENS.some(t => weightOverrides[t]);
  const displayIsDefault = displayFontIdx === defaultDisplay && !DISPLAY_TOKENS.some(t => weightOverrides[t]);

  // Resolve a token to the exact Figma style string for the given font, honouring overrides.
  function styleFor(font: FontEntry, token: AnyWeightToken): string {
    const requested = tokenToRequested(token);
    const resolved: WeightKey = weightOverrides[token] ?? (resolveWeight(font, requested).style as WeightKey);
    return exactStyle(font, resolved);
  }

  // Report the current typography payload up to App (which owns the unified apply).
  // App applies this when the user confirms — even from the Colours tab.
  useEffect(() => {
    onPayloadChange({
      ui: {
        family: uiFont.figmaFamily ?? uiFont.name,
        weights: {
          Regular:  styleFor(uiFont, 'Regular'),
          Medium:   styleFor(uiFont, 'Medium'),
          SemiBold: styleFor(uiFont, 'SemiBold'),
          Bold:     styleFor(uiFont, 'Bold'),
        },
      },
      display: {
        family: displayFont.figmaFamily ?? displayFont.name,
        weights: {
          SemiBold: styleFor(displayFont, 'DisplaySemiBold'),
          Bold:     styleFor(displayFont, 'DisplayBold'),
        },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiFontIdx, displayFontIdx, weightOverrides, uiFont, displayFont]);

  // ---- The file's own weights (older-structure files) ----
  // The weight rows used to show only the automatic pick for the font, never what the file
  // holds, so a file whose Display SemiBold had been mapped to Medium opened showing SemiBold
  // (and the next apply quietly reverted it). Load the file's weights into the rows instead,
  // and measure every change against them.
  const fileState = props.legacyState as { uiFamily?: string | null; displayFamily?: string | null;
    weights?: Record<string, string | null> } | null | undefined;
  const fileW = fileState?.weights ?? null;
  const famOfEntry = (f: FontEntry) => f.figmaFamily ?? f.name;
  const uiIsFileFont = !!fileState && famOfEntry(uiFont) === fileState.uiFamily;
  const displayIsFileFont = !!fileState && famOfEntry(displayFont) === fileState.displayFamily;
  // The weight token whose exact style in this font is the file's style string, if any.
  const keyForStyle = (font: FontEntry, style: string | null | undefined): WeightKey | null =>
    (style && availableWeights(font).find(k => exactStyle(font, k) === style)) || null;

  useEffect(() => {
    if (!fileW) return;
    setWeightOverrides(o => {
      const n = { ...o };
      const load = (font: FontEntry, tokens: AnyWeightToken[], isFileFont: boolean) => {
        if (!isFileFont) return;               // another font chosen: keep the user's own picks
        for (const t of tokens) {
          const k = keyForStyle(font, fileW[t]);
          if (k && k !== resolveWeight(font, tokenToRequested(t)).style) n[t] = k; else delete n[t];
        }
      };
      load(uiFont, UI_TOKENS, uiIsFileFont);
      load(displayFont, DISPLAY_TOKENS, displayIsFileFont);
      return n;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.legacyState, uiFont, displayFont]);

  // A weight that differs from the file is a change of its own: without this, picking a
  // different weight (with the font unchanged) left "Review & apply changes" disabled.
  useEffect(() => {
    if (!props.onWeightChanges) return;
    const check = (font: FontEntry, tokens: AnyWeightToken[], isFileFont: boolean) => {
      const rows: WeightDetail[] = [];
      for (const t of tokens) {
        const after = styleFor(font, t);
        const overridden = weightOverrides[t] !== undefined;
        let before: string;
        let changed: boolean;
        if (fileW) {
          before = fileW[t] ?? '';
          // Same font as the file: any difference is the user's doing, provided the file's
          // style is one this font offers. Another font: the font row already covers the
          // automatic weights, so only weights the user picked by hand are listed.
          changed = after !== before && (overridden || (isFileFont && !!keyForStyle(font, before)));
        } else {
          before = exactStyle(font, resolveWeight(font, tokenToRequested(t)).style as WeightKey);
          changed = overridden && after !== before;
        }
        if (changed) rows.push({ label: tokenLabel(t), before: before || '\u2014', after });
      }
      return rows;
    };
    props.onWeightChanges({
      ui: check(uiFont, UI_TOKENS, uiIsFileFont),
      display: check(displayFont, DISPLAY_TOKENS, displayIsFileFont),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiFontIdx, displayFontIdx, weightOverrides, uiFont, displayFont, props.legacyState]);

  function resetUiFont() {
    setUiFontIdx(defaultUi);
    setWeightOverrides(o => { const n = { ...o }; UI_TOKENS.forEach(t => delete n[t]); return n; });
    setConfirmReset(null);
    onToast({ kind: 'success', text: 'Default font reset to UX4G default' });
  }
  function resetDisplayFont() {
    setDisplayFontIdx(defaultDisplay);
    setWeightOverrides(o => { const n = { ...o }; DISPLAY_TOKENS.forEach(t => delete n[t]); return n; });
    setConfirmReset(null);
    onToast({ kind: 'success', text: 'Display font reset to UX4G default' });
  }

  function setOverride(token: AnyWeightToken, style: WeightKey) {
    setWeightOverrides(o => ({ ...o, [token]: style }));
  }
  function clearOverride(token: AnyWeightToken) {
    setWeightOverrides(o => {
      const n = { ...o };
      delete n[token];
      return n;
    });
  }

  const typeScaleButton = (
    <Button
      size="sm"
      onClick={() => setPreviewOpen(true)}
      iconLeft={<Icon name="format_size" size={14} weight={500} />}
    >
      Type scale preview
    </Button>
  );

  return (
    <>
      {structure !== 'multilingual' && (
        <div className="template-bar" style={{ justifyContent: 'flex-end' }}>
          {typeScaleButton}
        </div>
      )}

      <div
        className={`body${structure === 'multilingual' ? '' : ' body--scroll'}`}
        data-tour="typography"
        style={structure === 'multilingual' ? { overflow: 'hidden' } : undefined}
      >
        {blockedMessage && <BlockedNotice message={blockedMessage} />}
        {structure === 'multilingual' && languages.length > 0 && (
          <>
            <LanguageTypography
              languages={languages as any}
              families={figmaFamilies}
              fontIndex={figmaFonts}
              edits={langEdits}
              onEdit={(id, patch) => onLangEdit && onLangEdit(id, patch)}
              onResetLanguage={(id) => onResetLanguage && onResetLanguage(id)}
              typeScaleButton={typeScaleButton}
            />
          </>
        )}

        {structure === 'legacy' && (
          <>
            <LegacyStructurePill onShowSteps={() => setShowUpdateSteps(v => !v)} />
            {showUpdateSteps && (
              <div className="section" style={{ fontSize: 11 }}>
                <ol style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
                  <li>Duplicate the latest UX4G Design System from the Figma Community.</li>
                  <li>Open Theme Craft in that duplicate and apply your colours and fonts there. It has a Language option for each language.</li>
                  <li>Publish the duplicate as a library.</li>
                  <li>In each product file, swap this design system for the new one (Libraries &rarr; Swap library).</li>
                  <li>Updating this file itself is not possible: its variables are the older kind.</li>
                </ol>
              </div>
            )}
            <div className="section-divider" />
          </>
        )}

        {structure !== 'multilingual' && (
          <>
          <FontBlock
            tour
            forceReveal={tourRevealDefaultFont}
            title="Default Font"
            caption="The system's working text · Heading, Title, Body & Label"
            tooltip="The default font drives every working text style: Heading, Title, Body and Label. It's mapped to the Font Family / Primary variable and used across the system UI."
            isDefault={uiIsDefault}
            resetRef={resetUiRef}
            confirmOpen={confirmReset === 'ui'}
            onToggleReset={() => setConfirmReset(c => c === 'ui' ? null : 'ui')}
            onCancelReset={() => setConfirmReset(null)}
            onConfirmReset={resetUiFont}
            fonts={fonts}
            valueIdx={uiFontIdx}
            onChangeFont={setUiFontIdx}
            font={uiFont}
            defaultFont={fonts[defaultUi]}
            tokens={UI_TOKENS}
            weightOverrides={weightOverrides}
            onSetOverride={setOverride}
            onClearOverride={clearOverride}
            note={uiFont && uiFont.missing ? <MissingFontNote family={uiFont.figmaFamily || uiFont.name} /> : null}
          />

          <div className="section-divider" />

          <FontBlock
            title="Display Font"
            caption="Large display sizes only · hero headings & banners"
            tooltip="The display font is reserved for large display sizes: hero headings and banners. It's mapped to the Font Family / Display variable and only applies at Display scale."
            isDefault={displayIsDefault}
            resetRef={resetDisplayRef}
            confirmOpen={confirmReset === 'display'}
            onToggleReset={() => setConfirmReset(c => c === 'display' ? null : 'display')}
            onCancelReset={() => setConfirmReset(null)}
            onConfirmReset={resetDisplayFont}
            fonts={displayFonts}
            valueIdx={displayFontIdx}
            onChangeFont={setDisplayFontIdx}
            font={displayFont}
            defaultFont={displayFonts[defaultDisplay]}
            tokens={DISPLAY_TOKENS}
            weightOverrides={weightOverrides}
            onSetOverride={setOverride}
            onClearOverride={clearOverride}
            note={displayFont && displayFont.missing ? <MissingFontNote family={displayFont.figmaFamily || displayFont.name} />
              : !typoChanged.display && typoChanged.ui ? (
              <div className="typo-note">
                <Icon name="info" size={12} weight={500} filled />
                <span>Display unchanged, it won't be written on Apply</span>
              </div>
            ) : null}
          />
          </>
        )}
      </div>

      <div className="footer" data-tour="apply">
        <span className={`hint ${anyChanged ? 'info' : ''}`}>
          {blockedMessage ? 'Can\u2019t apply in this file' : anyChanged ? `${changeCount} change${changeCount === 1 ? '' : 's'}` : 'No changes to apply'}
        </span>
        <Button intent="primary" disabled={!anyChanged || !!blockedMessage} onClick={onOpenApply}>
          Review &amp; apply changes
        </Button>
      </div>

      {previewOpen && (
        <div className="inline-preview-backdrop" onClick={() => setPreviewOpen(false)} />
      )}
      {previewOpen && (
        <div className="inline-preview-sheet" role="dialog" aria-modal="true" aria-label="Type Scale Preview">
          <div className="inline-preview-head">
            <div className="inline-preview-titles">
              <span className="section-title">Type Scale Preview</span>
              <span className="t-caption">Display · Heading · Title · Body · Label</span>
            </div>
            <button
              type="button"
              className="modal-x"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
            >
              <Icon name="close" size={18} weight={500} />
            </button>
          </div>
          <div className="inline-preview-body">
            <TypeScalePreviewContent
              uiFont={uiFont}
              displayFont={displayFont}
              activeFamily={activeFamily}
              setActiveFamily={setActiveFamily}
            />
          </div>
        </div>
      )}

    </>
  );
}

/* ---------- Font Block — one font family + its weight tokens ---------- */
type FontBlockProps = {
  title: string;
  caption: string;
  tooltip: string;
  isDefault: boolean;
  resetRef: RefObject<HTMLButtonElement>;
  confirmOpen: boolean;
  onToggleReset: () => void;
  onCancelReset: () => void;
  onConfirmReset: () => void;
  fonts: FontEntry[];
  valueIdx: number;
  onChangeFont: (i: number) => void;
  font: FontEntry;
  defaultFont: FontEntry;
  tokens: AnyWeightToken[];
  weightOverrides: Partial<Record<AnyWeightToken, WeightKey>>;
  onSetOverride: (t: AnyWeightToken, s: WeightKey) => void;
  onClearOverride: (t: AnyWeightToken) => void;
  note?: ReactNode;
  tour?: boolean;          // tag this block's edit panel for the guided tour
  forceReveal?: boolean;   // tour: force the mapped-values editor open
};
function FontBlock(p: FontBlockProps) {
  // While the section is at its UX4G default the editable "Mapped values" table is
  // collapsed — only an "Edit default values" button shows until the user opts in.
  const [revealMapped, setRevealMapped] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const showMapped = !p.isDefault || revealMapped || !!p.forceReveal;
  const fontChanged = p.font.name !== p.defaultFont.name;
  const cols = `repeat(${p.tokens.length}, 1fr)`;

  return (
    <section className="section typo-section" ref={sectionRef}>
      <div className="section-head">
        <span className="section-title">{p.title}</span>
        <Tooltip text={p.tooltip}>
          <Icon name="info" size={14} weight={500} />
        </Tooltip>
        {p.isDefault && <span className="chip chip-default">UX4G Default</span>}
      </div>
      {p.note}
      <div className="weights-stack">
        {/* Default values — label band (with the default font name) on top, weights below */}
        <div className="wt-card">
          <table className="weights-table">
            <tbody>
              <tr>
                <td className="wt-band wt-band-default" colSpan={p.tokens.length}>
                  {p.defaultFont.name} <span className="wt-band-tag">(Default)</span>
                </td>
              </tr>
              <tr>
                {p.tokens.map(token => {
                  const { style } = resolveWeight(p.defaultFont, tokenToRequested(token));
                  return (
                    <td key={`hdr-${token}`} className="wt-default-cell">
                      <span style={{ fontFamily: p.defaultFont.cssFamily, fontWeight: WEIGHT_CSS[style as WeightKey] }}>
                        {tokenLabel(token)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {showMapped ? (
          <>
            {/* Swap spacer — purely visual connector between default & mapped, one per column */}
            <div className="wt-swap-row" style={{ gridTemplateColumns: cols }} aria-hidden="true">
              {p.tokens.map(token => (
                <span key={`swap-${token}`} className="wt-swap-icon">
                  <Icon name="swap_vert" size={20} weight={500} />
                </span>
              ))}
            </div>

            {/* Mapped values — light primary card by default; turns light secondary once any value changes */}
            <div className={`wt-card wt-card-mapped${!p.isDefault ? ' is-changed' : ''}`} data-tour={p.tour ? 'typo-edit-panel' : undefined}>
              <table className="weights-table">
                <tbody>
                  <tr>
                    {p.tokens.map(token => (
                      <td key={`dat-${token}`} className="wt-data-cell">
                        <WeightPill
                          token={token}
                          font={p.font}
                          override={p.weightOverrides[token]}
                          onSetOverride={(s) => p.onSetOverride(token, s)}
                          onClearOverride={() => p.onClearOverride(token)}
                        />
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="wt-mapped-foot" colSpan={p.tokens.length}>
                      <div className="wt-foot-row">
                        <button type="button" className={`wt-font-trigger${fontChanged ? ' is-changed' : ''}`} onClick={() => setSheetOpen(true)} title="Choose a font to map to">
                          <span className="wt-font-trigger-name" title={p.font.name}>{p.font.name}</span>
                          {fontChanged && <span className="wt-band-tag">(Mapped)</span>}
                          <Icon name="expand_more" size={16} weight={600} className="wt-band-chev" />
                        </button>
                        {p.isDefault ? (
                          <button
                            type="button"
                            className="wt-card-dismiss"
                            onClick={() => setRevealMapped(false)}
                            title="Close"
                            aria-label="Close"
                          >
                            <Icon name="close" size={15} weight={500} />
                            Close
                          </button>
                        ) : (
                          <button
                            ref={p.resetRef}
                            type="button"
                            className="wt-card-reset"
                            onClick={p.onToggleReset}
                            aria-expanded={p.confirmOpen}
                            title="Reset to UX4G default"
                          >Reset to UX4G default</button>
                        )}
                      </div>
                      {p.confirmOpen && (
                        <ResetConfirmPopover anchorRef={p.resetRef} title={p.title} onCancel={p.onCancelReset} onConfirm={() => { p.onConfirmReset(); setRevealMapped(false); }} />
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <button type="button" className="wt-edit-btn" onClick={() => setRevealMapped(true)}>
            <Icon name="edit" size={14} weight={500} />
            Edit default values
          </button>
        )}
      </div>
      <FontSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        fonts={p.fonts}
        valueIdx={p.valueIdx}
        onChange={p.onChangeFont}
        title={`Choose ${p.title.toLowerCase()}`}
        hostRef={sectionRef}
      />
    </section>
  );
}

/* ---------- Weight Pill — live specimen + remap menu ---------- */
function WeightPill({ token, font, override, onSetOverride, onClearOverride }: {
  token: AnyWeightToken;
  font: FontEntry;
  override?: WeightKey;
  onSetOverride: (s: WeightKey) => void;
  onClearOverride: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const requested = tokenToRequested(token);
  const auto = resolveWeight(font, requested);
  const resolvedStyle: WeightKey = override ?? (auto.style as WeightKey);
  const isOverridden = !!override;
  const isFallback = !isOverridden && auto.fallback;
  const opts = availableWeights(font);
  const label = tokenLabel(token);

  useEffect(() => {
    if (!open) return;
    setHost(ref.current?.closest('.plugin') ?? document.body);
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const status = isOverridden
    ? `Manually set to ${resolvedStyle}`
    : isFallback
      ? `${font.name} has no ${requested}, falling back to ${resolvedStyle}`
      : `Matched to the font's ${resolvedStyle}`;

  return (
    <div ref={ref} className="weight-pill-wrap">
      <button
        type="button"
        className={`weight-pill${isFallback ? ' is-fallback' : ''}${isOverridden ? ' is-override' : ''}${open ? ' is-open' : ''}`}
        onClick={() => setOpen(o => !o)}
        title={status}
      >
        <span className="weight-pill-name" style={{ fontFamily: font.cssFamily, fontWeight: WEIGHT_CSS[resolvedStyle] }}>{resolvedStyle}</span>
        {(isFallback || isOverridden) && <span className="weight-pill-dot" />}
        <Icon name="expand_more" size={11} weight={500} className="weight-pill-chev" />
      </button>
      {open && host && createPortal(
        <div className="fontsheet-scrim" onClick={() => setOpen(false)}>
          <div className="fontsheet" onClick={(e) => e.stopPropagation()}>
            <div className="fontsheet-head">
              <span className="fontsheet-title">Map the <strong>{label}</strong> weight</span>
              <button type="button" className="modal-x" onClick={() => setOpen(false)} aria-label="Close">
                <Icon name="close" size={18} weight={500} />
              </button>
            </div>
            <div className="fontsheet-list">
              <button
                type="button"
                className={`fontsheet-item ${!isOverridden ? 'selected' : ''}`}
                onClick={() => { onClearOverride(); setOpen(false); }}
              >
                <span className="fontsheet-item-name">Auto</span>
                <span className="fontsheet-item-meta">
                  <span className="fontsheet-item-sub">{auto.style}{auto.fallback ? ' · fallback' : ''}</span>
                  {!isOverridden && <Icon name="check" size={16} weight={600} className="check" />}
                </span>
              </button>
              <div className="fontsheet-sep" />
              {opts.map(w => (
                <button
                  key={w}
                  type="button"
                  className={`fontsheet-item ${override === w ? 'selected' : ''}`}
                  onClick={() => {
                    // Picking the weight that already matches the UX4G default is the same as
                    // "Auto" — clear the override so it isn't flagged as a change.
                    if (w === auto.style) onClearOverride(); else onSetOverride(w);
                    setOpen(false);
                  }}
                >
                  <span className="fontsheet-item-name" style={{ fontFamily: font.cssFamily, fontWeight: WEIGHT_CSS[w] }}>{w}</span>
                  <span className="fontsheet-item-meta">
                    {override === w && <Icon name="check" size={16} weight={600} className="check" />}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>,
        host
      )}
    </div>
  );
}

/* ---------- Font Sheet — bottomsheet font picker (controlled) ---------- */
function FontSheet({ open, onClose, fonts, valueIdx, onChange, title, hostRef }: {
  open: boolean;
  onClose: () => void;
  fonts: FontEntry[];
  valueIdx: number;
  onChange: (i: number) => void;
  title: string;
  hostRef: RefObject<HTMLElement>;
}) {
  const [host, setHost] = useState<Element | null>(null);
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(60);   // lazy-loaded window
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setHost(hostRef.current?.closest('.plugin') ?? document.body);
    setQuery('');
    setVisible(60);
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Focus the search WITHOUT scrolling the tab behind the sheet into view.
  useEffect(() => {
    if (open && host) inputRef.current?.focus({ preventScroll: true });
  }, [open, host]);

  if (!open || !host) return null;

  const q = query.trim().toLowerCase();
  const matches = fonts.map((f, i) => ({ f, i })).filter(({ f }) => !q || f.name.toLowerCase().includes(q));
  const shown = matches.slice(0, visible);

  // Reveal more as the user nears the bottom (infinite scroll).
  function onListScroll() {
    const el = listRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      setVisible(v => (v < matches.length ? v + 60 : v));
    }
  }

  return createPortal(
    <div className="fontsheet-scrim" onMouseDown={onClose}>
      <div className="fontsheet" onMouseDown={(e) => e.stopPropagation()}>
        <div className="fontsheet-head">
          <span className="fontsheet-title">{title}</span>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} weight={500} />
          </button>
        </div>
        <div className="fontsheet-search-wrap">
          <Icon name="search" size={16} weight={500} className="fontsheet-search-icon" />
          <input
            ref={inputRef}
            className="fontsheet-search"
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setVisible(60); }}
            placeholder={`Search ${fonts.length} fonts…`}
            spellCheck={false}
          />
        </div>
        <div className="fontsheet-list" ref={listRef} onScroll={onListScroll}>
          {shown.map(({ f, i }) => (
            <button
              type="button"
              key={f.name + i}
              className={`fontsheet-item ${i === valueIdx ? 'selected' : ''}`}
              onClick={() => { onChange(i); onClose(); }}
            >
              <span className="fontsheet-item-name" style={{ fontFamily: f.cssFamily }}>{f.name}</span>
              <span className="fontsheet-item-meta">
                <span className="fontsheet-item-preview" style={{ fontFamily: f.cssFamily }}>Ag</span>
                {i === valueIdx && <Icon name="check" size={16} weight={600} className="check" />}
              </span>
            </button>
          ))}
          {shown.length === 0 && <div className="fontsheet-empty">No fonts match “{query}”</div>}
        </div>
      </div>
    </div>,
    host
  );
}

/* ---------- Apply Typo Summary ---------- */
function ApplyTypoSummary({
  uiFont, displayFont, loadedUi, loadedDisplay,
  uiChanged, displayChanged, onCancel, onConfirm
}: {
  uiFont: FontEntry; displayFont: FontEntry; loadedUi: FontEntry; loadedDisplay: FontEntry;
  uiChanged: boolean; displayChanged: boolean;
  onCancel: () => void; onConfirm: () => void;
}) {
  const total = (uiChanged ? 1 : 0) + (displayChanged ? 1 : 0) + 6;
  const row = (key: string, label: string, changed: boolean, fromVal: string, toVal: string) => (
    <div className="apply-row" key={key}>
      <div className={`apply-status ${changed ? 'ok' : 'skip'}`}>
        <Icon name={changed ? 'check' : 'remove'} size={12} weight={700} />
      </div>
      <div className="apply-row-text">
        <span className="lbl">{label}</span>
        <span className={`dtl ${!changed ? 'skip' : ''}`}>
          {changed ? (
            <>
              <span className="t-mono">{fromVal}</span>
              <Icon name="arrow_forward" size={12} weight={500} style={{ margin: '0 6px', verticalAlign: 'middle' }} />
              <span className="t-mono" style={{ color: 'var(--accent-brand)' }}>{toVal}</span>
            </>
          ) : 'unchanged, will not be written'}
        </span>
      </div>
    </div>
  );
  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Review font changes</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          <div className="apply-summary">
            {row('ui', 'UI font (Font Family / Primary)', uiChanged, loadedUi.name, uiFont.name)}
            {row('display', 'Display font (Font Family / Display)', displayChanged, loadedDisplay.name, displayFont.name)}
            <div className="apply-row">
              <div className="apply-status ok"><Icon name="check" size={12} weight={700} /></div>
              <div className="apply-row-text">
                <span className="lbl">Weight tokens</span>
                <span className="dtl" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  6 mapped <Icon name="check" size={12} weight={600} style={{ color: 'var(--status-success)' }} />
                </span>
              </div>
            </div>
          </div>
          <div className="apply-total">
            <span className="lbl">Variables to write</span>
            <span className="t-mono">{total}</span>
          </div>
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
          <Button intent="primary" onClick={onConfirm}>Apply to file</Button>
        </div>
      </div>
    </div>
  );
}

// The file's font isn't installed on this computer, so it can't be previewed; it is kept as is.
function MissingFontNote({ family }: { family: string }) {
  return (
    <div className="typo-note">
      <Icon name="warning" size={12} weight={500} filled />
      <span>{family} isn’t installed on this computer. The file keeps it unless you choose another font.</span>
    </div>
  );
}
