import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HexAlphaColorPicker } from 'react-colorful';
import { Icon } from './Icon';
import { Button } from './Button';
import { inFigma, postToPlugin, onPluginMessage } from '../lib/bridge';
import { parseHexPaste } from '../lib/ramp';

type Mode = 'Hex' | 'RGB' | 'HSL';

declare global {
  interface Window { EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> } }
}

/* ---------- Colour conversions ---------- */
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16)
  };
}
function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return ('#' + c(r) + c(g) + c(b)).toUpperCase();
}
function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
      case g: h = ((b - r) / d + 2); break;
      case b: h = ((r - g) / d + 4); break;
    }
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

/* ---------- Picker ---------- */
type Props = {
  anchorRef: React.RefObject<HTMLElement>;
  color: string;          // hex including #
  onChange: (hex: string) => void;   // commit (on Apply)
  onPreview?: (hex: string) => void; // live, uncommitted preview while editing
  onClose: () => void;
};

export function ColorPicker({ anchorRef, color, onChange, onPreview, onClose }: Props) {
  const [mode, setMode] = useState<Mode>('Hex');
  const [alphaPct, setAlphaPct] = useState(100);
  const [draft, setDraft] = useState(color);
  // Raw text in the Hex field — kept in sync with the live draft (so picking a
  // colour updates it) while still allowing partial typing.
  const [hexText, setHexText] = useState(color.replace('#', '').toUpperCase());
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  // Picking from the canvas: waiting for the sandbox, and what it said.
  const [picking, setPicking] = useState(false);
  const [pickNote, setPickNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const pickTimer = useRef<number | undefined>(undefined);

  // Sync draft with external color changes (when picker is opened fresh)
  useEffect(() => { setDraft(color); }, [color]);
  // Reflect the live draft in the Hex field (on pick, RGB/HSL edit, eyedropper…)
  useEffect(() => { setHexText(draft.replace('#', '').toUpperCase()); }, [draft]);

  // Update the working draft AND push a live (uncommitted) preview to the swatch.
  function setDraftLive(h: string) {
    setDraft(h);
    onPreview?.(h);
  }

  function applyChange() {
    onChange(draft);
    onClose();
  }

  // Position the popup relative to the anchor swatch.
  // Measures the rendered popover so we can flip above when it would overflow the bottom.
  useLayoutEffect(() => {
    const a = anchorRef.current;
    const pop = popRef.current;
    if (!a || !pop) return;
    const r = a.getBoundingClientRect();
    const w = pop.offsetWidth || 296;
    const h = pop.offsetHeight || 320;
    const m = 8; // margin from the bounds edge

    // Constrain to the plugin frame (= the iframe/window inside Figma, the card in dev preview).
    const frame = a.closest('.plugin') as HTMLElement | null;
    const b = frame
      ? frame.getBoundingClientRect()
      : ({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight } as DOMRect);

    let left: number;
    let top: number;
    // Prefer placing the picker to the RIGHT of the swatch so the swatch stays visible
    // (matters for the accent colours, where you want to see the colour you're editing).
    const rightOf = r.right + m;
    if (rightOf + w <= b.right - m) {
      left = rightOf;
      top = r.top;
      if (top + h > b.bottom - m) top = Math.max(b.top + m, b.bottom - h - m);
      if (top < b.top + m) top = b.top + m;
    } else {
      // Not enough room on the right — fall back to centred under the swatch, flipping above on overflow.
      left = r.left + r.width / 2 - w / 2;
      if (left + w > b.right - m) left = b.right - w - m;
      if (left < b.left + m) left = b.left + m;
      top = r.bottom + m;
      if (top + h > b.bottom - m) {
        const above = r.top - h - m;
        top = above >= b.top + m ? above : Math.max(b.top + m, b.bottom - h - m);
      }
    }
    setPos({ top, left });
  }, [anchorRef, mode]);

  // Close on outside click + Escape
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (popRef.current?.contains(t)) return;
      if (anchorRef.current?.contains(t)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef, onClose]);

  const rgb = hexToRgb(draft);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const colorWithAlpha = draft + Math.round((alphaPct / 100) * 255).toString(16).padStart(2, '0');

  // Figma's plugin frame has no screen eyedropper (the Web EyeDropper API needs a secure
  // context, which the frame isn't). So inside Figma the button takes the colour of the
  // layer selected on the canvas instead. The browser demo keeps the native eyedropper.
  const inPlugin = inFigma();
  const canPick = inPlugin || !!window.EyeDropper;

  useEffect(() => {
    if (!inPlugin) return;
    const off = onPluginMessage((m) => {
      if (m.type !== 'selection-color') return;
      window.clearTimeout(pickTimer.current);
      setPicking(false);
      if (typeof m.hex === 'string') {
        setDraftLive(m.hex.toUpperCase());
        setAlphaPct(Math.round((typeof m.alpha === 'number' ? m.alpha : 1) * 100));
        setPickNote({ kind: 'ok', text: 'Picked from \u201c' + m.layer + '\u201d' });
      } else {
        setPickNote({ kind: 'error', text: m.error || 'Could not pick a colour.' });
      }
    });
    return () => { off(); window.clearTimeout(pickTimer.current); };
    // setDraftLive only reads stable setters and onPreview, which the parent keeps for the picker's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inPlugin]);

  async function pick() {
    setPickNote(null);
    if (inPlugin) {
      setPicking(true);
      postToPlugin({ type: 'pick-selection-color' });
      window.clearTimeout(pickTimer.current);
      pickTimer.current = window.setTimeout(() => {
        setPicking(false);
        setPickNote({ kind: 'error', text: 'Figma did not answer. Try again.' });
      }, 4000);
      return;
    }
    if (!window.EyeDropper) return;
    try {
      const ed = new window.EyeDropper();
      const res = await ed.open();
      setDraftLive(res.sRGBHex.toUpperCase());
    } catch { /* user cancelled */ }
  }

  const pickTitle = inPlugin
    ? 'Pick from selection \u00b7 use the colour of the layer selected on the canvas'
    : 'Eyedropper \u00b7 sample any colour on screen';

  return createPortal(
    <div
      ref={popRef}
      className="cp-popover"
      style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="cp-canvas">
        <HexAlphaColorPicker
          color={colorWithAlpha}
          onChange={(c) => {
            const base = c.length > 7 ? c.slice(0, 7) : c;
            const a = c.length > 7 ? parseInt(c.slice(7, 9) || 'ff', 16) : 255;
            setDraftLive(base.toUpperCase());
            setAlphaPct(Math.round((a / 255) * 100));
          }}
        />
      </div>

      <div className="cp-footer">
        <div className="cp-mode-row">
        {canPick && (
          <button
            type="button"
            className="cp-eyedropper"
            onClick={pick}
            disabled={picking}
            title={pickTitle}
            aria-label={inPlugin ? 'Pick colour from selected layer' : 'Eyedropper'}
          >
            <Icon name="colorize" size={16} weight={500} />
          </button>
        )}

        <div className="cp-tabs" role="tablist">
          {(['Hex', 'RGB', 'HSL'] as Mode[]).map(m => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={`cp-tab ${mode === m ? 'active' : ''}`}
              onClick={() => setMode(m)}
            >{m}</button>
          ))}
        </div>
        </div>

        {pickNote && (
          <div className={`cp-pick-note ${pickNote.kind}`} role="status">{pickNote.text}</div>
        )}

        <div className="cp-inputs">
          {mode === 'Hex' && (
            <>
              <label className="cp-input cp-input-wide">
                <input
                  type="text"
                  value={hexText}
                  spellCheck={false}
                  // No maxLength: it would cut a pasted "#512EB7" to "#512EB" before the "#" is
                  // stripped. onChange keeps the field to six hex digits instead.
                  onPaste={(e) => {
                    const p = parseHexPaste(e.clipboardData.getData('text'));
                    if (!p) return;
                    e.preventDefault();
                    setDraftLive(p.hex);
                    setHexText(p.hex.slice(1));
                    if (p.alpha !== null) setAlphaPct(Math.round(p.alpha * 100));
                  }}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 6).toUpperCase();
                    setHexText(v);
                    if (v.length === 6) setDraftLive('#' + v);
                  }}
                />
              </label>
              <label className="cp-input cp-input-pct">
                <input
                  type="number"
                  min={0} max={100}
                  value={alphaPct}
                  onChange={(e) => setAlphaPct(Math.max(0, Math.min(100, +e.target.value)))}
                />
                <span className="cp-input-unit">%</span>
              </label>
            </>
          )}
          {mode === 'RGB' && (
            <>
              {(['R', 'G', 'B'] as const).map((ch, i) => {
                const val = [rgb.r, rgb.g, rgb.b][i];
                return (
                  <label key={ch} className="cp-input">
                    <span className="cp-input-label">{ch}</span>
                    <input
                      type="number"
                      min={0} max={255}
                      value={val}
                      onChange={(e) => {
                        const next = { ...rgb, [ch.toLowerCase()]: Math.max(0, Math.min(255, +e.target.value)) };
                        setDraftLive(rgbToHex(next.r, next.g, next.b));
                      }}
                    />
                  </label>
                );
              })}
              <label className="cp-input cp-input-pct">
                <input
                  type="number"
                  min={0} max={100}
                  value={alphaPct}
                  onChange={(e) => setAlphaPct(Math.max(0, Math.min(100, +e.target.value)))}
                />
                <span className="cp-input-unit">%</span>
              </label>
            </>
          )}
          {mode === 'HSL' && (
            <>
              {(['H', 'S', 'L'] as const).map((ch) => {
                const val = ch === 'H' ? hsl.h : ch === 'S' ? hsl.s : hsl.l;
                const max = ch === 'H' ? 360 : 100;
                return (
                  <label key={ch} className="cp-input">
                    <span className="cp-input-label">{ch}</span>
                    <input
                      type="number"
                      min={0} max={max}
                      value={val}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(max, +e.target.value));
                        const next = { ...hsl, [ch === 'H' ? 'h' : ch === 'S' ? 's' : 'l']: v };
                        setDraftLive(hslToHex(next.h, next.s, next.l));
                      }}
                    />
                  </label>
                );
              })}
              <label className="cp-input cp-input-pct">
                <input
                  type="number"
                  min={0} max={100}
                  value={alphaPct}
                  onChange={(e) => setAlphaPct(Math.max(0, Math.min(100, +e.target.value)))}
                />
                <span className="cp-input-unit">%</span>
              </label>
            </>
          )}
        </div>

        <div className="cp-apply-row">
          <Button onClick={onClose}>Cancel</Button>
          <Button intent="primary" onClick={applyChange}>Apply</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
