// Controle de qualidade de um vídeo pronto: mede o que não dá para ver nem ouvir sem assistir. Só FFmpeg, grátis.
// Port para Node dos testes do qa_video.py do video-director (github.com/win4r/video-director, MIT, Copyright (c) 2026
// win4r), com os mesmos limites: quadro 0, piscadas de um quadro, saltos, cortes contra o plano, tela travada, quadros
// lisos, volume e pico, silêncios. Ficou de fora a medida do tamanho do texto, que pede a caixa de cada texto.
import { basename } from 'node:path';

const LARGURA = 192; // quadros de análise pequenos e em cinza: bastam para diferença e contraste

export function mediana(v) {
  const s = [...v].filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return 0;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Trechos [início, fim) de valores verdadeiros seguidos.
export function trechos(mascara) {
  const out = [];
  let ini = null;
  mascara.forEach((m, i) => {
    if (m && ini === null) ini = i;
    else if (!m && ini !== null) { out.push([ini, i]); ini = null; }
  });
  if (ini !== null) out.push([ini, mascara.length]);
  return out;
}

const razao = (s) => { const [a, b] = String(s).split('/').map(Number); return a && b ? a / b : 0; };

export function sondar(caminho, rodar) {
  const r = rodar('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,avg_frame_rate:format=duration', '-of', 'json', caminho]);
  if (r.status !== 0) throw new Error(`O ffprobe não leu ${basename(caminho)}`);
  const j = JSON.parse(r.stdout), v = j.streams.find((s) => s.codec_type === 'video');
  if (!v) throw new Error('O arquivo não tem imagem');
  const nominal = razao(v.r_frame_rate), media = razao(v.avg_frame_rate);
  return {
    w: v.width, h: v.height, fps: nominal || media, duracao: Number(j.format.duration),
    variavel: !!(nominal && media) && Math.abs(nominal - media) / nominal > 0.01, som: j.streams.some((s) => s.codec_type === 'audio'),
  };
}

// Altura par dos quadros de análise, na proporção do vídeo.
export const alturaDeAnalise = (w, h) => Math.max(2, Math.round((LARGURA * h) / w / 2) * 2);

// Estatísticas por quadro a partir dos quadros crus em cinza: brilho, contraste, diferença para o anterior (d) e
// diferença entre o anterior e o seguinte (salto, guardado no índice do meio).
export function estatisticas(buf, w = LARGURA, h) {
  const tam = w * h, n = Math.floor(buf.length / tam);
  if (!n) throw new Error('Nenhum quadro decodificado');
  const media = new Array(n), desvio = new Array(n), d = new Array(n).fill(0), salto = new Array(n).fill(NaN);
  const dif = (a, b) => { let s = 0; for (let k = 0; k < tam; k++) s += Math.abs(buf[a * tam + k] - buf[b * tam + k]); return s / tam; };
  for (let i = 0; i < n; i++) {
    let s = 0, s2 = 0;
    for (let k = 0; k < tam; k++) { const x = buf[i * tam + k]; s += x; s2 += x * x; }
    media[i] = s / tam; desvio[i] = Math.sqrt(Math.max(0, s2 / tam - media[i] ** 2));
    if (i > 0) d[i] = dif(i, i - 1);
    if (i > 0 && i < n - 1) salto[i] = dif(i + 1, i - 1);
  }
  return { n, media, desvio, d, salto };
}

export function analisarImagem(st, fps, { congelado = 1, epsCongelado = 0.25 } = {}) {
  const { d, salto, n } = st;
  const med = n > 2 ? mediana(d.slice(1)) : 0;
  // Piscada: o quadro i difere dos dois vizinhos, mas o anterior e o seguinte são quase iguais.
  const limPiscada = Math.max(2, 4 * med), piscadas = [];
  for (let i = 1; i < n - 1; i++) if (d[i] > limPiscada && d[i + 1] > limPiscada && salto[i] < 0.35 * Math.min(d[i], d[i + 1])) piscadas.push(i);
  const daPiscada = new Set(piscadas.flatMap((i) => [i, i + 1]));
  // Corte: um salto que fica, bem acima do movimento ao redor.
  const cortes = [];
  for (let i = 1; i < n; i++) {
    if (daPiscada.has(i)) continue;
    const local = [...d.slice(Math.max(1, i - 15), i), ...d.slice(i + 1, Math.min(n, i + 16))];
    if (d[i] > Math.max(6, 3.5 * (mediana(local) + 0.5))) cortes.push(i);
  }
  const ehCorte = new Set(cortes), saltos = [];
  for (let i = 1; i < n - 1; i++) if (!daPiscada.has(i) && !ehCorte.has(i) && d[i] > 2 && d[i] > 3 * Math.max(d[i - 1], d[i + 1])) saltos.push(i);
  const parado = d.map((x, i) => i > 0 && x < epsCongelado);
  const travados = trechos(parado).filter(([a, b]) => (b - a + 1) / fps >= congelado)
    .map(([a, b]) => ({ de: +((a - 1) / fps).toFixed(2), ate: +(b / fps).toFixed(2), segundos: +((b - a + 1) / fps).toFixed(2), ateOFim: b >= n }));
  const lisos = trechos(st.desvio.map((x) => x < 6)).filter(([a]) => a > 0).map(([a, b]) => ({ de: +(a / fps).toFixed(2), ate: +(b / fps).toFixed(2) }));
  const t = (i) => +(i / fps).toFixed(3);
  // Quadros de corte seguidos (até 3 quadros de vão) são uma passagem só: uma cortina rápida dura vários quadros.
  const passagens = [];
  for (const i of cortes) {
    const ult = passagens.at(-1);
    if (ult && i - ult[1] <= 3) ult[1] = i; else passagens.push([i, i]);
  }
  return {
    quadro0: { brilho: +st.media[0].toFixed(1), contraste: +st.desvio[0].toFixed(1) },
    piscadas: piscadas.map(t), saltos: saltos.map(t), cortes: cortes.map(t), passagens: passagens.map(([a, b]) => ({ de: t(a), ate: t(b) })),
    travados, lisos, passoMediano: +med.toFixed(3),
  };
}

// Cada corte planejado contra a passagem mais perta: erro zero se cai dentro dela, senão a distância até a borda (em
// quadros, com sinal: negativo é a passagem antes do plano).
export function compararCortes(passagens, planejados, fps) {
  if (!planejados?.length) return null;
  const dist = (p, g) => (p < g.de ? g.de - p : p > g.ate ? g.ate - p : 0);
  const erros = [], faltando = [];
  for (const p of planejados) {
    const perto = passagens.length ? passagens.reduce((a, g) => (Math.abs(dist(p, g)) < Math.abs(dist(p, a)) ? g : a)) : null;
    if (!perto || Math.abs(dist(p, perto)) > 0.5) faltando.push(p);
    else erros.push(+(dist(p, perto) * fps).toFixed(2));
  }
  return {
    erroMaximo: Math.max(0, ...erros.map(Math.abs)), erros, faltando, planejados: planejados.length,
    foraDoPlano: passagens.filter((g) => planejados.every((p) => Math.abs(dist(p, g)) > 0.5)).map((g) => g.de),
  };
}

// Volume integrado e pico real do resumo do ebur128 (-af ebur128=peak=true).
export function lerVolume(log) {
  const resumo = log.includes('Summary:') ? log.slice(log.lastIndexOf('Summary:')) : '';
  const i = /I:\s+(-?[\d.]+|-inf)\s+LUFS/.exec(resumo), p = /True peak:\s+Peak:\s+(-?[\d.]+|-inf)\s+dBFS/.exec(resumo);
  const num = (m) => (m && m[1] !== '-inf' ? Number(m[1]) : null);
  return { lufs: num(i), pico: num(p) };
}

// Silêncio: 0,4 s ou mais com o RMS de 100 ms 15 dB abaixo do percentil 90 do filme e abaixo de -30 dBFS.
export function analisarSom(x, sr = 16000, { rel = 15, abs = -30 } = {}) {
  const jan = Math.round(0.1 * sr), passo = Math.round(0.05 * sr);
  if (x.length < jan) return null;
  const nj = 1 + Math.floor((x.length - jan) / passo), db = new Array(nj);
  for (let k = 0; k < nj; k++) {
    let s = 0;
    for (let j = k * passo; j < k * passo + jan; j++) s += x[j] * x[j];
    db[k] = 10 * Math.log10(s / jan + 1e-12);
  }
  const k = db.indexOf(Math.max(...db)), noMaisAlto = +((k * passo + jan / 2) / sr).toFixed(2);
  const ord = [...db].sort((a, b) => a - b), p90 = ord[Math.min(ord.length - 1, Math.floor(0.9 * (ord.length - 1)))];
  const limite = Math.min(p90 - rel, abs);
  const silencios = trechos(db.map((v) => v < limite)).map(([a, b]) => [(a * passo) / sr, ((b - 1) * passo + jan) / sr])
    .filter(([a, b]) => b - a >= 0.4).map(([a, b]) => ({ de: +a.toFixed(2), ate: +b.toFixed(2) }));
  return {
    noMaisAlto, maisAltoDb: +db[k].toFixed(1), limite: +limite.toFixed(1), silencios,
    silencioAntesDoPico: silencios.some((s) => s.ate <= noMaisAlto + 0.05 && noMaisAlto - s.ate <= 4),
  };
}

const lista = (v) => v.map((t) => `${t} s`).join(', ');

// Veredito de cada teste: falha (conserta antes de entregar), aviso (olhar), ok e info.
export function veredictos({ sonda, imagem, cortes, volume, som, marcos, alvo = -16, picoMax = -1 }) {
  const out = [], add = (nivel, item, detalhe) => out.push({ nivel, item, detalhe });
  if (sonda.variavel) add('aviso', 'quadros por segundo', 'variável: render em código devia ser constante');
  // Só reprova o quadro liso (preto inteiro incluído); fundo escuro com conteúdo é escolha de marca e vira aviso.
  const q0 = imagem.quadro0;
  if (q0.contraste < 6) add('falha', 'quadro 0', `liso ou preto (brilho ${q0.brilho}, contraste ${q0.contraste}): é o que aparece na miniatura e no autoplay`);
  else if (q0.brilho < 8) add('aviso', 'quadro 0', `muito escuro (brilho ${q0.brilho}, contraste ${q0.contraste}): conferir a miniatura na folha do começo`);
  else add('ok', 'quadro 0', `brilho ${q0.brilho}, contraste ${q0.contraste}`);
  add(imagem.piscadas.length ? 'falha' : 'ok', 'piscadas de um quadro', imagem.piscadas.length ? `em ${lista(imagem.piscadas)}` : 'nenhuma');
  add(imagem.saltos.length ? 'aviso' : 'ok', 'saltos', imagem.saltos.length ? `em ${lista(imagem.saltos)}: batida de propósito ou defeito?` : 'nenhum');
  if (cortes && cortes.faltando.length === cortes.planejados) {
    add('info', 'cortes contra o plano', `nenhum corte seco nos ${cortes.planejados} cortes planejados: passagens suaves (o detector só vê corte seco)`);
  } else if (cortes) {
    const faltam = cortes.faltando.length ? `; sem corte seco em ${lista(cortes.faltando)} (passagem suave ou corte que faltou?)` : '';
    const fora = cortes.foraDoPlano.length ? `; fora do plano: ${lista(cortes.foraDoPlano)}` : '';
    // Até 1 quadro: no plano. Até 0,2 s: a cortina começa antes ou termina depois do corte, normal. Mais que isso se ouve
    // contra a música.
    const lim = Math.round(0.2 * sonda.fps), err = cortes.erroMaximo;
    const nivel = err > lim ? 'falha' : cortes.faltando.length || cortes.foraDoPlano.length ? 'aviso' : err > 1 ? 'info' : 'ok';
    const nota = err > 1 && err <= lim ? ' (passagem em volta do corte, até 0,2 s)' : err > lim ? ' (mais de 0,2 s fora do plano)' : '';
    add(nivel, 'cortes contra o plano', `maior erro ${err} quadro(s)${nota}${faltam}${fora}`);
  } else add('info', 'cortes na imagem', imagem.passagens.length ? lista(imagem.passagens.map((g) => g.de)) : 'nenhum');
  // Pausa abaixo de 2 s é tempo de leitura (o quadro segura depois de cada revelação); acima disso, olhar.
  const leitura = imagem.travados.filter((t) => !t.ateOFim && t.segundos < 2);
  if (leitura.length) add('info', 'pausas de leitura', leitura.map((t) => `${t.de}-${t.ate} s`).join(', '));
  for (const t of imagem.travados) {
    if (t.ateOFim) add('info', 'final parado', `${t.de} a ${t.ate} s (${t.segundos} s): o cartão final segura`);
    else if (t.segundos >= 2) add('aviso', 'tela travada', `${t.de} a ${t.ate} s (${t.segundos} s): pausa de propósito ou tempo morto?`);
  }
  // Quadro vazio colado a um corte planejado é a passagem; fora dela, olhar.
  const naPassagem = (l) => (marcos ?? []).some((m) => l.de <= m + 0.2 && l.ate >= m - 0.2);
  const [vazios, lisos] = [imagem.lisos.filter(naPassagem), imagem.lisos.filter((l) => !naPassagem(l))];
  const tr = (v) => v.slice(0, 6).map((l) => `${l.de}-${l.ate} s`).join(', ');
  if (vazios.length) add('info', 'quadros vazios nas passagens', tr(vazios));
  if (lisos.length) add('aviso', 'quadros lisos', `${tr(lisos)}: transição vazia ou tela em branco?`);
  if (!sonda.som) add('info', 'som', 'o vídeo não tem som');
  else {
    const ruim = (volume.lufs != null && Math.abs(volume.lufs - alvo) > 1) || (volume.pico != null && volume.pico > picoMax);
    add(ruim ? 'falha' : volume.lufs == null || volume.pico == null ? 'aviso' : 'ok', 'volume',
      `${volume.lufs ?? '?'} LUFS (alvo ${alvo} ±1), pico real ${volume.pico ?? '?'} dBTP (até ${picoMax})`);
    if (som) {
      const meio = som.silencios.filter((s) => s.de > 0.2 && s.ate < sonda.duracao - 0.2);
      if (meio.length) add('aviso', 'silêncio no meio', `${meio.slice(0, 6).map((s) => `${s.de}-${s.ate} s`).join(', ')}: buraco no som ou pausa de propósito?`);
      add('info', 'momento mais alto', `${som.noMaisAlto} s (${som.maisAltoDb} dBFS)${som.silencioAntesDoPico ? ', depois de um silêncio' : ''}: é o ponto alto do filme?`);
    }
  }
  return out;
}

// Roda tudo num vídeo. `marcos` são os cortes planejados (do .json do vídeo).
export function conferirVideo({ caminho, marcos = [], rodar }) {
  const sonda = sondar(caminho, rodar), h = alturaDeAnalise(sonda.w, sonda.h);
  const img = rodar('ffmpeg', ['-v', 'error', '-i', caminho, '-vf', `scale=${LARGURA}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-'], { binario: true });
  if (img.status !== 0) throw new Error('O FFmpeg não decodificou a imagem do vídeo');
  const imagem = analisarImagem(estatisticas(img.stdout, LARGURA, h), sonda.fps);
  const cortes = compararCortes(imagem.passagens, marcos, sonda.fps);
  let volume = { lufs: null, pico: null }, som = null;
  if (sonda.som) {
    const r = rodar('ffmpeg', ['-nostats', '-i', caminho, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
    volume = lerVolume(r.stderr ?? '');
    const pcm = rodar('ffmpeg', ['-v', 'error', '-i', caminho, '-map', '0:a:0', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { binario: true });
    if (pcm.status === 0 && pcm.stdout.length >= 4) {
      const b = pcm.stdout, f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length - (b.length % 4))));
      som = analisarSom(f);
    }
  }
  return { sonda, imagem, cortes, volume, som, checagens: veredictos({ sonda, imagem, cortes, volume, som, marcos }) };
}
