import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatOklch } from '../lib/oklch';

// Figma's plugin window blocks navigator.clipboard, so copy through a hidden field.
export function copyText(text: string): boolean {
  const back = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand('copy');
  field.remove();
  back?.focus({ preventScroll: true });
  return ok;
}

// Small card under the hovered swatch: its hex code and the same colour in OKLCH.
export function SwatchCard({ hex, anchor, copied }: { hex: string; anchor: HTMLElement; copied: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const card = ref.current;
    if (!card) return;
    const r = anchor.getBoundingClientRect();
    const frame = anchor.closest('.plugin')?.getBoundingClientRect();
    const minX = (frame?.left ?? 0) + 8;
    const maxX = (frame?.right ?? window.innerWidth) - 8 - card.offsetWidth;
    const bottom = (frame?.bottom ?? window.innerHeight) - 8;
    // Start under the shade number, so the row of numbers stays readable.
    const below = (anchor.parentElement || anchor).getBoundingClientRect().bottom + 6;
    setPos({
      top: below + card.offsetHeight > bottom ? r.top - 8 - card.offsetHeight : below,
      left: Math.max(minX, Math.min(r.left + r.width / 2 - card.offsetWidth / 2, maxX)),
    });
  }, [anchor]);

  return createPortal(
    <div ref={ref} className="swatch-card" style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}>
      <strong role="status">{copied ? 'Copied' : hex.toUpperCase()}</strong>
      <span>{formatOklch(hex)}</span>
    </div>,
    document.body
  );
}
