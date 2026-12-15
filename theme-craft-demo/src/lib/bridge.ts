// Thin messaging layer between the plugin UI (this React app, in an iframe) and the
// Figma sandbox (code.ts). In the browser demo there is no sandbox, so inFigma() is
// false and the app just runs on its defaults.

export type PluginMessage = { type: string; [k: string]: any };

export function inFigma(): boolean {
  return typeof window !== 'undefined' && window.parent !== window;
}

export function postToPlugin(message: PluginMessage): void {
  // pluginId '*' is safe here: only our plugin runs in this frame.
  try { parent.postMessage({ pluginMessage: message, pluginId: '*' }, '*'); } catch { /* not in Figma */ }
}

export function onPluginMessage(handler: (msg: PluginMessage) => void): () => void {
  function listener(e: MessageEvent) {
    const m = e.data && e.data.pluginMessage;
    if (m && typeof m.type === 'string') handler(m);
  }
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}
