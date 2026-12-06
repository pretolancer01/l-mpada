// Conversa com o processo paralelo (js/engine.js). Tudo que é pesado roda lá, para a tela nunca travar.
let worker = null, seq = 0;
const calls = new Map();

function start() {
  if (worker) return worker;
  worker = new Worker(new URL('./engine.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const { id, ok, result, error, progress } = e.data;
    const c = calls.get(id); if (!c) return;
    if (progress !== undefined) return c.onProgress && c.onProgress(progress);
    calls.delete(id);
    ok ? c.resolve(result) : c.reject(new Error(error));
  };
  worker.onerror = (e) => {
    for (const c of calls.values()) c.reject(new Error(e.message || 'Falha no processo paralelo'));
    calls.clear(); worker = null; // será recriado na próxima chamada
  };
  return worker;
}

export function call(type, args = {}, onProgress) {
  const w = start();
  const id = ++seq;
  return new Promise((resolve, reject) => {
    calls.set(id, { resolve, reject, onProgress });
    w.postMessage({ id, type, args });
  });
}
