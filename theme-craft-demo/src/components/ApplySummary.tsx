import { Icon } from './Icon';
import { Button } from './Button';

export type ColorChange = { name: string; changed: boolean; before: string; after: string };
// A weight tier whose style changes, listed under its font (e.g. SemiBold: Medium → Bold).
export type WeightDetail = { label: string; before: string; after: string };
export type FontChange = { name: string; changed: boolean; before: string; after: string; details?: WeightDetail[] };

// Noto Sans ships its display cut inside the family, as "Display Medium", "Display Bold"…
// Under a row already named Display that prefix only repeats itself, so drop it there.
const styleLabel = (s: string) => s.replace(/^Display\s+/i, '');

type Props = {
  colors: ColorChange[];   // Primary / Secondary / Tertiary (representative 500 swatch)
  anyColor: boolean;
  typo: FontChange[];      // Default font / Display font
  anyTypo: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

// Unified review dialog: shows a Colours section and a Typography section, each
// with a before → after preview (or "No change …"). "Apply to file" writes
// everything that changed across both, in one action.
export function ApplySummary({ colors, anyColor, typo, anyTypo, onCancel, onConfirm }: Props) {
  const nothing = !anyColor && !anyTypo;

  const colorRow = (r: ColorChange) => (
    <div className="apply-row" key={r.name}>
      <div className={`apply-status ${r.changed ? 'ok' : 'skip'}`}>
        <Icon name={r.changed ? 'check' : 'remove'} size={12} weight={700} />
      </div>
      <div className="apply-row-text">
        <span className="lbl">{r.name}</span>
        {r.changed ? (
          <span className="apply-ba">
            <span className="apply-sw" style={{ background: r.before }} />
            <span className="apply-ba-val">{r.before}</span>
            <Icon name="arrow_forward" size={13} weight={600} />
            <span className="apply-sw" style={{ background: r.after }} />
            <span className="apply-ba-val strong">{r.after}</span>
          </span>
        ) : (
          <span className="dtl skip">No change</span>
        )}
      </div>
    </div>
  );

  const fontRow = (r: FontChange) => (
    <div className="apply-row" key={r.name}>
      <div className={`apply-status ${r.changed ? 'ok' : 'skip'}`}>
        <Icon name={r.changed ? 'check' : 'remove'} size={12} weight={700} />
      </div>
      <div className="apply-row-text">
        <span className="lbl">{r.name}</span>
        {r.changed ? (
          <>
            {r.before !== r.after ? (
              <span className="apply-ba">
                <span className="apply-ba-val">{r.before}</span>
                <Icon name="arrow_forward" size={13} weight={600} />
                <span className="apply-ba-val strong">{r.after}</span>
              </span>
            ) : (
              <span className="dtl">{r.after} · font unchanged</span>
            )}
            {(r.details || []).map(d => (
              <span className="apply-ba apply-ba-weight" key={d.label}>
                <span className="apply-ba-tier">{d.label} weight</span>
                <span className="apply-ba-val">{styleLabel(d.before)}</span>
                <Icon name="arrow_forward" size={13} weight={600} />
                <span className="apply-ba-val strong">{styleLabel(d.after)}</span>
              </span>
            ))}
          </>
        ) : (
          <span className="dtl skip">No change</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="scrim" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Review changes before applying</h2>
          <button className="modal-x" onClick={onCancel} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body">
          <div className="apply-section">
            <div className="apply-section-head"><Icon name="palette" size={14} weight={600} /> Colours</div>
            {anyColor
              ? <div className="apply-summary">{colors.map(colorRow)}</div>
              : <div className="apply-empty">No change in colours</div>}
          </div>

          <div className="apply-section">
            <div className="apply-section-head"><Icon name="text_fields" size={14} weight={600} /> Typography</div>
            {anyTypo
              ? <div className="apply-summary">{typo.map(fontRow)}</div>
              : <div className="apply-empty">No change in typography</div>}
          </div>
        </div>
        <div className="modal-foot">
          <Button onClick={onCancel}>Cancel</Button>
          <Button intent="primary" disabled={nothing} onClick={onConfirm}>Apply to file</Button>
        </div>
      </div>
    </div>
  );
}
