import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { Tooltip } from './Tooltip';
import { nearestWeight, type WeightKey } from '../lib/fonts';

/* Values below mirror the Figma spec (ThemeCraft Plugin → Theme Craft 3.0 → Language Card).
   Card 16px padding / 20px gap · header name 20px · weight rows 32px · columns 156 / 28 / fill. */
const COL1 = 156;
const ARROW_W = 28;
const ROW_H = 32;
const FIELD_H = 40;

const C = {
  ink: '#1A1A1A', muted: '#8A8A8A', line: '#E6E6E6',
  cardBg: '#F8F8FA',                      // subtle grey card, white fields sit on top
  srcBg: '#EFEFF2', srcLine: '#E3E3E7', tgtLine: '#D9D9DD',
  pillBg: '#F0ECFF', disabled: '#B5B5BB', specimen: '#A8A8AF',
};

export type WeightCoverage = {
  Regular: string | null; Medium: string | null; SemiBold: string | null; Bold: string | null;
} | null;

export type LanguageRow = {
  id: string;
  name: string;
  script: 'latin' | 'indic';
  isDefault: boolean;
  primary: string | null;
  display: string | null;
  hasDisplayVariable: boolean;
  weights: Record<string, string | null>;
  recommended: { primary: string | null; display: string | null; primaryMissing: string[]; displayMissing: string[] };
  coverage: { primary: WeightCoverage; display: WeightCoverage };
};

// What Reset goes back to. Noto Sans covers a file where the recommended font isn't installed.
export function recommendedFonts(lang: LanguageRow) {
  const rec = lang.recommended;
  return { primary: (rec && rec.primary) || 'Noto Sans', display: (rec && rec.display) || 'Noto Sans' };
}

// weights: styles the user picked by hand, keyed like the file's weight variables
// (Regular, Medium, SemiBold, Bold, DisplaySemiBold, DisplayBold).
export type LanguageEdit = { primary?: string; display?: string; weights?: Record<string, string> };
type Scope = 'latin' | 'indic';
type Kind = 'primary' | 'display';

const WEIGHT_TOKENS = ['Regular', 'Medium', 'SemiBold', 'Bold'] as const;
const DISPLAY_TOKENS = ['SemiBold', 'Bold'] as const;
const CSS_WEIGHT: Record<string, number> = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };

// Script specimen shown beside the language name, in a family that can render it.
const SPECIMEN: Record<string, { glyphs: string; fonts: string[] }> = {
  English:   { glyphs: 'Aa',  fonts: ['Noto Sans', 'Inter'] },
  Hindi:     { glyphs: 'अ आ', fonts: ['Noto Sans Devanagari', 'Anek Devanagari', 'Noto Sans'] },
  Marathi:   { glyphs: 'अ आ', fonts: ['Noto Sans Devanagari', 'Anek Devanagari', 'Noto Sans'] },
  Bengali:   { glyphs: 'অ আ', fonts: ['Noto Sans Bengali', 'Anek Bangla'] },
  Assamese:  { glyphs: 'অ আ', fonts: ['Noto Sans Bengali', 'Anek Bangla'] },
  Gujarati:  { glyphs: 'અ આ', fonts: ['Noto Sans Gujarati', 'Anek Gujarati'] },
  Kannada:   { glyphs: 'ಅ ಆ', fonts: ['Noto Sans Kannada', 'Anek Kannada'] },
  Malayalam: { glyphs: 'അ ആ', fonts: ['Noto Sans Malayalam', 'Anek Malayalam'] },
  Tamil:     { glyphs: 'அ ஆ', fonts: ['Noto Sans Tamil', 'Anek Tamil'] },
  Telugu:    { glyphs: 'అ ఆ', fonts: ['Noto Sans Telugu', 'Anek Telugu'] },
  Odia:      { glyphs: 'ଅ ଆ', fonts: ['Noto Sans Odia', 'Noto Sans Oriya', 'Anek Odia'] },
  Punjabi:   { glyphs: 'ਅ ਆ', fonts: ['Noto Sans Gurmukhi', 'Anek Gurmukhi', 'Tiro Gurmukhi'] },
};

/* Per-script font filtering.
   Installed families are matched on their script token, plus a small curated list for
   families that don't name the script. Noto Sans is a permanent exception for every
   Indic script: it carries the glyphs and keeps Latin line-height metrics, which is
   what the UX4G components are spaced for. */
const SCRIPT_TOKENS: Record<string, string[]> = {
  Hindi:     ['Devanagari'],
  Marathi:   ['Devanagari'],
  Bengali:   ['Bengali', 'Bangla'],
  Assamese:  ['Bengali', 'Bangla'],
  Gujarati:  ['Gujarati'],
  Kannada:   ['Kannada'],
  Malayalam: ['Malayalam'],
  Tamil:     ['Tamil'],
  Telugu:    ['Telugu'],
  Odia:      ['Odia', 'Oriya'],
  Punjabi:   ['Gurmukhi', 'Punjabi'],
};

const CURATED: Record<string, string[]> = {
  Hindi:     ['Mukta', 'Hind', 'Rozha One', 'Teko', 'Khand', 'Baloo 2', 'Kalam', 'Martel'],
  Marathi:   ['Mukta', 'Hind', 'Baloo 2', 'Martel'],
  Bengali:   ['Baloo Da 2', 'Hind Siliguri', 'Mina', 'Galada'],
  Assamese:  ['Baloo Da 2', 'Hind Siliguri'],
  Gujarati:  ['Mukta Vaani', 'Hind Vadodara', 'Baloo Bhai 2', 'Rasa', 'Shrikhand'],
  Kannada:   ['Baloo Tamma 2', 'Hind Vadodara'],
  Malayalam: ['Baloo Chettan 2', 'Gayathri', 'Manjari', 'Chilanka'],
  Tamil:     ['Mukta Malar', 'Hind Madurai', 'Baloo Thambi 2', 'Catamaran', 'Pavanam'],
  Telugu:    ['Mallanna', 'Ramabhadra', 'Suranna', 'Timmana', 'Gurajada', 'Dhurjati'],
  Odia:      ['Baloo Bhaina 2'],
  Punjabi:   ['Mukta Mahee', 'Baloo Paaji 2', 'Tiro Gurmukhi'],
};

// Always offered, whatever the script.
const ALWAYS = ['Noto Sans', 'Noto Sans Display'];

function familiesForLanguage(language: string, script: 'latin' | 'indic', families: string[]) {
  if (script === 'latin') return families;
  const tokens = SCRIPT_TOKENS[language] || [];
  const curated = CURATED[language] || [];
  const picked = families.filter(f => {
    if (ALWAYS.indexOf(f) !== -1) return true;
    if (curated.indexOf(f) !== -1) return true;
    return tokens.some(t => f.toLowerCase().indexOf(t.toLowerCase()) !== -1);
  });
  // Noto Sans first, then the script families alphabetically.
  const rank = (f: string) => (f === 'Noto Sans' ? 0 : ALWAYS.indexOf(f) !== -1 ? 1 : 2);
  return picked.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

// Which of Regular / Medium / SemiBold / Bold a family actually ships.
export function coverageOf(family: string | null, index: { family: string; styles: string[] }[]) {
  if (!family) return null;
  const entry = index.filter(f => f.family === family)[0];
  if (!entry) return null;
  const pick = (names: string[]) => names.filter(n => entry.styles.indexOf(n) !== -1)[0] || null;
  return {
    Regular:  pick(['Regular', 'Book', 'Normal']),
    Medium:   pick(['Medium']),
    SemiBold: pick(['SemiBold', 'Semi Bold', 'DemiBold', 'Demi Bold']),
    Bold:     pick(['Bold']),
  };
}

/* ---------- which weight each tier uses ---------- */
// One rule, shared by the card, the change count, the review and the apply, so what the
// card shows is exactly what gets written:
//   1. a weight the user picked by hand;
//   2. otherwise, while the family is the one the file already uses, the file's own weight;
//   3. otherwise the new family's matching style (or its nearest one).
export function weightKey(kind: 'primary' | 'display', token: string) {
  return kind === 'display' ? 'Display' + token : token;
}
export function familiesOf(lang: LanguageRow, edit: LanguageEdit) {
  const primary = edit.primary ?? lang.primary;
  return {
    primary, sourcePrimary: lang.primary,
    // A file without a Display variable keeps its display text on the default family.
    display: edit.display ?? lang.display ?? primary, sourceDisplay: lang.display ?? lang.primary,
  };
}
export function autoWeight(lang: LanguageRow, edit: LanguageEdit, kind: 'primary' | 'display', token: string,
                           fontIndex: { family: string; styles: string[] }[]): string {
  const f = familiesOf(lang, edit);
  const family = kind === 'primary' ? f.primary : f.display;
  const source = kind === 'primary' ? f.sourcePrimary : f.sourceDisplay;
  const fileValue = lang.weights[weightKey(kind, token)];
  if (family === source && fileValue) return fileValue;
  const cov: any = coverageOf(family, fontIndex) || (kind === 'primary' ? lang.coverage.primary : lang.coverage.display);
  if (!cov) return token;
  if (cov[token]) return cov[token];
  const near = nearestWeight(token as WeightKey, k => !!cov[k]);
  return near ? cov[near] : token;
}
export function effectiveWeight(lang: LanguageRow, edit: LanguageEdit, kind: 'primary' | 'display', token: string,
                                fontIndex: { family: string; styles: string[] }[]): string {
  return (edit.weights && edit.weights[weightKey(kind, token)]) || autoWeight(lang, edit, kind, token, fontIndex);
}
// Weights picked by hand that differ from the file, as review lines.
export function weightEditsOf(lang: LanguageRow, edit: LanguageEdit, kind: 'primary' | 'display') {
  const tokens = kind === 'primary' ? ['Regular', 'Medium', 'SemiBold', 'Bold'] : ['SemiBold', 'Bold'];
  const out: { label: string; before: string; after: string }[] = [];
  for (const t of tokens) {
    const k = weightKey(kind, t);
    const picked = edit.weights && edit.weights[k];
    if (picked && picked !== lang.weights[k]) out.push({ label: t, before: lang.weights[k] || '\u2014', after: picked });
  }
  return out;
}

const TIP_DEFAULT =
  "The default font drives every working text style: Heading, Title, Body and Label. It's mapped to the "
  + 'Font Family / Primary variable and used across the system UI.';
const TIP_DISPLAY =
  'The display font is reserved for large display sizes: hero headings and banners. It is mapped to the '
  + 'Font Family / Display variable and only applies at Display scale.';
const TIP_SCRIPT =
  'UX4G recommends Noto Sans for every script. Script-specific families carry their own line-height metrics, which makes text sit high inside '
  + 'components even when it is technically centred.';

function specimenFor(language: string, families: string[]) {
  const s = SPECIMEN[language];
  if (!s) return null;
  const font = s.fonts.filter(f => families.indexOf(f) !== -1)[0] || null;
  return font ? { glyphs: s.glyphs, font } : null;
}

/* ---------- field primitives ---------- */

function SourceField(props: { label?: string; value: string }) {
  return (
    <div style={{ width: COL1, flex: `0 0 ${COL1}px`, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {props.label && <span style={{ fontSize: 12, color: C.ink }}>{props.label}</span>}
      <div style={{
        height: FIELD_H, display: 'flex', alignItems: 'center', padding: '0 10px',
        background: C.srcBg, border: `1px solid ${C.srcLine}`, borderRadius: 7,
        color: C.muted, fontSize: 12, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
      }}>
        {props.value}
      </div>
    </div>
  );
}

function TargetSelect(props: {
  label?: string; value: string | null; placeholder: string;
  options: string[]; onChange: (v: string) => void; height?: number;
}) {
  const h = props.height ?? FIELD_H;
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {props.label && <span style={{ fontSize: 12, color: C.ink }}>{props.label}</span>}
      <div style={{
        position: 'relative', height: h, display: 'flex', alignItems: 'center',
        border: `1px solid ${C.tgtLine}`, borderRadius: 8, background: '#fff',
      }}>
        <select
          value={props.value ?? ''}
          onChange={e => props.onChange(e.target.value)}
          style={{
            appearance: 'none', WebkitAppearance: 'none', border: 0, background: 'transparent',
            width: '100%', height: '100%', padding: '0 32px 0 12px', fontSize: 12,
            color: props.value ? C.ink : C.muted, cursor: 'pointer', outline: 'none',
          }}
        >
          <option value="" disabled>{props.placeholder}</option>
          {props.options.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
        <Icon name="expand_more" size={16}
          style={{ position: 'absolute', right: 10, color: C.muted, pointerEvents: 'none' }} />
      </div>
    </div>
  );
}

/* Searchable font dropdown. A native <select> can't be typed into, so this is a
   button + portalled popup: the popup escapes the card's scroll container, and the
   search box filters the list as you type. */
function FontSelect(props: {
  label?: string; value: string | null; placeholder: string;
  startAt?: string | null;   // where the list opens: the font in use
  options: string[]; onChange: (v: string) => void; height?: number;
}) {
  const h = props.height ?? FIELD_H;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (!n) return props.options;
    const starts = props.options.filter(o => o.toLowerCase().indexOf(n) === 0);
    const rest = props.options.filter(o => o.toLowerCase().indexOf(n) > 0);
    return starts.concat(rest);
  }, [q, props.options]);

  useLayoutEffect(() => {
    if (!open) return;
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const maxH = 260;
    const below = window.innerHeight - r.bottom - 8;
    const top = below < maxH && r.top > below ? Math.max(8, r.top - Math.min(maxH, r.top - 8) - 4) : r.bottom + 4;
    setPos({ top, left: r.left, width: r.width });
    setActive(Math.max(0, props.options.indexOf(props.startAt || '')));
    window.setTimeout(() => searchRef.current && searchRef.current.focus(), 0);
  }, [open]);

  // Open at the font in use and carry on down from there, not at the top of the list.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!open || !pos || !list) return;
    const row = list.children[props.options.indexOf(props.startAt || '')] as HTMLElement | undefined;
    if (row) list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top;
  }, [open, pos]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (popRef.current && popRef.current.contains(t)) return;
      if (triggerRef.current && triggerRef.current.contains(t)) return;
      setOpen(false); setQ('');
    }
    function onScroll(e: Event) {
      if (popRef.current && popRef.current.contains(e.target as Node)) return;
      setOpen(false); setQ('');
    }
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  function commit(v: string) { props.onChange(v); setOpen(false); setQ(''); }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Escape') { setOpen(false); setQ(''); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(i + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter') { e.preventDefault(); if (filtered[active]) commit(filtered[active]); }
  }

  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {props.label && <span style={{ fontSize: 12, color: C.ink }}>{props.label}</span>}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(v => !v)}
        style={{
          height: h, display: 'flex', alignItems: 'center', gap: 6, width: '100%',
          border: `1px solid ${open ? 'var(--accent, #5B3FE8)' : C.tgtLine}`, borderRadius: 8,
          background: '#fff', padding: '0 10px 0 12px', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <span style={{
          flex: 1, minWidth: 0, fontSize: 12, overflow: 'hidden',
          whiteSpace: 'nowrap', textOverflow: 'ellipsis',
          color: props.value ? C.ink : C.muted,
        }}>{props.value || props.placeholder}</span>
        <Icon name="expand_more" size={16} style={{ color: C.muted, flex: '0 0 16px' }} />
      </button>

      {open && pos && createPortal(
        <div
          ref={popRef}
          onKeyDown={onKey}
          style={{
            position: 'fixed', top: pos.top, left: pos.left, width: pos.width, zIndex: 9999,
            background: '#fff', border: `1px solid ${C.tgtLine}`, borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)', overflow: 'hidden',
            display: 'flex', flexDirection: 'column', maxHeight: 260,
          }}
        >
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px',
            borderBottom: `1px solid ${C.line}`,
          }}>
            <Icon name="search" size={14} style={{ color: C.muted }} />
            <input
              ref={searchRef}
              value={q}
              onChange={e => { setQ(e.target.value); setActive(0); }}
              placeholder="Search fonts"
              style={{
                flex: 1, minWidth: 0, border: 0, outline: 'none', fontSize: 12,
                color: C.ink, background: 'transparent',
              }}
            />
          </div>
          <div ref={listRef} className="font-select-list" style={{ overflowY: 'auto' }}>
            {filtered.length === 0 && (
              <div style={{ padding: '10px 12px', fontSize: 11, color: C.muted }}>
                No font matches &ldquo;{q}&rdquo;
              </div>
            )}
            {filtered.map((o, i) => (
              <div
                key={o}
                onMouseEnter={() => setActive(i)}
                onClick={() => commit(o)}
                style={{
                  padding: '8px 12px', fontSize: 12, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: i === active ? 'rgba(var(--accent-rgb), 0.08)' : 'transparent',
                  color: o === props.value ? 'var(--accent, #5B3FE8)' : C.ink,
                  fontWeight: o === props.value ? 600 : 400,
                }}
              >
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden',
                               whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{o}</span>
                {o === props.value && <Icon name="check" size={14} />}
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function Arrow({ height }: { height: number }) {
  return (
    <div style={{
      width: ARROW_W, flex: `0 0 ${ARROW_W}px`, height,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon name="arrow_forward" size={16} style={{ color: C.muted }} />
    </div>
  );
}

/* ---------- the card ---------- */

function LanguageCard(props: {
  lang: LanguageRow;
  families: string[];
  fontIndex: { family: string; styles: string[] }[];
  edit: LanguageEdit;
  onEdit: (patch: LanguageEdit) => void;
  onReset: () => void;
}) {
  const { lang, families, fontIndex, edit, onEdit, onReset } = props;
  const [kind, setKind] = useState<Kind>('primary');

  const scriptFamilies = useMemo(
    () => familiesForLanguage(lang.name, lang.script, families),
    [lang.name, lang.script, families]
  );


  const chosenPrimary = edit.primary ?? null;
  const chosenDisplay = edit.display ?? null;
  const chosen = kind === 'primary' ? chosenPrimary : chosenDisplay;
  const source = kind === 'primary' ? lang.primary : lang.display;
  const tokens = kind === 'primary' ? WEIGHT_TOKENS : DISPLAY_TOKENS;

  // A font already bound (or just chosen) always stays selectable, even when the
  // script filter would hide it — otherwise the select silently snaps to another family.
  const options = useMemo(() => {
    const extras = [chosen, source].filter(
      (f): f is string => !!f && scriptFamilies.indexOf(f) === -1
    );
    return extras.length ? extras.concat(scriptFamilies) : scriptFamilies;
  }, [scriptFamilies, chosen, source]);

  const rec = recommendedFonts(lang);
  const atRecommended = (edit.primary || lang.primary) === rec.primary
    && (!lang.hasDisplayVariable || (edit.display || lang.display) === rec.display);
  const spec = specimenFor(lang.name, families);

  // Weight mapping: a family with only Regular collapses every tier onto Regular.
  const cov = useMemo(
    () => coverageOf(chosen || source, fontIndex)
      || (kind === 'primary' ? lang.coverage.primary : lang.coverage.display),
    [chosen, source, fontIndex, kind, lang.coverage]
  );
  const missing = cov ? WEIGHT_TOKENS.filter(t => !(cov as any)[t]) : [];
  const available = cov ? Object.keys(cov).filter(k => (cov as any)[k]) : [...WEIGHT_TOKENS];
  // The family's styles, plus whatever the tier uses now (the file's own value can be a
  // style the coverage lookup doesn't list), so the select never shows blank.
  const weightOptions = (token: string) => {
    const opts = available.map(a => (cov as any)[a] as string).filter(Boolean);
    const current = effectiveWeight(lang, edit, kind, token, fontIndex);
    return opts.indexOf(current) === -1 ? [current].concat(opts) : opts;
  };

  return (
    <div style={{
      border: `1px solid ${C.line}`, borderRadius: 10, padding: 16,
      display: 'flex', flexDirection: 'column', gap: 20, background: C.cardBg,
    }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 20, fontWeight: 500, color: C.ink }}>{lang.name}</span>
        {spec && (
          <span style={{ fontSize: 15, fontWeight: 500, color: C.specimen, fontFamily: `"${spec.font}", sans-serif` }}>
            {spec.glyphs}
          </span>
        )}
        {atRecommended && lang.isDefault && (
          <span style={{
            fontSize: 10, fontWeight: 500, color: 'var(--accent, #5B3FE8)',
            background: C.pillBg, borderRadius: 11, padding: '3px 9px',
          }}>UX4G Default</span>
        )}
        <span style={{ flex: 1 }} />
        <button
          type="button"
          onClick={onReset}
          disabled={atRecommended}
          style={{
            background: 'none', border: 0, padding: 0, fontSize: 11, fontWeight: 500,
            cursor: atRecommended ? 'default' : 'pointer',
            color: atRecommended ? C.disabled : 'var(--accent, #5B3FE8)',
          }}
        >
          {lang.isDefault ? 'Reset to default' : 'Reset to recommended'}
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Default font / Display font */}
        <div style={{ display: 'flex', gap: 20, borderBottom: `1px solid ${C.line}` }}>
          {([['primary', 'Default font', TIP_DEFAULT], ['display', 'Display font', TIP_DISPLAY]] as [Kind, string, string][])
            .filter(([k]) => k === 'primary' || lang.hasDisplayVariable)
            .map(([k, label, tip]) => {
              const on = kind === k;
              return (
                <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 7, cursor: 'pointer' }}
                     onClick={() => setKind(k)}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{
                      fontSize: 12, fontWeight: on ? 600 : 400,
                      color: on ? 'var(--accent, #5B3FE8)' : C.muted,
                    }}>{label}</span>
                    <Tooltip text={tip}>
                      <span style={{ display: 'inline-flex' }}>
                        <Icon name="info" size={14} style={{ color: C.muted }} />
                      </span>
                    </Tooltip>
                  </span>
                  <span style={{ height: 2, background: on ? 'var(--accent, #5B3FE8)' : 'transparent' }} />
                </div>
              );
            })}
        </div>

        {/* mapping table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-tour="typo-edit-panel">
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <SourceField label="Source font" value={source || '—'} />
            <Arrow height={FIELD_H} />
            <FontSelect
              label="Target font"
              value={chosen}
              startAt={chosen || source}
              placeholder="Select a font to apply"
              options={options}
              onChange={v => onEdit(kind === 'primary' ? { primary: v } : { display: v })}
            />
          </div>

          {chosen && missing.length > 0 && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start',
                          paddingLeft: COL1 + 8 + ARROW_W, fontSize: 11, color: '#9A6B00' }}>
              <Icon name="info" size={13} style={{ color: '#9A6B00', flex: '0 0 13px' }} />
              <span>
                {chosen} has no {missing.join(', ')} weight{missing.length > 1 ? 's' : ''}.
                {' '}Those tiers fall back to the nearest style it ships.
              </span>
            </div>
          )}

          {/* weight rows appear only once a font has been chosen */}
          {chosen && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {tokens.map(token => (
                <div key={token} style={{ display: 'flex', gap: 8, alignItems: 'center', height: ROW_H }}>
                  <div style={{
                    width: COL1, flex: `0 0 ${COL1}px`, height: ROW_H,
                    display: 'flex', alignItems: 'center', paddingLeft: 14,
                    fontSize: 12, fontWeight: CSS_WEIGHT[token] || 400, color: C.muted,
                  }}>{token}</div>
                  <Arrow height={ROW_H} />
                  <TargetSelect
                    value={effectiveWeight(lang, edit, kind, token, fontIndex)}
                    placeholder="—"
                    options={weightOptions(token)}
                    onChange={v => {
                      // Picking what the tier would use anyway is no edit, so it isn't counted.
                      const k = weightKey(kind, token);
                      const next = { ...(edit.weights || {}) };
                      if (v === autoWeight(lang, edit, kind, token, fontIndex)) delete next[k]; else next[k] = v;
                      onEdit({ weights: next });
                    }}
                    height={ROW_H}
                  />
                </div>
              ))}
            </div>
          )}

          {!chosen && cov === null && source && (
            <span style={{ fontSize: 11, color: C.muted }}>
              {source} is not installed in this file. Install it on your machine and restart Figma, or pick another family.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- script scope + card list ---------- */

export default function LanguageTypography(props: {
  languages: LanguageRow[];
  families: string[];
  fontIndex?: { family: string; styles: string[] }[];
  edits: Record<string, LanguageEdit>;
  onEdit: (modeId: string, patch: LanguageEdit) => void;
  onResetLanguage: (modeId: string) => void;
  typeScaleButton?: ReactNode;
}) {
  const { languages, families, fontIndex = [], edits, onEdit, onResetLanguage, typeScaleButton } = props;
  const [scope, setScope] = useState<Scope>('latin');

  const counts = useMemo(() => ({
    latin: languages.filter(l => l.script === 'latin').length,
    indic: languages.filter(l => l.script === 'indic').length,
  }), [languages]);
  const visible = useMemo(() => languages.filter(l => l.script === scope), [languages, scope]);

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', minHeight: 0 }}
      data-tour="language"
    >
      {/* Script + Type scale preview share one line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span className="section-title">Script</span>
        <Tooltip text={TIP_SCRIPT}>
          <span style={{ display: 'inline-flex' }}>
            <Icon name="info" size={14} style={{ color: C.muted }} />
          </span>
        </Tooltip>
        <span style={{ flex: 1 }} />
        {typeScaleButton}
      </div>

      <div style={{
        display: 'flex', gap: 4, padding: 3, borderRadius: 8,
        background: '#fff', border: `1px solid ${C.line}`,
      }}>
        {([['latin', 'Latin'], ['indic', 'Indic']] as [Scope, string][]).map(([k, label]) => {
          const on = scope === k;
          return (
            <button key={k} type="button" onClick={() => setScope(k)}
              style={{
                flex: 1, padding: '7px 10px', borderRadius: 6, border: 0, cursor: 'pointer',
                background: on ? C.pillBg : 'transparent',
                fontSize: 12, fontWeight: on ? 600 : 500,
                color: on ? 'var(--accent, #5B3FE8)' : C.muted,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              }}>
              {label}
              <span style={{ fontSize: 10, color: on ? 'var(--accent, #5B3FE8)' : C.muted, opacity: on ? 0.75 : 1 }}>
                {counts[k]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Own scroll region: the scope toggle stays put while 11 Indic cards scroll. */}
      <div
        className="body--scroll lang-scroll"
        style={{
          flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12,
          paddingRight: 4, marginRight: -4, paddingBottom: 4,
        }}
      >
        {visible.map(l => (
          <LanguageCard
            key={l.id}
            lang={l}
            families={families}
            fontIndex={fontIndex}
            edit={edits[l.id] || {}}
            onEdit={patch => onEdit(l.id, patch)}
            onReset={() => onResetLanguage(l.id)}
          />
        ))}
      </div>
    </div>
  );
}

export function LegacyStructurePill(props: { onShowSteps: () => void }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: 8,
      background: '#FFF6E5', border: '1px solid #F0D9A8',
    }}>
      <Icon name="info" size={14} style={{ color: '#9A6B00' }} />
      <div style={{ flex: 1 }}>
        <strong style={{ fontSize: 12, color: '#5C4300' }}>This file is on an older UX4G version</strong>
        <p style={{ margin: '4px 0 0', fontSize: 11, color: '#7A5B10' }}>
          No multilingual Language collection, so typography is set once for the whole file.
          Update to theme each language separately.
        </p>
        <button type="button" onClick={props.onShowSteps}
          style={{ marginTop: 6, fontSize: 11, background: 'none', border: 0, padding: 0,
                   cursor: 'pointer', color: 'var(--accent, #5B3FE8)' }}>
          How to update
        </button>
      </div>
    </div>
  );
}
