import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { Button } from './Button';

export type TourStep = {
  // data-tour attribute of the element to spotlight; null = centered intro card.
  target: string | null;
  tab: 'colors' | 'typography';
  title: string;
  body: React.ReactNode;
};

type Rect = { top: number; left: number; width: number; height: number };
type CardPos = { top: number; left: number; place: 'below' | 'above' | 'over' | 'center' };

type Props = {
  steps: TourStep[];
  index: number;
  onNext: () => void;
  onBack: () => void;
  onClose: () => void;
};

const CARD_W = 280;
const GAP = 12;   // gap between spotlight and card
const PAD = 8;    // spotlight padding around the target

export function Tour({ steps, index, onNext, onBack, onClose }: Props) {
  const step = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  const cardRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [cardPos, setCardPos] = useState<CardPos | null>(null);

  // 1) Find + measure the target (relative to the plugin frame). Retries across
  //    frames because a tab switch can take a moment to show the target. Both tabs
  //    stay mounted, so a target can exist twice (e.g. each tab's footer): use the
  //    one that is actually visible.
  useLayoutEffect(() => {
    const plugin = document.querySelector('.plugin') as HTMLElement | null;
    if (!plugin) return;
    let raf = 0;
    let tries = 0;
    const measure = () => {
      if (!step.target) { setRect(null); return; }
      const el = Array.from(plugin.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`))
        .find(n => n.offsetWidth > 0 && n.offsetHeight > 0) || null;
      if (!el) { if (tries++ < 40) raf = requestAnimationFrame(measure); return; }
      el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      const pr = plugin.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - pr.top, left: r.left - pr.left, width: r.width, height: r.height });
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [step.target, index]);

  // 2) Place the card once it (and the rect) are known — below the target if there's
  //    room, otherwise above; centred for the intro step.
  useLayoutEffect(() => {
    const plugin = document.querySelector('.plugin') as HTMLElement | null;
    if (!plugin) return;
    const pr = plugin.getBoundingClientRect();
    const ch = cardRef.current?.offsetHeight ?? 150;
    const cw = cardRef.current?.offsetWidth ?? CARD_W;

    if (!step.target || !rect) {
      setCardPos({ top: (pr.height - ch) / 2, left: (pr.width - cw) / 2, place: 'center' });
      return;
    }
    let left = rect.left + rect.width / 2 - cw / 2;
    left = Math.max(GAP, Math.min(left, pr.width - cw - GAP));

    const belowTop = rect.top + rect.height + PAD + GAP;
    let top: number;
    let place: CardPos['place'];
    if (belowTop + ch <= pr.height - GAP) {
      top = belowTop; place = 'below';
    } else {
      const aboveTop = rect.top - PAD - GAP - ch;
      if (aboveTop >= GAP) { top = aboveTop; place = 'above'; }
      else { top = Math.max(GAP, pr.height - ch - GAP); place = 'over'; }
    }
    setCardPos({ top, left, place });
  }, [rect, step.target, index]);

  // Keyboard: Esc closes, arrows / Enter navigate.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); isLast ? onClose() : onNext(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (!isFirst) onBack(); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isFirst, isLast, onNext, onBack, onClose]);

  const spotStyle = rect
    ? { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }
    : undefined;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={`Tour step ${index + 1} of ${steps.length}`}>
      {/* Click-blocker. For the centred intro it also paints the dim (no spotlight to do it). */}
      <div className={`tour-block ${rect ? '' : 'is-dim'}`} onClick={(e) => e.stopPropagation()} />

      {rect && <div className="tour-spot" style={spotStyle} />}

      <div
        ref={cardRef}
        className={`tour-card ${cardPos ? `place-${cardPos.place}` : ''}`}
        style={{ top: cardPos?.top ?? 0, left: cardPos?.left ?? 0, width: CARD_W, visibility: cardPos ? 'visible' : 'hidden' }}
      >
        <div className="tour-card-head">
          <span className="tour-step-count">{index + 1} / {steps.length}</span>
          <button type="button" className="tour-skip" onClick={onClose}>Skip</button>
        </div>
        <h3 className="tour-card-title">{step.title}</h3>
        <p className="tour-card-body">{step.body}</p>
        <div className="tour-card-actions">
          <div className="tour-nav">
            {!isFirst && (
              <Button size="sm" onClick={onBack}>Back</Button>
            )}
            <Button
              size="sm"
              intent="primary"
              onClick={isLast ? onClose : onNext}
              iconRight={isLast ? undefined : <Icon name="arrow_forward" size={14} weight={600} />}
            >
              {isFirst ? 'Start tour' : isLast ? 'Done' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
