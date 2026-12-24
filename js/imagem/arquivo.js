// Guarda e abre as imagens do editor de imagens (v2.0): fotos das camadas, resultados de pincel/recorte e os arquivos que saem.
// Os resultados de edição ficam no IndexedDB com o tipo 'imagem/edit', para não aparecerem nas bibliotecas de fotos do app.
import { PICS } from '../capa-editor.js';
import { mk, srcW, srcH } from './ajustes.js';
import { pdfFrom } from './paineis.js';
import { FONTS, fontCss } from '../video/elements.js';

const OPEN_MAX = 4096; // maior lado de uma foto aberta para editar
const KEEP = 14; // quantas imagens ficam abertas além das que a arte usa (desfazer rápido)
const saving = new Map(); // edições ainda sendo gravadas: não podem sair da memória

/** Abre um arquivo de imagem (inclui SVG) já reduzido ao limite. */
export async function openPic(blob) {
  let bmp = null; if (blob.type === 'imagem/edit') blob = new Blob([blob], { type: 'image/png' }); // edição vinda de outro aparelho
  try { bmp = await createImageBitmap(blob); } catch {
    const url = URL.createObjectURL(blob), im = new Image();
    try { im.src = url; await im.decode(); const w = im.naturalWidth || 1024, h = im.naturalHeight || 1024, c = mk(w, h); c.getContext('2d').drawImage(im, 0, 0, w, h); bmp = c; } finally { URL.revokeObjectURL(url); }
  }
  const k = Math.min(1, OPEN_MAX / Math.max(srcW(bmp), srcH(bmp))); if (k === 1) return bmp;
  const c = mk(srcW(bmp) * k, srcH(bmp) * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return c;
}

export function createStore({ db, getMedia, toast }) {
  const toBlob = (cv, type, q) => new Promise((r) => cv.toBlob(r, type, q));
  /** Resultado de pincel, recorte ou retoque: aparece na hora e é gravado em seguida. */
  function newEdit(cv) {
    const id = 'm' + Date.now() + Math.random().toString(36).slice(2, 7) + '_edit'; PICS.set(id, cv);
    const job = (async () => { try { const blob = await toBlob(cv, 'image/png'); if (!blob) throw new Error('imagem grande demais'); await db.set('media', id, { name: 'Edição de imagem', type: 'imagem/edit', blob, added: Date.now() }); saving.delete(id); } catch (e) { toast('Não consegui guardar esta edição no aparelho: ' + (e.message || e)); } })();
    saving.set(id, job); return id;
  }
  /** Imagem pronta para desenhar; null se não existir ou não for imagem. */
  async function pic(id) {
    if (!id) return null; if (PICS.has(id)) return PICS.get(id);
    const it = await getMedia(id).catch(() => null); if (!it?.blob || !/^(image|imagem)\//.test(it.type || it.blob.type || 'image/')) return null;
    try { const im = await openPic(it.blob); PICS.set(id, im); return im; } catch { return null; }
  }
  /** Abre as imagens das camadas e solta as que ninguém usa há mais tempo. */
  async function loadPics(items, also = []) {
    const use = new Set([...items.map((x) => x.mediaId), ...also].filter(Boolean));
    for (const x of items) if (x.type === 'imagem') await pic(x.mediaId);
    const idle = [...PICS.keys()].filter((id) => !use.has(id) && !saving.has(id));
    for (const id of idle.slice(0, Math.max(0, idle.length - KEEP))) PICS.delete(id);
  }
  /** Apaga do aparelho edições antigas (mais de 1 dia) que nenhum projeto usa. */
  async function clean(live) {
    const old = (await db.keys('media')).filter((id) => /_edit$/.test(id) && Date.now() - parseInt(String(id).slice(1, 14), 10) > 864e5); if (!old.length) return 0;
    let all = JSON.stringify(live); for (const [, v] of (await db.all('kv'))) all += typeof v === 'string' ? v : v && !(v instanceof Blob) ? JSON.stringify(v) : '';
    let n = 0; for (const id of old) if (!all.includes(id)) { await db.del('media', id); n++; }
    return n;
  }
  return { newEdit, pic, loadPics, clean, settled: () => Promise.all(saving.values()) };
}

/** Todas as letras do app prontas antes de desenhar (o canvas não espera a fonte carregar). */
export async function loadFonts(list = FONTS) {
  if (!globalThis.document?.fonts?.load) return;
  await Promise.all(list.flatMap((f) => ['400', '700'].map((w) => document.fonts.load(`${w} 40px ${fontCss(f.v)}`).catch(() => {}))));
}

/** Arquivo final: JPG, PNG, WebP ou PDF. maxMB: limite do YouTube nas capas (0 = sem limite). */
export async function artBlob(cv, { fmt = 'jpg', q = 0.94, maxMB = 0, toast }) {
  const toB = (c, type, k) => new Promise((r) => c.toBlob(r, type, k)), fits = (b) => b && (!maxMB || b.size <= maxMB * 1048576);
  if (fmt === 'png' || fmt === 'webp') {
    const b = await toB(cv, 'image/' + fmt, fmt === 'webp' ? q : undefined);
    if (b && b.type !== 'image/' + fmt) toast('Este navegador não gera WebP; baixei em PNG.');
    if (fits(b)) return b; if (b) toast(`Passou de ${maxMB} MB; baixei em JPG.`);
  }
  const flat = mk(cv.width, cv.height), g = flat.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, flat.width, flat.height); g.drawImage(cv, 0, 0); // JPG não tem transparência
  let b = await toB(flat, 'image/jpeg', q); while (b && !fits(b) && q > 0.5) { q -= 0.06; b = await toB(flat, 'image/jpeg', q); }
  return fmt === 'pdf' && b ? pdfFrom(b, flat.width, flat.height, Math.max(cv.width, cv.height) >= 1700 ? 300 : 96) : b;
}
