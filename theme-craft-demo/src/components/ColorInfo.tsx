import { Icon } from './Icon';
import { Button } from './Button';
import { contrastRatio } from '../lib/wcag';
import { inFigma, postToPlugin } from '../lib/bridge';
import type { Ramp } from '../lib/ramp';

const STOPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const UX4G_COLOR_URL = 'https://www.ux4g.gov.in/foundations/color';

// Plain-language explainer of how Theme Craft builds colour shades.
export function ColorInfo({ ramp, picked, onClose }: { ramp: Ramp; picked: string; onClose: () => void }) {
  const c600 = contrastRatio(ramp['600'], '#FAFAFA');
  const openSite = () => {
    if (inFigma()) postToPlugin({ type: 'open-url', url: UX4G_COLOR_URL });
    else window.open(UX4G_COLOR_URL, '_blank', 'noopener');
  };
  return (
    <div className="scrim" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ci-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="ci-title">How your colours are made</h2>
          <button className="modal-x" onClick={onClose} aria-label="Close"><Icon name="close" size={18} weight={500} /></button>
        </div>
        <div className="modal-body ci">
          <section>
            <p>You pick one colour. Theme Craft turns it into 11 shades, from a pale tint (50) to a deep shade (950), spaced evenly from light to dark.</p>
            <div className="ci-ramp" aria-label="Your Primary shades">
              {STOPS.map(s => (
                <div key={s} className={`ci-sw${s === '600' ? ' on' : ''}`}>
                  <i style={{ background: ramp[s] }} />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3>Which shade to use</h3>
            <ul>
              <li><b>600 for buttons, links and focus.</b> It always reads clearly with white text: at least 4.7 to 1, above the 4.5 the accessibility standard asks for. Yours is {c600.toFixed(2)} to 1.</li>
              <li><b>700 and 800</b> for hover and pressed.</li>
              <li><b>50 and 100</b> for pale backgrounds, like a selected chip or a message.</li>
              <li><b>300 in dark mode</b> for buttons and links.</li>
            </ul>
          </section>

          <section>
            <h3>Your exact colour is kept</h3>
            <p>The colour you picked ({picked.toUpperCase()}) is saved as its own variable, <code>Colors/Primary/Source</code>, after you apply. It may sit between two shades, because the shades are spaced for readability first.</p>
          </section>

          <section>
            <h3>Why we calculate in OKLCH</h3>
            <p>You pick a hex colour and you get hex colours back. OKLCH is only used in between, to work out the shades.</p>
            <p>A hex code tells a screen how to mix light. It doesn’t tell us how bright the colour looks to people. OKLCH does, with three numbers:</p>
            <ul>
              <li><b>L, lightness:</b> how light or dark it looks.</li>
              <li><b>C, chroma:</b> how vivid it is.</li>
              <li><b>H, hue:</b> which colour it is: violet, saffron, green.</li>
            </ul>
            <p>Equal steps in lightness look like equal steps, the hue stays steady from light to dark, and readability can be checked reliably.</p>
          </section>

          <section>
            <h3>How the shades are worked out</h3>
            <ol>
              <li>Your hex colour is converted to OKLCH.</li>
              <li>Its hue is kept for every shade.</li>
              <li>Lightness is spaced evenly, from very light at 50 to deep at 950.</li>
              <li>Vividness follows your colour: soft colours stay soft, bold colours stay bold, within what screens can show. Greys stay grey.</li>
              <li>600 is checked against white text and darkened slightly if needed.</li>
              <li>Each shade is converted back to a hex code and saved in your Figma variables.</li>
            </ol>
          </section>

          <button type="button" className="ci-link" onClick={openSite}>
            See the UX4G colour system on ux4g.gov.in
            <Icon name="open_in_new" size={16} weight={500} />
          </button>
        </div>
        <div className="modal-foot">
          <Button onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}
