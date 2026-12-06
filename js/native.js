// Ponte com o app Android (APK). No navegador, tudo aqui fica desligado.
export const N = (typeof window !== 'undefined' && window.LampadaNative) || null;
export const isNative = !!N;
export function nativeShareFile(name, type, text) { try { N.shareFile(name, type, text); return true; } catch { return false; } }
export function nativeShareText(title, text) { try { N.shareText(title, text); return true; } catch { return false; } }
export function nativePrint(title) { try { N.print(title); return true; } catch { return false; } }
export function nativeCopy(text) { try { N.copy(text); return true; } catch { return false; } }
export function keepAwake(on) { try { N?.keepAwake(!!on); } catch {} }
export const appInfo = () => { try { return JSON.parse(N.info()); } catch { return null; } };
