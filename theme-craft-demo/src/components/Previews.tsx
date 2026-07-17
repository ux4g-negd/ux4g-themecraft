import type { Ramp } from '../lib/ramp';
import type { FontEntry, ScaleFamily } from '../lib/fonts';
import { SCALE_FAMILIES, SCALE_ROWS } from '../lib/fonts';
import { Icon } from './Icon';
import { UXButton, UXTextField, UXTag, VariantGroup } from './UX4G';

/* ---------- Semantic Preview Content (no wrapper) ---------- */
export function SemanticPreviewContent({ ramp, tertiaryRamp }: { ramp: Ramp | null; tertiaryRamp: Ramp | null }) {
  if (!ramp) return <div className="t-caption">Set a valid Primary colour to see the semantic preview.</div>;
  const items = [
    { hex: ramp['500'], stop: '500', label: 'Primary CTA · default' },
    { hex: ramp['600'], stop: '600', label: 'Primary CTA · hover · Link text' },
    { hex: ramp['700'], stop: '700', label: 'Primary CTA · pressed' },
    { hex: ramp['200'], stop: '200', label: 'Primary CTA · disabled' },
    { hex: ramp['400'], stop: '400', label: 'Focus ring' },
    { hex: ramp['50'],  stop: '50',  label: 'Primary background tint' },
    { hex: ramp['100'], stop: '100', label: 'Subtle tint (cards)' }
  ];
  return (
    <>
      <div className="cp-block" style={{ gap: 10 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Primary semantics</div>
        <div className="sem-list">
          {items.map(it => (
            <div key={it.stop} className="sem-row">
              <div className="sem-sw" style={{ background: it.hex }} />
              <div className="sem-meta">
                <span className="t-label">{it.label}</span>
                <span className="t-caption">Primary/{it.stop}  ·  {it.hex}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {tertiaryRamp && (
        <div className="cp-block" style={{ gap: 10 }}>
          <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Tertiary semantics</div>
          <div className="sem-list">
            <div className="sem-row">
              <div className="sem-sw" style={{ background: tertiaryRamp['500'] }} />
              <div className="sem-meta">
                <span className="t-label">Tertiary accent badge</span>
                <span className="t-caption">Tertiary/500  ·  {tertiaryRamp['500']}</span>
              </div>
            </div>
            <div className="sem-row">
              <div className="sem-sw" style={{ background: tertiaryRamp['50'] }} />
              <div className="sem-meta">
                <span className="t-label">Tertiary background</span>
                <span className="t-caption">Tertiary/50  ·  {tertiaryRamp['50']}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="banner info" style={{ marginTop: 0, marginBottom: 0 }}>
        <span className="ic"><Icon name="info" size={16} weight={500} filled /></span>
        <span className="txt">Secondary has no semantic mapping, not shown here</span>
      </div>
    </>
  );
}

/* ---------- Component Preview Content ---------- */
export function ComponentPreviewContent({ ramp }: { ramp: Ramp | null }) {
  if (!ramp) return <div className="t-caption">Set a valid Primary colour to see the component preview.</div>;
  return (
    <>
      <div className="cp-block" style={{ gap: 14 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Button</div>
        <VariantGroup title="Filled">
          <UXButton label="Default" size="S" type="filled" state="default" ramp={ramp} />
          <UXButton label="Hover" size="S" type="filled" state="hover" ramp={ramp} />
          <UXButton label="Disabled" size="S" type="filled" state="disabled" ramp={ramp} />
        </VariantGroup>
        <VariantGroup title="Outlined">
          <UXButton label="Default" size="S" type="outlined" state="default" ramp={ramp} />
          <UXButton label="Hover" size="S" type="outlined" state="hover" ramp={ramp} />
        </VariantGroup>
      </div>
      <div className="cp-block" style={{ gap: 14 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Text Field</div>
        <VariantGroup title="Filled">
          <UXTextField label="Full name" state="filled" value="Citizen of India" caption="As per Aadhaar" ramp={ramp} />
        </VariantGroup>
      </div>
      <div className="cp-block" style={{ gap: 14 }}>
        <div className="t-label" style={{ fontSize: 11, color: '#1E1E1E' }}>Tag</div>
        <VariantGroup title="Tonal">
          <UXTag label="Neutral" color="neutral" ramp={ramp} />
          <UXTag label="Brand" color="brand" ramp={ramp} />
          <UXTag label="Success" color="success" ramp={ramp} />
          <UXTag label="Warning" color="warning" ramp={ramp} />
          <UXTag label="Error" color="error" ramp={ramp} />
        </VariantGroup>
      </div>
    </>
  );
}

/* ---------- Type Scale Preview Content ---------- */
export function TypeScalePreviewContent({
  uiFont, displayFont, activeFamily, setActiveFamily
}: {
  uiFont: FontEntry; displayFont: FontEntry;
  activeFamily: ScaleFamily; setActiveFamily: (f: ScaleFamily) => void;
}) {
  return (
    <>
      <div className="scale-pills">
        {SCALE_FAMILIES.map(f => (
          <button
            key={f}
            className={`scale-pill ${f === activeFamily ? 'active' : ''}`}
            onClick={() => setActiveFamily(f)}
          >{f}</button>
        ))}
      </div>
      <div>
        {SCALE_ROWS[activeFamily].map(row => {
          const family = activeFamily === 'Display' ? displayFont : uiFont;
          return (
            <div key={row.name} className="scale-row">
              <span className="scale-meta">{row.name}  ·  {row.size}/{row.lh}  ·  {row.weight}</span>
              <span
                className="scale-sample"
                style={{
                  fontFamily: family.cssFamily,
                  fontSize: row.size,
                  lineHeight: `${row.lh}px`,
                  fontWeight: row.cssWeight
                }}
              >{row.sample}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
