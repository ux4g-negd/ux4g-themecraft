import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  generateSecondaryFromPrimary, generateTertiaryFromPrimary, rampFromDbimSteps,
  suggestAccentPairs, MOODS_ORDER, MOOD_REASONS,
  isValidHex, normalizeHex, parseHexPaste, STOPS, type Ramp, type Mood, type AccentPair
} from '../lib/ramp';
import { contrastRatio } from '../lib/wcag';
import { SwatchCard, copyText } from './SwatchCard';

// Pick a readable hex-pill text colour + translucent backdrop for a given box colour.
function pillStyle(hex: string): { color: string; background: string } {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 150
    ? { color: '#1E1E1E', background: 'rgba(0, 0, 0, 0.10)' }
    : { color: '#FFFFFF', background: 'rgba(255, 255, 255, 0.22)' };
}
import { CURATED_CATEGORIES, DBIM, DEFAULTS, type CuratedTemplate, type DbimTemplate, type CategoryName } from '../lib/templates';
import { Icon } from './Icon';
import BlockedNotice from './BlockedNotice';
import { Button } from './Button';
import { Tooltip } from './Tooltip';
import { ColorPicker } from './ColorPicker';
import { SemanticPreviewContent, ComponentPreviewContent } from './Previews';
import type { SidePreviewType } from '../App';

const TOOLTIPS = {
  primary:   'Your Primary brand colour. We generate the full 11-stop ramp (50–950) around this value in OKLCH so steps look perceptually even. Used for CTAs, links, focus rings and tinted surfaces.',
  secondary: 'Your Secondary brand colour, an accent that complements Primary. Use Suggest to generate a coordinated Secondary + Tertiary pair from one colour-wheel harmony (in OKLCH), or set it manually.',
  tertiary:  'Optional Tertiary accent for illustrations, badges, and chart series. Leave blank to keep the UX4G default. Suggest derives it together with Secondary so the two form a balanced figure with Primary.'
};

type Props = {
  primaryHex: string;
  setPrimaryHex: (h: string) => void;
  pulsePrimaryEdit?: boolean;                 // tour: breathe a glow on the Primary edit icon
  setPrimaryRamp: (r: Ramp | null) => void;  // DBIM ramp override (null = use generated)
  secondaryHex: string;
  setSecondaryHex: (h: string) => void;
  tertiaryHex: string;
  setTertiaryHex: (h: string) => void;
  primaryRamp: Ramp | null;
  secondaryRamp: Ramp | null;
  tertiaryRamp: Ramp | null;
  loaded: { primary: string; secondary: string; tertiary: string };
  anyChanged: boolean;
  changeCount?: number;   // combined colour + typography change count (for the footer)
  colorsChanged: { primary: boolean; secondary: boolean; tertiary: boolean };
  onToast: (t: { kind: 'success' | 'error'; text: string }) => void;
  onOpenApply: () => void;   // opens the unified App-level review/apply dialog
  blockedMessage?: string | null;              // set when this file has nothing Theme Craft can write
  templateModalOpen?: boolean;
  onTemplateModalClose?: () => void;
  onOpenSidePreview?: (t: SidePreviewType) => void;
};

type Modal =
  | { type: 'template'; tab: 'dbim' | 'ux4g' }
  | null;

export default function ColorsTab(props: Props) {
  const {
    primaryHex, setPrimaryHex, setPrimaryRamp, pulsePrimaryEdit,
    secondaryHex, setSecondaryHex,
    tertiaryHex, setTertiaryHex,
    primaryRamp, secondaryRamp, tertiaryRamp,
    anyChanged, changeCount = 0, onToast, onOpenApply, blockedMessage,
    templateModalOpen, onTemplateModalClose,
  } = props;

  const [modal, setModal] = useState<Modal>(null);
  const [colorPreview, setColorPreview] = useState<'semantic' | 'component' | null>(null);
  const [recommended, setRecommended] = useState<{ secondary?: boolean; tertiary?: boolean }>({});
  // Where the current Primary colour came from — drives its source tag.
  const [primarySource, setPrimarySource] = useState<'default' | 'dbim' | 'ux4g' | 'custom'>('default');

  // "UX4G Default" = matches the canonical design-system value (not just unchanged-since-open).
  const atDefault = (hex: string, def: string) => isValidHex(hex) && normalizeHex(hex) === normalizeHex(def);
  // Shared accent-pair suggestion panel (Secondary + Tertiary together)
  const [accentOpen, setAccentOpen] = useState(false);
  const [mood, setMood] = useState<Mood>('Balanced');
  const bodyRef = useRef<HTMLDivElement>(null);

  // Coachmark on Suggest: shown the moment the user manually changes the Primary
  // colour, nudging them to pick a coordinated accent pairing for it.
  const [showSuggestHint, setShowSuggestHint] = useState(false);

  // When preview opens, scroll body to top so Primary Colour section is visible above the sheet
  useEffect(() => {
    if (colorPreview) bodyRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [colorPreview]);

  useEffect(() => { if (templateModalOpen) setModal({ type: 'template', tab: 'dbim' }); }, [templateModalOpen]);

  // Auto-dismiss the nudge after a while; opening Suggest also dismisses it.
  useEffect(() => {
    if (!showSuggestHint) return;
    const id = setTimeout(() => setShowSuggestHint(false), 12000);
    return () => clearTimeout(id);
  }, [showSuggestHint]);
  useEffect(() => { if (accentOpen) setShowSuggestHint(false); }, [accentOpen]);


  function doReset(palette: 'primary' | 'secondary' | 'tertiary') {
    if (palette === 'primary') { setPrimaryRamp(null); setPrimaryHex(DEFAULTS.primary); setPrimarySource('default'); }
    if (palette === 'secondary') setSecondaryHex(DEFAULTS.secondary);
    if (palette === 'tertiary')  setTertiaryHex(DEFAULTS.tertiary);
    setRecommended(r => ({ ...r, [palette]: false }));
    onToast({ kind: 'success', text: `${palette[0].toUpperCase() + palette.slice(1)} reset to UX4G default` });
  }

  function applyTemplateCurated(t: CuratedTemplate) {
    setPrimaryRamp(null);              // generated ramp from the seed
    setPrimaryHex(t.primaryHex);
    setSecondaryHex(t.secondaryHex);
    setTertiaryHex(t.tertiaryHex);
    setRecommended({ secondary: true, tertiary: true });
    setPrimarySource('ux4g');
    closeTemplateModal();
    onToast({ kind: 'success', text: `Template "${t.name}" loaded. Review and Apply` });
  }
  function applyTemplateDbim(t: DbimTemplate) {
    // Expand the 5 official swatches into an 11-stop ramp that contains them
    // exactly (DBIM-compliant), and drive Primary from that ramp's 500.
    const ramp = rampFromDbimSteps(t.steps);
    const base = ramp['500'];
    setPrimaryRamp(ramp);
    setPrimaryHex(base);
    setSecondaryHex(generateSecondaryFromPrimary(base));
    setTertiaryHex(generateTertiaryFromPrimary(base));
    setRecommended({ secondary: true, tertiary: true });
    setPrimarySource('dbim');
    closeTemplateModal();
    onToast({ kind: 'success', text: `DBIM "${t.name}" loaded. Review and Apply` });
  }
  function closeTemplateModal() {
    setModal(null);
    if (onTemplateModalClose) onTemplateModalClose();
  }

  // Apply a coordinated Secondary + Tertiary pair in one action.
  function applyAccentPair(pair: AccentPair) {
    setSecondaryHex(pair.secondary);
    setTertiaryHex(pair.tertiary);
    setRecommended({ secondary: true, tertiary: true });
    setAccentOpen(false);
  }

  return (
    <>
      <div className="template-bar" data-tour="templates">
        <Button
          size="sm"
          onClick={() => setModal({ type: 'template', tab: 'dbim' })}
          iconLeft={<Icon name="palette" size={14} weight={500} />}
        >
          DBIM templates
        </Button>
        <Button
          size="sm"
          onClick={() => setModal({ type: 'template', tab: 'ux4g' })}
          iconLeft={<Icon name="palette" size={14} weight={500} />}
        >
          UX4G templates
        </Button>
      </div>

      <div className="body" ref={bodyRef}>
        {blockedMessage && <BlockedNotice message={blockedMessage} />}
        <PaletteSection
          tourId="primary"
          pulseEdit={pulsePrimaryEdit}
          title="Primary Colour"
          tooltip={TOOLTIPS.primary}
          hex={primaryHex} onHexChange={(h) => { setPrimaryRamp(null); setPrimaryHex(h); setPrimarySource('custom'); setShowSuggestHint(true); }}
          ramp={primaryRamp}
          isDefault={atDefault(primaryHex, DEFAULTS.primary)}
          recommended={primarySource === 'ux4g'}
          dbim={primarySource === 'dbim'}
          onReset={() => doReset('primary')}
        />

        <div className="section-divider" style={{ margin: '6px -16px' }} />

        <div className="accent-group" data-tour="accent">
          <div className="accent-group-head">
            <span className="accent-group-title">Accent Colours</span>
            <Tooltip text="Secondary and Tertiary are accents that complement Primary. Suggest derives them together from a single colour-wheel harmony (in OKLCH), so Primary, Secondary and Tertiary form a balanced trio.">
              <Icon name="info" size={14} weight={500} />
            </Tooltip>
            <Button
              size="sm"
              className="suggest-magic"
              style={{ marginLeft: 'auto' }}
              active={accentOpen}
              disabled={!isValidHex(primaryHex)}
              onClick={() => setAccentOpen(o => !o)}
              data-tour="suggest"
              title="Suggest a coordinated Secondary + Tertiary pair from Primary"
              iconLeft={<Icon name="auto_awesome" size={12} weight={600} filled />}
            >
              Suggest
            </Button>

            {showSuggestHint && (
              <div className="suggest-coach" role="status">
                <div className="suggest-coach-body">
                  <Icon name="auto_awesome" size={14} weight={600} filled />
                  <span className="suggest-coach-text">
                    Tip: tap <strong>Suggest</strong> for a coordinated Secondary&nbsp;+&nbsp;Tertiary pairing based on your new Primary colour.
                  </span>
                </div>
                <button type="button" className="suggest-coach-x" onClick={() => setShowSuggestHint(false)}>Got it</button>
              </div>
            )}
          </div>

          {accentOpen && isValidHex(primaryHex) ? (
            <AccentSuggestPanel
              primaryHex={primaryHex}
              mood={mood}
              onSelectMood={setMood}
              onApply={applyAccentPair}
              onCancel={() => setAccentOpen(false)}
            />
          ) : (
            <>
              <PaletteSection
                title="Secondary Colour"
                tooltip={TOOLTIPS.secondary}
                hex={secondaryHex} onHexChange={(h) => { setSecondaryHex(h); setRecommended(r => ({ ...r, secondary: false })); }}
                ramp={secondaryRamp}
                recommended={recommended.secondary}
                isDefault={atDefault(secondaryHex, DEFAULTS.secondary) && !recommended.secondary}
                onReset={() => doReset('secondary')}
              />

              <div className="accent-subdivider" />

              <PaletteSection
                title="Tertiary Colour"
                tooltip={TOOLTIPS.tertiary}
                hex={tertiaryHex} onHexChange={(h) => { setTertiaryHex(h); setRecommended(r => ({ ...r, tertiary: false })); }}
                ramp={tertiaryRamp}
                recommended={recommended.tertiary}
                isDefault={atDefault(tertiaryHex, DEFAULTS.tertiary) && !recommended.tertiary}
                optional
                onReset={() => doReset('tertiary')}
              />
            </>
          )}
        </div>
      </div>

      <div className="footer" data-tour="apply">
        <span className={`hint ${anyChanged ? 'info' : ''}`}>
          {blockedMessage ? 'Can\u2019t apply in this file' : anyChanged ? `${changeCount} change${changeCount === 1 ? '' : 's'}` : 'No changes to apply'}
        </span>
        <Button
          intent="primary"
          disabled={!anyChanged || !!blockedMessage}
          onClick={onOpenApply}
        >Review &amp; apply changes</Button>
      </div>

      {colorPreview && (
        <div className="inline-preview-backdrop" onClick={() => setColorPreview(null)} />
      )}
      {colorPreview && (
        <div className="inline-preview-sheet" role="dialog" aria-modal="true" aria-label="Components preview">
          <div className="inline-preview-head">
            <div className="inline-preview-titles">
              <span className="section-title">Components</span>
              <span className="t-caption">Live simulation · updates as you change Primary</span>
            </div>
            <button
              type="button"
              className="modal-x"
              onClick={() => setColorPreview(null)}
              aria-label="Close preview"
            >
              <Icon name="close" size={18} weight={500} />
            </button>
          </div>
          <div className="inline-preview-body">
            <ComponentPreviewContent ramp={primaryRamp} />
          </div>
        </div>
      )}

      {modal?.type === 'template' && (
        <TemplateBrowser
          initialTab={modal.tab}
          onCancel={closeTemplateModal}
          onPickCurated={applyTemplateCurated}
          onPickDbim={applyTemplateDbim}
          activePrimary={primaryHex}
          activeIsDbim={primarySource === 'dbim'}
        />
      )}
    </>
  );
}

/* ---------- Palette Section ---------- */
type PSProps = {
  title: string;
  tooltip: string;
  hex: string;
  onHexChange: (h: string) => void;
  ramp: Ramp | null;
  recommended?: boolean;
  dbim?: boolean;
  isDefault?: boolean;
  optional?: boolean;
  onReset: () => void;
  tourId?: string;
  pulseEdit?: boolean;
};
function PaletteSection({
  title, tooltip, hex, onHexChange, ramp, recommended, dbim, isDefault, optional, onReset, tourId, pulseEdit
}: PSProps) {
  const [draft, setDraft] = useState(hex);
  const swatchRef = useRef<HTMLDivElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Live, uncommitted colour shown in the swatch while the picker is open.
  const [previewHex, setPreviewHex] = useState<string | null>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => { setDraft(hex); }, [hex]);

  const isEmpty = draft.trim() === '' || draft.trim() === '#';
  const valid = isValidHex(draft);
  // What the swatch renders: the live preview when editing, otherwise the committed draft.
  const liveHex = previewHex && isValidHex(previewHex) ? normalizeHex(previewHex)
    : (valid ? normalizeHex(draft) : null);
  const validOrEmpty = valid || (optional && isEmpty);

  // Lightest ramp stop that clears WCAG AA (4.5:1) on white. Stops get darker as the
  // number rises, so this stop and every darker one are AA-safe for text/icons on white.
  const [hovered, setHovered] = useState<{ stop: (typeof STOPS)[number]; el: HTMLElement; copied?: boolean } | null>(null);
  const firstAaStop = ramp ? STOPS.find(s => contrastRatio(ramp[s], '#FFFFFF') >= 4.5) : undefined;

  function commit(value: string) {
    setDraft(value);
    if (isValidHex(value)) onHexChange(normalizeHex(value));
  }

  return (
    <section className="section palette-section" data-tour={tourId}>
      <div className="section-head">
        <span className="section-title">{title}</span>
        <Tooltip text={tooltip}>
          <Icon name="info" size={14} weight={500} />
        </Tooltip>
        {optional && <span className="section-optional">(optional)</span>}
        {isDefault && !recommended && !dbim && (
          <span className="chip chip-default">UX4G Default</span>
        )}
        {dbim && (
          <span className="chip chip-dbim">
            <Icon name="palette" size={12} weight={600} />
            DBIM template
          </span>
        )}
        {recommended && (
          <span className="chip chip-recommended">
            <Icon name="auto_awesome" size={12} weight={600} filled />
            Suggested
          </span>
        )}
        {!isDefault && (
          <button
            ref={resetRef}
            className="reset-link"
            style={{ marginLeft: 'auto' }}
            onClick={() => setConfirmReset(o => !o)}
            aria-expanded={confirmReset}
            title="Reset to UX4G default"
          >Reset to UX4G default</button>
        )}
        {!isDefault && confirmReset && (
          <ResetConfirmPopover
            anchorRef={resetRef}
            title={title}
            onCancel={() => setConfirmReset(false)}
            onConfirm={() => { onReset(); setConfirmReset(false); }}
          />
        )}
      </div>
      <div className="palette-main">
        <div
          ref={swatchRef}
          className={`color-box ${liveHex ? '' : 'empty'} ${pickerOpen ? 'is-editing' : ''}`}
          style={liveHex ? { background: liveHex } : undefined}
        >
          <button
            type="button"
            className={`color-box-edit${pulseEdit ? ' tour-pulse' : ''}`}
            onClick={() => setPickerOpen(o => !o)}
            aria-label={`Edit ${title}`}
            aria-expanded={pickerOpen}
            title="Edit colour"
          >
            <Icon name="edit" size={14} weight={500} />
          </button>
          <input
            type="text"
            className="color-box-hex"
            style={liveHex ? pillStyle(liveHex) : undefined}
            value={previewHex ?? draft}
            onChange={(e) => commit(e.target.value)}
            // Pasted text can carry spaces, a line break or the short #RGB form; maxLength would
            // cut those before they are cleaned up, so read the paste here.
            onPaste={(e) => {
              const p = parseHexPaste(e.clipboardData.getData('text'));
              if (!p) return;
              e.preventDefault();
              commit(p.hex);
            }}
            placeholder={optional ? 'Optional' : '#000000'}
            spellCheck={false}
            maxLength={7}
            aria-label={`${title} hex value`}
          />
        </div>
        {ramp ? (
          <div className="ramp-tall" onMouseLeave={() => setHovered(null)}>
            {STOPS.map(stop => (
              <div key={stop} className={`ramp-col ${stop === firstAaStop ? 'aa-start' : ''}`}>
                <button
                  type="button"
                  className="ramp-bar"
                  style={{ background: ramp[stop] }}
                  aria-label={`Copy ${title} ${stop}, ${ramp[stop]}`}
                  onMouseEnter={e => setHovered({ stop, el: e.currentTarget })}
                  onFocus={e => { const el = e.currentTarget; setHovered(h => h?.el === el ? h : { stop, el }); }}
                  onBlur={() => setHovered(null)}
                  onClick={e => setHovered({ stop, el: e.currentTarget, copied: copyText(ramp[stop].toUpperCase()) })}
                >
                  {stop === firstAaStop && (
                    <span className="ramp-aa-badge">AA</span>
                  )}
                </button>
                <span className="ramp-num">{stop}</span>
              </div>
            ))}
            {hovered && <SwatchCard hex={ramp[hovered.stop]} anchor={hovered.el} copied={!!hovered.copied} />}
          </div>
        ) : (
          <div className="ramp-tall greyed">
            {STOPS.map(stop => (
              <div key={stop} className="ramp-col">
                <div className="ramp-bar" style={{ background: '#E5E5E5' }} />
                <span className="ramp-num">{stop}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {!validOrEmpty && (
        <div className="error-msg">Invalid hex value. Must be 6 characters (e.g. #6A4EFF)</div>
      )}
      {pickerOpen && (valid || isEmpty) && swatchRef.current?.closest('.plugin') &&
        createPortal(
          <div className="cp-scrim" onMouseDown={() => { setPickerOpen(false); setPreviewHex(null); }} />,
          swatchRef.current.closest('.plugin') as Element
        )}
      {pickerOpen && (valid || isEmpty) && (
        <ColorPicker
          anchorRef={swatchRef}
          color={valid ? normalizeHex(draft) : '#FFFFFF'}
          onChange={(h) => { setDraft(h); onHexChange(h); }}
          onPreview={(h) => setPreviewHex(h)}
          onClose={() => { setPickerOpen(false); setPreviewHex(null); }}
        />
      )}
    </section>
  );
}

/* ---------- Accent Suggest Panel (paired Secondary + Tertiary) ---------- */
type ASPProps = {
  primaryHex: string;
  mood: Mood;
  onSelectMood: (m: Mood) => void;
  onApply: (pair: AccentPair) => void;
  onCancel: () => void;
};
function AccentSuggestPanel({ primaryHex, mood, onSelectMood, onApply, onCancel }: ASPProps) {
  const pairs = suggestAccentPairs(primaryHex);
  const selected = pairs.find(p => p.mood === mood) ?? pairs[0];

  return (
    <div className="alt-panel accent-panel">
      <div className="accent-panel-head">
        <span className="accent-panel-title">Suggest a coordinated pair</span>
      </div>
      <div className="alt-intents">
        {MOODS_ORDER.map((m) => (
          <button
            key={m}
            type="button"
            className={`intent-chip ${mood === m ? 'selected' : ''}`}
            onClick={() => onSelectMood(m)}
            title={MOOD_REASONS[m]}
          >
            {m}
          </button>
        ))}
      </div>

      {selected && (
        <div className="accent-card">
          <div className="accent-card-head">
            <span className="accent-card-scheme">
              {selected.scheme}
              <Tooltip text={selected.reason}>
                <span className="accent-card-info"><Icon name="info" size={14} weight={500} /></span>
              </Tooltip>
            </span>
          </div>
          <div className="accent-pair-preview">
            <span className="accent-pair-col">
              <span className="accent-pair-sw" style={{ background: selected.secondary }} />
              <span className="accent-pair-role">Secondary</span>
              <span className="accent-pair-hex">{selected.secondary}</span>
            </span>
            <span className="accent-pair-col">
              <span className="accent-pair-sw" style={{ background: selected.tertiary }} />
              <span className="accent-pair-role">Tertiary</span>
              <span className="accent-pair-hex">{selected.tertiary}</span>
            </span>
          </div>
          <div className="accent-card-actions">
            <Button size="sm" onClick={onCancel}>Cancel</Button>
            <Button size="sm" intent="primary" onClick={() => onApply(selected)}>Use pair</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Template Browser ---------- */
function TemplateBrowser({ initialTab, onCancel, onPickCurated, onPickDbim, activePrimary, activeIsDbim }:
  { initialTab: 'dbim' | 'ux4g'; onCancel: () => void; onPickCurated: (t: CuratedTemplate) => void; onPickDbim: (t: DbimTemplate) => void; activePrimary: string; activeIsDbim: boolean }) {
  // The set is fixed by which button opened the browser (no in-modal switching).
  const activeTab = initialTab;
  const [activeCategory, setActiveCategory] = useState<CategoryName>('Warm');
  const activeCat = CURATED_CATEGORIES.find(c => c.name === activeCategory)!;

  // Edge fades for the horizontally-scrolling chip row (shown only when it overflows).
  const chipRef = useRef<HTMLDivElement>(null);
  const [chipFade, setChipFade] = useState({ left: false, right: false });
  function updateChipFade() {
    const el = chipRef.current;
    if (!el) return;
    setChipFade({
      left: el.scrollLeft > 1,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }
  useEffect(() => { if (activeTab === 'ux4g') updateChipFade(); }, [activeTab]);

  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{activeTab === 'dbim' ? 'DBIM templates' : 'UX4G templates'}</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          {activeTab === 'dbim' ? (
            <div className="tpl-grid">
              {DBIM.map(t => {
                const selected = activeIsDbim && normalizeHex(activePrimary) === rampFromDbimSteps(t.steps)['500'];
                return (
                  <button
                    key={t.name}
                    className={`tpl-card ${selected ? 'selected' : ''}`}
                    onClick={() => onPickDbim(t)}
                  >
                    <div className="tpl-card-swatches">
                      {t.steps.map((hex, i) => (
                        <div key={i} className="tpl-card-sw" style={{ background: hex }} />
                      ))}
                    </div>
                    <div className="tpl-card-name">
                      <span>{t.name}</span>
                      {selected && <Icon name="check" size={14} weight={600} style={{ color: 'var(--accent-brand)' }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className={`tpl-chip-wrap${chipFade.left ? ' fade-left' : ''}${chipFade.right ? ' fade-right' : ''}`}>
                <div className="tpl-chip-row tpl-chip-scroll" ref={chipRef} onScroll={updateChipFade}>
                  {CURATED_CATEGORIES.map(c => (
                    <button
                      key={c.name}
                      className={`tpl-chip ${c.name === activeCategory ? 'active' : ''}`}
                      onClick={() => setActiveCategory(c.name)}
                    >{c.name}</button>
                  ))}
                </div>
              </div>
              <div className="tpl-grid" style={{ marginTop: 10 }}>
                {activeCat.palettes.map(t => (
                  <button
                    key={t.name}
                    className={`tpl-card ${activePrimary === t.primaryHex ? 'selected' : ''}`}
                    onClick={() => onPickCurated(t)}
                  >
                    <div className="tpl-card-swatches">
                      <div className="tpl-card-sw" style={{ background: t.primaryHex }} />
                      <div className="tpl-card-sw" style={{ background: t.secondaryHex }} />
                      <div className="tpl-card-sw" style={{ background: t.tertiaryHex }} />
                    </div>
                    <div className="tpl-card-name">
                      <span>{t.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Apply Summary ---------- */
function ApplySummary({ changed, onCancel, onConfirm }:
  { changed: { primary: boolean; secondary: boolean; tertiary: boolean }; onCancel: () => void; onConfirm: () => void }) {
  const totalVars = (changed.primary ? 22 : 0) + (changed.secondary ? 22 : 0) + (changed.tertiary ? 22 : 0);
  const row = (key: 'primary' | 'secondary' | 'tertiary', label: string) => {
    const isChanged = changed[key];
    return (
      <div className="apply-row" key={key}>
        <div className={`apply-status ${isChanged ? 'ok' : 'skip'}`}>
          <Icon name={isChanged ? 'check' : 'remove'} size={12} weight={700} />
        </div>
        <div className="apply-row-text">
          <span className="lbl">{label}</span>
          <span className={`dtl ${!isChanged ? 'skip' : ''}`}>
            {isChanged ? '11 solid stops + 11 alpha stops' : 'No changes, skipped'}
          </span>
        </div>
      </div>
    );
  };
  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Review changes before applying</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          <div className="t-body">You are about to update the following Base colour tokens in this file:</div>
          <div className="apply-summary">
            {row('primary', 'Primary palette')}
            {row('secondary', 'Secondary palette')}
            {row('tertiary', 'Tertiary palette')}
          </div>
          <div className="apply-total">
            <span className="lbl">Total variables to write</span>
            <span className="t-mono">{totalVars}</span>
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

/* ---------- Reset Confirm (popover anchored to the Reset link) ---------- */
export function ResetConfirmPopover({ anchorRef, title, onCancel, onConfirm }: {
  anchorRef: React.RefObject<HTMLElement>;
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  // Anchor the popover to the Reset link, right-aligned, flipping above near the bottom.
  useLayoutEffect(() => {
    const a = anchorRef.current, pop = popRef.current;
    if (!a || !pop) return;
    const r = a.getBoundingClientRect();
    const w = pop.offsetWidth || 220, h = pop.offsetHeight || 96, m = 8;
    const frame = a.closest('.plugin') as HTMLElement | null;
    const b = frame
      ? frame.getBoundingClientRect()
      : ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight } as DOMRect);

    let left = r.right - w;
    if (left < b.left + m) left = b.left + m;
    if (left + w > b.right - m) left = b.right - w - m;

    let top = r.bottom + 6;
    if (top + h > b.bottom - m) {
      const above = r.top - h - 6;
      top = above >= b.top + m ? above : Math.max(b.top + m, b.bottom - h - m);
    }
    setPos({ top, left });
  }, [anchorRef]);

  // Dismiss on outside click + Escape
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onCancel();
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onCancel(); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef, onCancel]);

  return createPortal(
    <div
      ref={popRef}
      className="reset-pop"
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
      onMouseDown={(e) => e.stopPropagation()}
      role="dialog"
    >
      <p className="reset-pop-msg">Reset <strong>{title}</strong> to the UX4G default?</p>
      <div className="reset-pop-actions">
        <button type="button" className="reset-pop-btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="reset-pop-btn danger" onClick={onConfirm}>Reset</button>
      </div>
    </div>,
    document.body
  );
}
