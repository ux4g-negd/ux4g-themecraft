import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; arrow: number } | null>(null);

  // Position below the trigger, but clamp within the plugin frame so it never clips
  // off the iframe edge in Figma; the arrow tracks the trigger centre.
  useLayoutEffect(() => {
    if (!open) return;
    const el = triggerRef.current, tip = tipRef.current;
    if (!el || !tip) return;
    const r = el.getBoundingClientRect();
    const frame = (el.closest('.plugin') as HTMLElement | null)?.getBoundingClientRect();
    const minX = (frame?.left ?? 0) + 8;
    const maxRight = (frame?.right ?? window.innerWidth) - 8;
    const w = tip.offsetWidth;
    const center = r.left + r.width / 2;
    let left = center - w / 2;
    if (left + w > maxRight) left = maxRight - w;
    if (left < minX) left = minX;
    setPos({ top: r.bottom + 8, left, arrow: center - left });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onScroll() { setOpen(false); }
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [open]);

  return (
    <>
      <span
        ref={triggerRef}
        className="tooltip-trigger"
        tabIndex={0}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={text}
      >
        {children}
      </span>
      {open && createPortal(
        <div
          ref={tipRef}
          className="tooltip-portal"
          style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, visibility: pos ? 'visible' : 'hidden' }}
          role="tooltip"
        >
          <span className="tooltip-arrow" style={{ left: pos?.arrow ?? 0 }} />
          <span className="tooltip-body">{text}</span>
        </div>,
        document.body
      )}
    </>
  );
}
