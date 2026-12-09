// Brisa Lab Studio — busca de gravações em domínio público / CC0 no Wikimedia Commons.
// Tudo acontece no seu navegador: sem conta, sem chave, sem download manual.
// Só são aceitos arquivos marcados como CC0 ou domínio público; o autor, a licença e
// o link da página de cada arquivo ficam registrados junto com o áudio.

const API = 'https://commons.wikimedia.org/w/api.php';

/** Atalhos para instrumentos do mundo (termo de busca em inglês, que é como o Commons cataloga). */
export const WORLD_GROUPS = [
  { name: 'Tibetanos e budistas', items: [
    ['Tigela tibetana', 'singing bowl'], ['Tigela do Himalaia', 'tibetan bowl'], ['Tingsha', 'tingsha'], ['Damaru', 'damaru'],
    ['Dungchen', 'dungchen'], ['Gyaling', 'gyaling'], ['Drilbu / sino ritual', 'tibetan bell'], ['Gongo tibetano', 'gong'],
  ] },
  { name: 'Indianos e hindus', items: [
    ['Sitar', 'sitar'], ['Tanpura', 'tanpura'], ['Bansuri', 'bansuri'], ['Tabla', 'tabla'], ['Harmônio', 'harmonium'], ['Santoor', 'santoor'],
    ['Sarangi', 'sarangi'], ['Sarod', 'sarod'], ['Rudra veena', 'veena'], ['Mridangam', 'mridangam'], ['Manjira', 'manjira'],
  ] },
  { name: 'Indígenas e tradicionais', items: [
    ['Flauta nativa americana', 'native american flute'], ['Siku / zampoña', 'siku'], ['Quena', 'quena'], ['Antara / flauta de pã', 'pan flute'],
    ['Didgeridoo', 'didgeridoo'], ['Maracá', 'maracas'], ['Tambor de armação', 'frame drum'], ['Flauta de bambu', 'bamboo flute'], ['Tambores cerimoniais', 'ceremonial drum'],
  ] },
  { name: 'Melódicos e meditativos', items: [
    ['Handpan / hang', 'hang drum'], ['Steel tongue drum', 'tongue drum'], ['Kalimba', 'kalimba'], ['Celesta', 'celesta'], ['Harpa', 'harp'],
    ['Glockenspiel', 'glockenspiel'], ['Caixinha de música', 'music box'], ['Monocórdio', 'monochord'],
  ] },
  { name: 'Percussão e ambiência', items: [
    ['Gongo', 'gong'], ['Sinos de vento', 'wind chimes'], ['Sinos de templo', 'temple bell'], ['Carrilhão', 'chimes'],
    ['Pau de chuva', 'rainstick'], ['Ocean drum', 'ocean drum'], ['Tambor xamânico', 'shaman drum'],
  ] },
  { name: 'Natureza (gravações reais)', items: [
    ['Canto de pássaro', 'bird song'], ['Sabiá / tordo', 'thrush song'], ['Rouxinol', 'nightingale'], ['Melro', 'blackbird song'],
    ['Pássaros ao amanhecer', 'dawn chorus'], ['Coruja', 'owl call'], ['Rã', 'frog call'], ['Sapo', 'toad call'], ['Grilo', 'cricket chirp'],
    ['Cigarra', 'cicada'], ['Chuva leve', 'light rain'], ['Chuva', 'rain sound'], ['Vento nas folhas', 'wind leaves'], ['Riacho', 'stream water'],
    ['Fonte de água', 'fountain water'], ['Ondas do mar', 'ocean waves'], ['Fogueira', 'campfire'], ['Trovão', 'thunder'],
  ] },
];

const stripHtml = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Classifica a licença: 'cc0', 'pd' ou null (não aceita). */
export function freeLicense(meta = {}) {
  const lic = String(meta.License?.value || '').toLowerCase();
  const short = String(meta.LicenseShortName?.value || '').toLowerCase();
  if (lic === 'cc0' || /^cc0/.test(short) || /cc-zero/.test(short)) return 'cc0';
  if (lic === 'pd' || /^pd($|-)/.test(lic) || /public domain|domínio público|dominio publico/.test(short)) return 'pd';
  return null;
}

/** Busca arquivos de áudio livres. Retorna [{ title, name, page, url, mp3, size, license, author, desc }]. */
export async function searchCommons(term, limit = 40) {
  const p = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: '6', gsrlimit: String(limit),
    gsrsearch: `${term} filetype:audio`, prop: 'videoinfo|imageinfo',
    viprop: 'url|mime|size|extmetadata|derivatives', iiprop: 'url|mime|size|extmetadata',
    viextmetadatafilter: 'License|LicenseShortName|Artist|ImageDescription', iiextmetadatafilter: 'License|LicenseShortName|Artist|ImageDescription',
  });
  const res = await fetch(`${API}?${p}`);
  if (!res.ok) throw new Error('Wikimedia Commons respondeu ' + res.status);
  const j = await res.json();
  const pages = Object.values(j.query?.pages || {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const out = [];
  for (const pg of pages) {
    const info = pg.videoinfo?.[0] || pg.imageinfo?.[0];
    if (!info || !/^audio\/|^application\/ogg|^video\/(ogg|webm)/.test(info.mime || '')) continue;
    const meta = info.extmetadata || {};
    const license = freeLicense(meta);
    if (!license) continue;
    const mp3 = (pg.videoinfo?.[0]?.derivatives || []).find((d) => /audio\/mpeg/.test(d.type || ''))?.src || null;
    const name = pg.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ');
    out.push({ title: pg.title, name, page: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(pg.title)}`,
      url: info.url, mp3, mime: info.mime, size: info.size || 0, license, author: stripHtml(meta.Artist?.value).slice(0, 120) || 'desconhecido',
      licName: stripHtml(meta.LicenseShortName?.value) || (license === 'cc0' ? 'CC0' : 'Domínio público'), desc: stripHtml(meta.ImageDescription?.value).slice(0, 140) });
  }
  return out;
}

/** Baixa o arquivo (de preferência a versão MP3, que todo navegador toca). */
export async function downloadCommons(item) {
  const urls = [item.mp3, item.url].filter(Boolean);
  let lastErr;
  for (const u of urls) {
    try {
      const res = await fetch(u);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      const ctx = new OfflineAudioContext(1, 1, 48000);
      const ab = await ctx.decodeAudioData(await blob.arrayBuffer()); // confirma que o navegador consegue tocar
      return { blob, duration: ab.duration, type: blob.type || (u.endsWith('.mp3') ? 'audio/mpeg' : item.mime) };
    } catch (e) { lastErr = e; }
  }
  throw new Error('não consegui baixar/decodificar (' + (lastErr?.message || 'erro') + ')');
}
