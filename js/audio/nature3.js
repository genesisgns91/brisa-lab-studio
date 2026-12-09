// Brisa Lab Studio — sons de natureza a partir de GRAVAÇÕES REAIS em domínio público (CC0 / PD).
// Os arquivos ficam em samples/nat/*.mp3 (origem e licença em LICENCAS.md).
// O gerador recebe a gravação já decodificada (smp = [esquerda, direita]) e monta um loop
// circular do tamanho pedido: trechos de pontos diferentes da gravação, emendados com
// crossfades longos de potência constante, então não há clique nem repetição óbvia.

/** Monta um loop circular de n amostras a partir da gravação. */
export function loopRec(smp, n, sr, r, opts = {}) {
  if (!smp || !smp[0]?.length) throw new Error('Gravação não carregada');
  const [A, B] = smp, L = A.length;
  const X = Math.max(64, Math.min(Math.round(sr * 2.5), Math.floor(L / 6), Math.floor(n / 4)));
  // quantos trechos: cada um tem step + X amostras e precisa caber na gravação
  let K = 1;
  while (n / K + X > L) K++;
  const step = n / K, seg = Math.ceil(step) + X;
  const l = new Float32Array(n), rr = new Float32Array(n);
  for (let k = 0; k < K; k++) {
    const pos = Math.round(k * step);
    const src = Math.floor(r() * Math.max(1, L - seg));
    for (let i = 0; i < seg; i++) {
      // janela: sobe nos primeiros X e desce nos últimos X (potência constante: sen/cos)
      let w = 1;
      if (i < X) w = Math.sin((i / X) * Math.PI / 2);
      else if (i >= seg - X) w = Math.cos(((i - (seg - X)) / X) * Math.PI / 2);
      const j = (pos + i - X + n * 2) % n; // começa X antes: a subida cruza com a descida do trecho anterior
      l[j] += A[src + i] * w; rr[j] += B[src + i] * w;
    }
  }
  // nível parecido entre gravações (RMS alvo), sem passar do teto de pico
  let ss = 0, pk = 0;
  for (let i = 0; i < n; i += 4) { ss += l[i] * l[i] + rr[i] * rr[i]; }
  for (let i = 0; i < n; i++) { const a = Math.abs(l[i]), b = Math.abs(rr[i]); if (a > pk) pk = a; if (b > pk) pk = b; }
  const rms = Math.sqrt(ss / (n / 2));
  const target = Math.pow(10, (opts.db ?? -22) / 20);
  const g = Math.min(rms > 0 ? target / rms : 1, pk > 0 ? 0.9 / pk : 1);
  for (let i = 0; i < n; i++) { l[i] *= g; rr[i] *= g; }
  return [l, rr];
}

const amt = (label = 'Intensidade', def = 0.5) => ({ key: 'amt', label, type: 'range', min: 0, max: 1, step: 0.05, def });
const REAL = '🎙️ ';

// rec = arquivo em samples/nat; db = nível médio do loop; lp = abafar suave (0..1) para "intensidade" baixa
export const SOUNDS3 = [
  { id: 'rChuvaTelha', rec: 'chuvaTelha', name: REAL + 'Chuva suave no telhado', group: 'Chuva', icon: '🌧️', db: -22 },
  { id: 'rChuvaJanela', rec: 'chuvaJanela', name: REAL + 'Chuva na janela entreaberta', group: 'Chuva', icon: '🪟', db: -22 },
  { id: 'rTempestade', rec: 'tempestade', name: REAL + 'Chuva com trovões ao longe', group: 'Chuva', icon: '⛈️', db: -21 },
  { id: 'rVentoArbustos', rec: 'ventoArbustos', name: REAL + 'Vento nos arbustos', group: 'Vento', icon: '🍃', db: -24 },
  { id: 'rVento', rec: 'ventoFelix', name: REAL + 'Vento suave', group: 'Vento', icon: '🌬️', db: -24 },
  { id: 'rRio', rec: 'rio', name: REAL + 'Rio correndo', group: 'Água', icon: '🏞️', db: -22 },
  { id: 'rRiacho', rec: 'riachoGluckose', name: REAL + 'Riacho entre pedras', group: 'Água', icon: '💧', db: -23 },
  { id: 'rAguaFio', rec: 'aguaFio', name: REAL + 'Fio de água (fonte pequena)', group: 'Água', icon: '⛲', db: -24 },
  { id: 'rOndas', rec: 'ondasPacifico', name: REAL + 'Ondas do mar', group: 'Água', icon: '🌊', db: -21 },
  { id: 'rPassarosFloresta', rec: 'passarosFloresta', name: REAL + 'Pássaros na floresta calma', group: 'Pássaros', icon: '🐦', db: -25 },
  { id: 'rPassarosManha', rec: 'passarosManha', name: REAL + 'Pássaros pela manhã', group: 'Pássaros', icon: '🌅', db: -25 },
  { id: 'rFloresta', rec: 'floresta', name: REAL + 'Floresta (pássaros e folhas)', group: 'Pássaros', icon: '🌳', db: -25 },
  { id: 'rGrilos', rec: 'grilosPerto', name: REAL + 'Grilos de perto', group: 'Insetos', icon: '🦗', db: -26 },
  { id: 'rNoiteVerao', rec: 'noiteVerao', name: REAL + 'Noite de verão (grilos)', group: 'Insetos', icon: '🌙', db: -26 },
  { id: 'rRa', rec: 'ra', name: REAL + 'Rã coaxando', group: 'Sapos e rãs', icon: '🐸', db: -26 },
  { id: 'rLareira', rec: 'lareiraInchadney', name: REAL + 'Lareira crepitando', group: 'Fogo', icon: '🔥', db: -24 },
  // v1.14: radio aporee (archive.org, Public Domain Mark) e Wikimedia Commons (CC0)
  { id: 'rBambuzal', rec: 'bambuzal', name: REAL + 'Bambuzal ao vento', group: 'Vento', icon: '🎋', db: -25 },
  { id: 'rBambuRangendo', rec: 'bambuRangendo', name: REAL + 'Bambus rangendo ao vento', group: 'Vento', icon: '🎍', db: -26 },
  { id: 'rVentoCapim', rec: 'ventoCapim', name: REAL + 'Vento no capim (campo aberto)', group: 'Vento', icon: '🌾', db: -25 },
  { id: 'rAmanhecerMinas', rec: 'amanhecerMinas', name: REAL + 'Amanhecer na roça (Minas Gerais)', group: 'Pássaros', icon: '🇧🇷', db: -25 },
  { id: 'rPatosLago', rec: 'patosLago', name: REAL + 'Patos e cisnes no lago', group: 'Pássaros', icon: '🦆', db: -26 },
  { id: 'rSinosKoshi', rec: 'sinosKoshi', name: REAL + 'Sinos de vento (Koshi)', group: 'Sinos', icon: '🎐', db: -26 },
  // v1.15: mais gravações do radio aporee (Public Domain Mark): mantras, templos, fontes, pardais
  { id: 'rKirtan', rec: 'kirtan', name: REAL + 'Kirtan Hare Krishna (harmônio e mridanga)', group: 'Mantras e templos', icon: '🕉️', db: -25 },
  { id: 'rSinosRishikesh', rec: 'sinosRishikesh', name: REAL + 'Sinos de templo em Rishikesh (puja)', group: 'Mantras e templos', icon: '🔔', db: -27 },
  { id: 'rSinosDelhi', rec: 'sinosDelhi', name: REAL + 'Sinos da prece da noite (Índia)', group: 'Mantras e templos', icon: '🛕', db: -27 },
  { id: 'rCantoNepal', rec: 'cantoNepal', name: REAL + 'Canto devocional de mulheres (Nepal)', group: 'Mantras e templos', icon: '🪷', db: -26 },
  { id: 'rMongesJapao', rec: 'mongesJapao', name: REAL + 'Monges budistas cantando sutras (Japão)', group: 'Mantras e templos', icon: '☸️', db: -25 },
  { id: 'rCantoShitennoji', rec: 'cantoShitennoji', name: REAL + 'Canto em uníssono com sino (templo japonês)', group: 'Mantras e templos', icon: '⛩️', db: -26 },
  { id: 'rMongesMongolia', rec: 'mongesMongolia', name: REAL + 'Monges cantando em templo antigo (Mongólia)', group: 'Mantras e templos', icon: '📿', db: -25 },
  { id: 'rDungchen', rec: 'dungchen', name: REAL + 'Trompa tibetana (dungchen) em drone', group: 'Mantras e templos', icon: '📯', db: -27 },
  { id: 'rTamborMao', rec: 'tamborMao', name: REAL + 'Tambor de mão meditativo (xamânico)', group: 'Mantras e templos', icon: '🥁', db: -26 },
  { id: 'rOrgaoIgreja', rec: 'orgaoIgreja', name: REAL + 'Órgão de igreja (início da missa)', group: 'Mantras e templos', icon: '⛪', db: -27 },
  { id: 'rFogueira', rec: 'fogueira', name: REAL + 'Fogueira ao ar livre (anoitecer)', group: 'Fogo', icon: '🏕️', db: -25 },
  { id: 'rFonteJardim', rec: 'fonteJardim', name: REAL + 'Fonte de jardim (Roma)', group: 'Água', icon: '⛲', db: -24 },
  { id: 'rSabia', rec: 'sabia', name: REAL + 'Sabiá-laranjeira cantando', group: 'Pássaros', icon: '🐦', db: -27 },
  { id: 'rPardais', rec: 'pardais', name: REAL + 'Pardais e estorninhos no jardim', group: 'Pássaros', icon: '🐦', db: -26 },
  // v1.18 — ambientes internos (radio aporee, domínio público; conferidos sem música de fundo)
  { id: 'rCafeMovimentado', rec: 'cafeMovimentado', name: REAL + 'Café movimentado (conversas e xícaras)', group: 'Viagem e cidade', icon: '☕', db: -27 },
  { id: 'rCafeCalmo', rec: 'cafeCalmo', name: REAL + 'Café calmo de manhã', group: 'Viagem e cidade', icon: '☕', db: -27 },
  { id: 'rCafeToquio', rec: 'cafeToquio', name: REAL + 'Cafezinho em Tóquio (relógios)', group: 'Viagem e cidade', icon: '🕰️', db: -28 },
  { id: 'rBibliotecaSilenciosa', rec: 'bibliotecaSilenciosa', name: REAL + 'Biblioteca silenciosa', group: 'Foco', icon: '📚', db: -30 },
  { id: 'rBibliotecaLeitura', rec: 'bibliotecaLeitura', name: REAL + 'Sala de leitura (páginas e passos)', group: 'Foco', icon: '📖', db: -29 },
  { id: 'rSalaMeditacao', rec: 'salaMeditacao', name: REAL + 'Cabana de retiro budista (silêncio)', group: 'Meditação', icon: '🛖', db: -30 },
].map((s) => ({ ...s, real: true, controls: [amt('Intensidade', 0.6)] }));

/** Geradores: o loop da gravação; "intensidade" baixa abafa e abaixa um pouco (soa mais distante). */
export const GEN3 = Object.fromEntries(SOUNDS3.map((s) => [s.id, (n, sr, L, r, p, smp) => {
  const [l, rr] = loopRec(smp, n, sr, r, { db: s.db });
  const a = p.amt ?? 0.6;
  if (a < 0.98) {
    // filtro passa-baixa de 1 polo: mais aberto com intensidade alta
    const fc = 900 + a * a * 14000, k = 1 - Math.exp(-2 * Math.PI * fc / sr), g = 0.55 + a * 0.45;
    let y1 = 0, y2 = 0;
    // aquece o filtro com o fim do loop: a emenda circular fica sem clique
    for (let i = Math.max(0, n - sr); i < n; i++) { y1 += k * (l[i] - y1); y2 += k * (rr[i] - y2); }
    const dry = a * 0.6, wet = 1 - dry;
    for (let i = 0; i < n; i++) { y1 += k * (l[i] - y1); y2 += k * (rr[i] - y2); l[i] = (l[i] * dry + y1 * wet) * g; rr[i] = (rr[i] * dry + y2 * wet) * g; }
  }
  return [l, rr];
}]));

/**
 * Sons sintéticos que não ficaram naturais: saem das listas (continuam funcionando em projetos
 * antigos) ou passam a usar uma gravação real parecida.
 */
export const HIDE_SYNTH = ['chuvaFolhasGotas', 'chuvaPoca', 'gotasAgua', 'lagoMarolas', 'bolhas', 'sinosBambu',
  'avBemtevi', 'avRolinha'];
export const REMAP_TO_REAL = {
  chuvaLeve: 'chuvaTelha', riacho: 'rio', riachoCalmo: 'riachoGluckose', fonteSuave: 'aguaFio',
  ventoFolhasSuave: 'ventoArbustos', ventoCampo: 'ventoCapim', bambuzal: 'bambuzal', avPatos: 'patosLago', fonteJardim: 'fonteJardim', avPardal: 'pardais', avSabia: 'sabia', chuvaJanela: 'chuvaJanela', biblioteca: 'bibliotecaLeitura',
};
